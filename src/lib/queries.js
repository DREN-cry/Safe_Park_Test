/** Consultas reutilizables: ajustes, estado dentro/fuera y consulta de historial. Todas son asíncronas (MySQL). */
const {db}=require('../db'),{E}=require('../config');
const getSetting=async k=>(await db.get('SELECT v FROM settings WHERE k=?',[k]))?.v;
const setSetting=(k,v)=>db.run('INSERT INTO settings(k,v) VALUES(?,?) ON DUPLICATE KEY UPDATE v=?',[k,String(v),String(v)]);
const cap=async()=>+(await getSetting('capacity'))||+E.CAPACITY||100;                       // capacidad del estacionamiento
const popupSeconds=async()=>+(await getSetting('popup_seconds'))||+E.POPUP_SECONDS||8;      // duración de la ventana emergente
/** Estado actual de un usuario/vehículo según su ÚLTIMO movimiento válido: true=dentro, false=fuera, null=sin datos. */
const state=async(u,v)=>{const l=await db.get(`SELECT tipo FROM access_log WHERE user_id=? AND COALESCE(vehicle_id,0)=? AND status='ok' ORDER BY id DESC LIMIT 1`,[u,v||0]);return l?l.tipo==='entrada':null};
/** Historial paginado. Si se recibe uid, queda limitado a ese usuario (vista del estudiante). */
async function hist(q,uid){const w=[],p=[];if(uid){w.push('a.user_id=?');p.push(uid);if(q.vehicle_id){w.push('a.vehicle_id=?');p.push(+q.vehicle_id)}}else if(q.q){const l=`%${q.q}%`;w.push(`(u.matricula LIKE ? OR CONCAT_WS(' ',u.nombres,u.ap_paterno,u.ap_materno) LIKE ? OR v.placa LIKE ? OR u.email LIKE ?)`);p.push(l,l,l,l)}
 if(/^\d{4}-\d\d-\d\d$/.test(q.from||'')){w.push('a.day>=?');p.push(q.from)}if(/^\d{4}-\d\d-\d\d$/.test(q.to||'')){w.push('a.day<=?');p.push(q.to)}if(['entrada','salida'].includes(q.tipo)){w.push('a.tipo=?');p.push(q.tipo)}
 const lim=Math.min(+q.limit||10,50),off=((+q.page||1)-1)*lim,F=`FROM access_log a JOIN users u ON u.id=a.user_id LEFT JOIN vehicles v ON v.id=a.vehicle_id ${w.length?'WHERE '+w.join(' AND '):''}`;
 const total=(await db.get(`SELECT COUNT(*) n ${F}`,p)).n;
 const rows=await db.all(`SELECT a.id,a.user_id,SUBSTR(u.photo,1,8) pv,a.\`at\`,a.tipo,a.uid,a.source,a.status,CONCAT(u.nombres,' ',u.ap_paterno,' ',u.ap_materno) nombre,u.matricula,v.placa,CONCAT(v.marca,' ',v.modelo) vehiculo ${F} ORDER BY a.id DESC LIMIT ? OFFSET ?`,[...p,lim,off]);
 return{limit:lim,total,rows}}
module.exports={getSetting,setSetting,cap,popupSeconds,state,hist};