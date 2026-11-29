/** Administración: panel, usuarios, tarjetas RFID, ajustes y canal de eventos en vivo. */
const router=require('../lib/router')();
const {db}=require('../db'),{fail,today,now}=require('../lib/util'),auth=require('../middleware/auth'),{cap,hist,popupSeconds,setSetting}=require('../lib/queries'),events=require('../services/events');
 
/** Cifras del panel: motos dentro (último movimiento válido de cada vehículo), ingresos de hoy, usuarios con vehículo y movimientos recientes. */
router.get('/api/admin/stats',auth('admin'),async(q,r)=>{const n=async(s,a=[])=>(await db.get(s,a)).n;
 r.json({
  // MySQL exige alias en la subconsulta y no permite columnas sin agregar: se une con el id del último movimiento de cada vehículo
  inside:await n(`SELECT COUNT(*) n FROM access_log a JOIN (SELECT MAX(id) mid FROM access_log WHERE status='ok' GROUP BY user_id,COALESCE(vehicle_id,0)) m ON a.id=m.mid WHERE a.tipo='entrada'`),
  today:await n(`SELECT COUNT(*) n FROM access_log WHERE tipo='entrada' AND status='ok' AND day=?`,[today()]),
  users:await n('SELECT COUNT(DISTINCT user_id) n FROM vehicles WHERE active=1'),
  capacity:await cap(),popup_seconds:await popupSeconds(),recent:(await hist({limit:8})).rows})});
 
/** Cambia la capacidad total del estacionamiento (se guarda en settings). */
router.put('/api/admin/capacity',auth('admin'),async(q,r)=>{const c=+q.body.capacity;if(!Number.isInteger(c)||c<1||c>10000)return fail(r,422,'Capacidad inválida');
 await db.run("INSERT INTO settings(k,v) VALUES('capacity',?) ON DUPLICATE KEY UPDATE v=?",[String(c),String(c)]);r.json({ok:true,msg:'Capacidad actualizada'})});
 
/** Lista usuarios con búsqueda parcial (nombre, matrícula, correo, placa), filtros y paginación; incluye vehículos y estado de tarjeta. */
router.get('/api/admin/users',auth('admin'),async(q,r)=>{const x=q.query,w=["u.role='user'"],p=[];
 if(x.q){const l=`%${x.q}%`;w.push(`(CONCAT_WS(' ',u.nombres,u.ap_paterno,u.ap_materno) LIKE ? OR u.matricula LIKE ? OR u.email LIKE ? OR EXISTS(SELECT 1 FROM vehicles v WHERE v.user_id=u.id AND v.placa LIKE ?))`);p.push(l,l,l,l)}
 if(x.programa){w.push('u.programa=?');p.push(x.programa)}const C='EXISTS(SELECT 1 FROM rfid_cards c WHERE c.user_id=u.id AND c.active=1)';if(x.card==='active')w.push(C);if(x.card==='none')w.push('NOT '+C);
 const W=w.join(' AND '),lim=10,off=((+x.page||1)-1)*lim,total=(await db.get(`SELECT COUNT(*) n FROM users u WHERE ${W}`,p)).n;
 const rows=await db.all(`SELECT u.id,SUBSTR(u.photo,1,8) pv,u.nombres,u.ap_paterno,u.ap_materno,u.matricula,u.programa,u.email,u.telefono,u.verified,u.active,(SELECT COUNT(*) FROM rfid_cards c WHERE c.user_id=u.id AND c.active=1) cards FROM users u WHERE ${W} ORDER BY u.ap_paterno,u.nombres LIMIT ? OFFSET ?`,[...p,lim,off]);
 for(const u of rows)u.vehicles=await db.all('SELECT * FROM vehicles WHERE user_id=?',[u.id]);
 r.json({rows,total,limit:lim})});
 
/** Activa o desactiva una cuenta de estudiante. No borra su historial y un admin no puede desactivarse a sí mismo. */
router.put('/api/admin/users/:id/active',auth('admin'),async(q,r)=>{if(+q.params.id===q.u.id)return fail(r,400,'No puedes desactivar tu propia cuenta');await db.run("UPDATE users SET active=? WHERE id=? AND role='user'",[q.body.active?1:0,+q.params.id]);r.json({ok:true})});
 
/** Tarjetas registradas y cuántos usuarios activos siguen sin tarjeta. */
router.get('/api/admin/rfid',auth('admin'),async(q,r)=>r.json({
 cards:await db.all(`SELECT c.id,c.uid,c.active,c.assigned_at,c.deactivated_at,CONCAT(u.nombres,' ',u.ap_paterno) nombre,u.matricula,v.placa FROM rfid_cards c LEFT JOIN users u ON u.id=c.user_id LEFT JOIN vehicles v ON v.id=c.vehicle_id ORDER BY c.id DESC LIMIT 100`),
 pending:(await db.get("SELECT COUNT(*) n FROM users u WHERE role='user' AND active=1 AND verified=1 AND NOT EXISTS(SELECT 1 FROM rfid_cards c WHERE c.user_id=u.id AND c.active=1)")).n}));
 
/** Busca un usuario activo por matrícula para asignarle una tarjeta. */
router.get('/api/admin/rfid/lookup',auth('admin'),async(q,r)=>{const u=await db.get("SELECT id,nombres,ap_paterno,ap_materno,matricula,programa FROM users WHERE matricula=? AND role='user' AND active=1",[String(q.query.matricula||'').trim().toUpperCase()]);if(!u)return fail(r,404,'No existe un usuario activo con esa matrícula');u.vehicles=await db.all('SELECT id,placa,marca,modelo,color FROM vehicles WHERE user_id=? AND active=1',[u.id]);r.json(u)});
 
/** Último UID leído por el dispositivo en los últimos 60 s (la pantalla de asignación lo consulta cada 2 s). */
router.get('/api/admin/rfid/last-scan',auth('admin'),async(q,r)=>{const s=await db.get('SELECT * FROM scans ORDER BY id DESC LIMIT 1'),age=s?(Date.now()-Date.parse(s.at))/1e3:1e9;r.json(age<60?{id:s.id,uid:s.uid,age:Math.round(age)}:{})});
 
/** Asigna una tarjeta a un usuario (y opcionalmente a un vehículo). Si ya es de otro usuario activo, exige confirmación (force). */
router.post('/api/admin/rfid/assign',auth('admin'),async(q,r)=>{const uid=String(q.body.uid||'').toUpperCase().replace(/[^0-9A-F]/g,''),uidn=+q.body.user_id,vid=q.body.vehicle_id?+q.body.vehicle_id:null;if(uid.length<8)return fail(r,422,'UID inválido');
 const u=await db.get("SELECT * FROM users WHERE id=? AND role='user' AND active=1",[uidn]);if(!u)return fail(r,404,'Selecciona un usuario');
 if(vid&&!await db.get('SELECT 1 FROM vehicles WHERE id=? AND user_id=?',[vid,uidn]))return fail(r,422,'El vehículo no pertenece al usuario');
 
  // ¿La tarjeta ya existe? Si es de otro usuario activo se pide confirmación explícita (force).
  const c=await db.get("SELECT c.*,CONCAT(u.nombres,' ',u.ap_paterno) nombre,u.matricula FROM rfid_cards c LEFT JOIN users u ON u.id=c.user_id WHERE c.uid=?",[uid]);
 if(c&&c.active&&c.user_id!==uidn&&!q.body.force)return fail(r,409,'Tarjeta ya asignada',{needsConfirm:true,owner:`${c.nombre} (${c.matricula})`});
 
  // Alta o reasignación + bitácora en una sola transacción (todo o nada).
  await db.tx(async t=>{
   if(c)await t.run('UPDATE rfid_cards SET user_id=?,vehicle_id=?,active=1,assigned_at=?,deactivated_at=NULL WHERE id=?',[uidn,vid,now(),c.id]);
   else await t.run('INSERT INTO rfid_cards(uid,user_id,vehicle_id,assigned_at) VALUES(?,?,?,?)',[uid,uidn,vid,now()]);
   await t.run('INSERT INTO rfid_log(uid,user_id,vehicle_id,action,admin_id,`at`) VALUES(?,?,?,?,?,?)',[uid,uidn,vid,c?'reasignada':'asignada',q.u.id,now()])});
 r.json({ok:true,msg:'Tarjeta asignada correctamente'})});
 
/** Desactiva una tarjeta (pérdida o robo) y lo registra en la bitácora rfid_log. */
router.post('/api/admin/rfid/:id/deactivate',auth('admin'),async(q,r)=>{const c=await db.get('SELECT * FROM rfid_cards WHERE id=?',[+q.params.id]);if(!c)return fail(r,404,'No encontrada');
 await db.run('UPDATE rfid_cards SET active=0,deactivated_at=? WHERE id=?',[now(),c.id]);
 await db.run('INSERT INTO rfid_log(uid,user_id,vehicle_id,action,admin_id,`at`) VALUES(?,?,?,?,?,?)',[c.uid,c.user_id,c.vehicle_id,'desactivada',q.u.id,now()]);r.json({ok:true})});
 
/** Tiempo (2 a 60 s) que permanece visible la ventana emergente de entradas/salidas. */
router.put('/api/admin/popup-seconds',auth('admin'),async(q,r)=>{const n=+q.body.seconds;if(!Number.isInteger(n)||n<2||n>60)return fail(r,422,'Entre 2 y 60 segundos');await setSetting('popup_seconds',n);r.json({ok:true,msg:'Duración actualizada'})});
// Canal en tiempo real SOLO para administradores autorizados
router.get('/api/admin/events',auth('admin'),(q,r)=>events.subscribe(q,r,q.u.id));
module.exports=router;