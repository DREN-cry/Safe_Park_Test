/** Historial: el administrador ve todo; el estudiante solo lo suyo. Los reportes PDF son solo para administradores. */
const router=require('../lib/router')();
const auth=require('../middleware/auth'),{hist}=require('../lib/queries'),{fail,today}=require('../lib/util'),{dayReport,monthReport,isDay,isMonth}=require('../services/report');
 
/** Historial paginado. El administrador ve todo y puede filtrar; el estudiante queda forzado a sus propios registros. */
router.get('/api/history',auth(),async(q,r)=>r.json(await hist(q.query,q.u.role==='admin'?null:q.u.id)));
 
/** Envía un PDF como descarga (nunca se guarda en caché: los datos cambian durante el día). */
const sendPdf=(r,name,buf)=>{r.set({'Content-Type':'application/pdf','Content-Disposition':`attachment; filename="${name}"`,'Cache-Control':'no-store'});r.send(buf)};
 
/** Reporte PDF del día. ?date=AAAA-MM-DD (si se omite, el día de hoy en la zona horaria institucional). */
router.get('/api/history/report/day',auth('admin'),async(q,r)=>{const d=String(q.query.date||today());
 if(!isDay(d))return fail(r,422,'Fecha inválida');
 sendPdf(r,`SafePark_Reporte_${d}.pdf`,await dayReport(d))});
 
/** Reporte PDF del mes. ?month=AAAA-MM (si se omite, el mes actual). */
router.get('/api/history/report/month',auth('admin'),async(q,r)=>{const m=String(q.query.month||today().slice(0,7));
 if(!isMonth(m))return fail(r,422,'Mes inválido');
 sendPdf(r,`SafePark_Reporte_${m}.pdf`,await monthReport(m))});
module.exports=router;