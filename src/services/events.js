/**
 * Tiempo real con Server-Sent Events (SSE): canal servidor→navegador sobre HTTP normal, con la misma
 * cookie de sesión, reconexión automática y sin dependencias nuevas. Los administradores conectados
 * reciben cada entrada/salida; el servidor construye los datos desde la BD a partir del movimiento
 * guardado, así la foto y los datos siempre corresponden al usuario que generó el evento.
 */
const {db}=require('../db'),{popupSeconds}=require('../lib/queries'),photos=require('./photos');
const clients=new Map();                                              // respuesta → id del administrador
exports.subscribe=(q,r,adminId)=>{
  r.set({'Content-Type':'text/event-stream','Cache-Control':'no-cache, no-transform',Connection:'keep-alive','X-Accel-Buffering':'no'});
  r.flushHeaders();r.write('retry: 3000\n\n');clients.set(r,adminId);
  const hb=setInterval(()=>r.write(': hb\n\n'),25000);                // latido para que proxies no cierren la conexión
  q.on('close',()=>{clearInterval(hb);clients.delete(r)})};
/** Publica el movimiento (id de access_log) a todos los administradores que sigan autorizados. */
exports.announce=async id=>{try{
  const a=await db.get(`SELECT a.id,a.tipo,a.\`at\`,a.user_id,CONCAT(u.nombres,' ',u.ap_paterno,' ',u.ap_materno) nombre,u.matricula,u.programa,u.photo,
    v.placa,CONCAT(v.marca,' ',v.modelo) vehiculo,v.color,v.cilindraje FROM access_log a JOIN users u ON u.id=a.user_id LEFT JOIN vehicles v ON v.id=a.vehicle_id WHERE a.id=?`,[id]);
  if(!a)return;const{photo,...ev}=a;ev.pv=photos.url({id:a.user_id,photo})?photo.slice(0,8):null;ev.ttl=await popupSeconds();
  const msg=`id: ${a.id}\nevent: access\ndata: ${JSON.stringify(ev)}\n\n`;
  for(const[r,adm]of [...clients]){
    if(!await db.get("SELECT 1 FROM users WHERE id=? AND role='admin' AND active=1",[adm])){r.end();clients.delete(r);continue}  // revoca si ya no es admin
    r.write(msg)}
}catch(e){console.error('SSE:',e.message)}};