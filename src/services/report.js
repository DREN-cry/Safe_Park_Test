/**
 * Reportes PDF de accesos (diario y mensual) con la identidad visual de SAFEPARK.
 * Los genera pdfkit en memoria y devuelven un Buffer; la ruta /api/history/report/* se encarga de enviarlo.
 *   dayReport('AAAA-MM-DD')  → movimientos del día, totales y entradas por hora
 *   monthReport('AAAA-MM')   → totales del mes, entradas por día, horas pico y usuarios más frecuentes
 * Solo cuentan como entradas/salidas los movimientos con status 'ok'; el resto se reporta como "rechazados".
 * El logo se lee de src/assets/logo-reporte.png (blanco sobre transparente); si no existe, se usa el nombre en texto.
 */
const fs=require('fs'),path=require('path'),PDFDocument=require('pdfkit');
const {db}=require('../db'),{TZ}=require('../config');

// Paleta del sistema (azul marino y azul claro) con los colores de estado oscurecidos para que se lean sobre papel blanco
const C={navy:'#0c1d44',blue:'#60a5fa',light:'#93c5fd',ok:'#059669',warn:'#d97706',bad:'#dc2626',
  tx:'#111827',mut:'#6b7280',alt:'#f3f6fc',bd:'#d6deee',card:'#eef3fb'};
const LOGO=path.join(__dirname,'../assets/logo-reporte.png');
const MESES=['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
const DIAS=['domingo','lunes','martes','miércoles','jueves','viernes','sábado'];

// ---------- utilidades de fecha ----------
const cap1=s=>s.charAt(0).toUpperCase()+s.slice(1);
const isDay=s=>{if(!/^\d{4}-\d\d-\d\d$/.test(s||''))return false;const d=new Date(s+'T00:00:00Z');return !isNaN(d)&&d.toISOString().slice(0,10)===s};
const isMonth=s=>/^\d{4}-(0[1-9]|1[0-2])$/.test(s||'');
const fechaLarga=day=>{const [y,m,d]=day.split('-').map(Number),w=new Date(Date.UTC(y,m-1,d)).getUTCDay();return `${cap1(DIAS[w])} ${d} de ${MESES[m-1]} de ${y}`};
const hora=at=>new Date(at).toLocaleTimeString('es-MX',{timeZone:TZ,hour:'2-digit',minute:'2-digit',hour12:false});
const horaFmt=new Intl.DateTimeFormat('en-GB',{timeZone:TZ,hour:'2-digit',hourCycle:'h23'});
const horaNum=at=>(+horaFmt.format(new Date(at)))%24;
const ahora=()=>new Date().toLocaleString('es-MX',{timeZone:TZ,dateStyle:'medium',timeStyle:'short'});
const dayNum=d=>d instanceof Date?d.getDate():+String(d).slice(8,10);
const pad2=n=>String(n).padStart(2,'0');

// ---------- piezas de dibujo ----------
/** Crea el documento, ejecuta build(doc) y agrega el pie con número de página. Devuelve una promesa con el Buffer. */
const make=(info,build)=>new Promise((res,rej)=>{
  const doc=new PDFDocument({size:'LETTER',margins:{top:40,bottom:50,left:40,right:40},bufferPages:true,info});
  const chunks=[];doc.on('data',c=>chunks.push(c));doc.on('end',()=>res(Buffer.concat(chunks)));doc.on('error',rej);
  // Franja superior fina en las páginas siguientes a la primera
  doc.on('pageAdded',()=>{doc.rect(0,0,doc.page.width,8).fill(C.navy);doc.rect(0,8,doc.page.width,2).fill(C.blue)});
  try{
    build(doc);
    const {start,count}=doc.bufferedPageRange();
    for(let i=start;i<start+count;i++){
      doc.switchToPage(i);
      const mb=doc.page.margins.bottom;doc.page.margins.bottom=0;      // permite escribir en la zona del pie sin saltar de página
      const y=doc.page.height-34;
      doc.moveTo(40,y-8).lineTo(doc.page.width-40,y-8).lineWidth(.5).strokeColor(C.bd).stroke();
      doc.fillColor(C.mut).font('Helvetica').fontSize(8)
        .text('SafePark · Generado el '+ahora(),40,y,{width:330,lineBreak:false})
        .text(`Página ${i-start+1} de ${count}`,doc.page.width-190,y,{width:150,align:'right',lineBreak:false});
      doc.page.margins.bottom=mb}
    doc.end();
  }catch(e){rej(e)}
});

/** Encabezado de la primera página: franja azul marino con el logo a la izquierda y el título a la derecha. */
function header(doc,title,sub){
  const W=doc.page.width;
  doc.rect(0,0,W,96).fill(C.navy);doc.rect(0,96,W,3).fill(C.blue);
  if(fs.existsSync(LOGO))doc.image(LOGO,40,14,{fit:[110,68]});
  else doc.fillColor('#ffffff').font('Helvetica-Bold').fontSize(24).text('SAFEPARK',40,36,{lineBreak:false});
  doc.fillColor('#ffffff').font('Helvetica-Bold').fontSize(20).text(title,170,26,{width:W-210,align:'right',lineBreak:false});
  doc.fillColor(C.light).font('Helvetica').fontSize(11.5).text(sub,170,56,{width:W-210,align:'right',lineBreak:false});
  doc.x=40;doc.y=122;
}

/** Salta de página si no caben h puntos. */
const ensure=(doc,h)=>{if(doc.y+h>doc.page.height-doc.page.margins.bottom){doc.addPage();doc.x=40}};

/** Título de sección con línea azul clara debajo. */
function section(doc,t){
  ensure(doc,60);
  doc.fillColor(C.navy).font('Helvetica-Bold').fontSize(13).text(t,40,doc.y);
  const y=doc.y+2;doc.moveTo(40,y).lineTo(doc.page.width-40,y).lineWidth(1).strokeColor(C.light).stroke();
  doc.y=y+10;doc.x=40;
}

/** Fila de tarjetas con una cifra grande; items = [{label,value,color}]. */
function cards(doc,items){
  const x0=40,W=doc.page.width-80,gap=10,n=items.length,w=(W-gap*(n-1))/n,y=doc.y,h=64;
  items.forEach((it,i)=>{const x=x0+i*(w+gap);
    doc.roundedRect(x,y,w,h,8).fill(C.card);
    doc.rect(x,y+12,3,h-24).fill(it.color);
    doc.fillColor(C.mut).font('Helvetica').fontSize(8).text(it.label.toUpperCase(),x+14,y+13,{width:w-20,lineBreak:false});
    doc.fillColor(C.navy).font('Helvetica-Bold').fontSize(24).text(String(it.value),x+14,y+29,{width:w-20,lineBreak:false})});
  doc.x=40;doc.y=y+h+18;
}

/** Gráfica de barras sencilla (una barra por etiqueta). */
function bars(doc,labels,values,color){
  const x0=40,W=doc.page.width-80,h=120;
  ensure(doc,h+36);
  const y0=doc.y,top=y0+12,base=y0+h,max=Math.max(1,...values),n=values.length,slot=W/n,bw=Math.max(3,slot*.62);
  doc.lineWidth(.5).strokeColor(C.bd);
  for(let i=0;i<=3;i++){const gy=base-(base-top)*i/3;doc.moveTo(x0,gy).lineTo(x0+W,gy).stroke()}
  values.forEach((v,i)=>{
    const bh=(base-top)*v/max,x=x0+i*slot+(slot-bw)/2;
    if(v>0){doc.rect(x,base-bh,bw,bh).fill(color);
      doc.fillColor(C.tx).font('Helvetica').fontSize(7).text(String(v),x-5,base-bh-9,{width:bw+10,align:'center',lineBreak:false})}
    doc.fillColor(C.mut).font('Helvetica').fontSize(7).text(labels[i],x0+i*slot,base+4,{width:slot,align:'center',lineBreak:false})});
  doc.x=40;doc.y=base+26;
}

/** Tabla con encabezado azul marino, filas alternadas y encabezado repetido al cambiar de página.
 * cols = [{h,w,align?,f:fila=>texto | {t,c,b}}] */
function table(doc,cols,rows){
  const x0=40,rowH=20,W=cols.reduce((s,c)=>s+c.w,0);
  const head=()=>{const y=doc.y;let x=x0;
    doc.rect(x0,y,W,rowH).fill(C.navy);
    cols.forEach(c=>{doc.fillColor('#ffffff').font('Helvetica-Bold').fontSize(8).text(c.h.toUpperCase(),x+6,y+6,{width:c.w-12,height:11,ellipsis:true,align:c.align||'left'});x+=c.w});
    doc.y=y+rowH};
  ensure(doc,rowH*3);head();
  rows.forEach((r,i)=>{
    if(doc.y+rowH>doc.page.height-doc.page.margins.bottom){doc.addPage();doc.y=30;head()}
    const y=doc.y;let x=x0;
    if(i%2)doc.rect(x0,y,W,rowH).fill(C.alt);
    cols.forEach(c=>{const v=c.f(r),o=typeof v==='object',t=o?v.t:String(v);
      doc.fillColor(o&&v.c?v.c:C.tx).font(o&&v.b?'Helvetica-Bold':'Helvetica').fontSize(8.5)
        .text(t,x+6,y+6,{width:c.w-12,height:11,ellipsis:true,align:c.align||'left'});x+=c.w});
    doc.moveTo(x0,y+rowH).lineTo(x0+W,y+rowH).lineWidth(.4).strokeColor(C.bd).stroke();
    doc.y=y+rowH});
  doc.x=40;doc.y+=14;
}

const empty=(doc,msg)=>{doc.fillColor(C.mut).font('Helvetica-Oblique').fontSize(10).text(msg,40,doc.y+4);doc.x=40;doc.y+=24};
const stBad=s=>cap1(String(s||'rechazado').replace(/_/g,' '));

// ---------- reporte diario ----------
async function dayReport(day){
  const rows=await db.all("SELECT a.id,a.`at`,a.tipo,a.status,a.user_id,CONCAT_WS(' ',u.nombres,u.ap_paterno,u.ap_materno) nombre,u.matricula,v.placa,CONCAT_WS(' ',v.marca,v.modelo) vehiculo FROM access_log a JOIN users u ON u.id=a.user_id LEFT JOIN vehicles v ON v.id=a.vehicle_id WHERE a.day=? ORDER BY a.id",[day]);
  const ok=rows.filter(r=>r.status==='ok'),ent=ok.filter(r=>r.tipo==='entrada'),sal=ok.filter(r=>r.tipo==='salida');
  const porHora=Array(24).fill(0);ent.forEach(r=>porHora[horaNum(r.at)]++);
  return make({Title:'Reporte diario de accesos '+day,Author:'SafePark'},doc=>{
    header(doc,'Reporte diario de accesos',fechaLarga(day));
    cards(doc,[{label:'Entradas',value:ent.length,color:C.ok},{label:'Salidas',value:sal.length,color:C.warn},
      {label:'Rechazados',value:rows.length-ok.length,color:C.bad},{label:'Usuarios distintos',value:new Set(ok.map(r=>r.user_id)).size,color:C.blue}]);
    section(doc,'Entradas por hora');
    if(ent.length)bars(doc,porHora.map((_,h)=>pad2(h)),porHora,C.blue);else empty(doc,'No hubo entradas en esta fecha.');
    section(doc,'Detalle de movimientos');
    if(!rows.length)return empty(doc,'No se registraron movimientos en esta fecha.');
    table(doc,[
      {h:'Hora',w:44,f:r=>hora(r.at)},
      {h:'Nombre',w:172,f:r=>r.nombre},
      {h:'Matrícula',w:74,f:r=>r.matricula||'—'},
      {h:'Vehículo',w:120,f:r=>r.placa||r.vehiculo||'—'},
      {h:'Movimiento',w:64,f:r=>({t:cap1(r.tipo),c:r.tipo==='entrada'?C.ok:C.warn,b:true})},
      {h:'Estado',w:58,f:r=>r.status==='ok'?{t:'Válido',c:C.ok}:{t:stBad(r.status),c:C.bad,b:true}}],rows);
  });
}

// ---------- reporte mensual ----------
async function monthReport(month){
  const [y,m]=month.split('-').map(Number),last=new Date(Date.UTC(y,m,0)).getUTCDate();
  const rows=await db.all("SELECT a.day,a.`at`,a.tipo,a.status,a.user_id,CONCAT_WS(' ',u.nombres,u.ap_paterno,u.ap_materno) nombre,u.matricula FROM access_log a JOIN users u ON u.id=a.user_id WHERE a.day>=? AND a.day<=?",[`${month}-01`,`${month}-${pad2(last)}`]);
  const ok=rows.filter(r=>r.status==='ok'),ent=ok.filter(r=>r.tipo==='entrada'),sal=ok.filter(r=>r.tipo==='salida');
  const porDia=Array(last).fill(0),porHora=Array(24).fill(0),usr=new Map();
  ent.forEach(r=>{const d=dayNum(r.day);if(d>=1&&d<=last)porDia[d-1]++;porHora[horaNum(r.at)]++;
    const u=usr.get(r.user_id)||{nombre:r.nombre,matricula:r.matricula,n:0};u.n++;usr.set(r.user_id,u)});
  const max=Math.max(...porDia),mejor=porDia.indexOf(max)+1,activos=porDia.filter(n=>n>0).length;
  const horas=porHora.map((n,h)=>({h,n})).filter(x=>x.n>0).sort((a,b)=>b.n-a.n||a.h-b.h).slice(0,5);
  const top=[...usr.values()].sort((a,b)=>b.n-a.n||a.nombre.localeCompare(b.nombre)).slice(0,10);
  return make({Title:'Reporte mensual de accesos '+month,Author:'SafePark'},doc=>{
    header(doc,'Reporte mensual de accesos',cap1(MESES[m-1])+' de '+y);
    cards(doc,[{label:'Entradas',value:ent.length,color:C.ok},{label:'Salidas',value:sal.length,color:C.warn},
      {label:'Rechazados',value:rows.length-ok.length,color:C.bad},{label:'Usuarios distintos',value:new Set(ok.map(r=>r.user_id)).size,color:C.blue}]);
    if(!ent.length)return empty(doc,'No se registraron entradas en este mes.');
    doc.fillColor(C.tx).font('Helvetica').fontSize(10)
      .text(`Día con más actividad: ${DIAS[new Date(Date.UTC(y,m-1,mejor)).getUTCDay()]} ${mejor} (${max} entradas).   Promedio: ${(ent.length/activos).toFixed(1)} entradas por día con actividad.`,40,doc.y,{width:doc.page.width-80});
    doc.x=40;doc.y+=16;
    section(doc,'Entradas por día');
    bars(doc,porDia.map((_,i)=>String(i+1)),porDia,C.blue);
    section(doc,'Horas pico');
    table(doc,[
      {h:'Franja horaria',w:250,f:r=>`${pad2(r.h)}:00 – ${pad2(r.h)}:59`},
      {h:'Entradas',w:140,align:'right',f:r=>r.n},
      {h:'% del total',w:142,align:'right',f:r=>(r.n*100/ent.length).toFixed(1)+' %'}],horas);
    section(doc,'Usuarios más frecuentes');
    table(doc,[
      {h:'#',w:40,f:r=>top.indexOf(r)+1},
      {h:'Nombre',w:260,f:r=>r.nombre},
      {h:'Matrícula',w:110,f:r=>r.matricula||'—'},
      {h:'Entradas',w:122,align:'right',f:r=>({t:String(r.n),b:true})}],top);
  });
}

module.exports={dayReport,monthReport,isDay,isMonth};