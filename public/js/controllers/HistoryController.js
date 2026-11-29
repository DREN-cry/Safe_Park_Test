/**
 * CONTROLADOR: historial de movimientos (ambos roles). Filtros con antirrebote (texto) o inmediatos (fechas/listas),
 * paginación, lectura del parámetro ?q= del hash (llega desde el detalle de usuarios) y, solo para el administrador,
 * descarga de los reportes PDF del día y del mes (botones #rd y #rm).
 */
SP.controllers.History={async mount(v){
  const user=SP.models.Session.user,isAdmin=user.role==='admin',V=SP.views.History;let page=1;
  v.innerHTML=V.page(isAdmin,user,SP.utils.hashParams());
  const val=id=>v.querySelector('#'+id)?.value||'',t=v.querySelector('#t');
  const load=async()=>{const d=await SP.models.History.list({q:val('q'),vehicle_id:val('vh'),from:val('fr'),to:val('to'),tipo:val('tp'),page});t.innerHTML=V.table(isAdmin,d,page)};
  const reload=()=>{page=1;load()};
  v.querySelectorAll('input,select').forEach(i=>i.oninput=i.type==='date'||i.tagName==='SELECT'?reload:SP.utils.debounce(reload));
  t.onclick=e=>{const p=e.target.closest('[data-p]');if(p&&!p.disabled){page=+p.dataset.p;load()}};
  // Reportes PDF (solo administrador): el día / mes sale del campo "Desde"; vacío = hoy / mes actual (lo resuelve el servidor)
  if(isAdmin){
    const bind=(id,tipo,valor)=>{const b=v.querySelector('#'+id),txt=b.textContent;
      b.onclick=async()=>{b.disabled=true;b.textContent='Generando…';
        try{await SP.models.History.downloadReport(tipo,valor());SP.components.Toast.show('Reporte descargado.')}
        catch(e){SP.components.Toast.show(e.message)}
        finally{b.disabled=false;b.textContent=txt}}};
    bind('rd','day',()=>val('fr'));
    bind('rm','month',()=>val('fr').slice(0,7))}
  load()}};