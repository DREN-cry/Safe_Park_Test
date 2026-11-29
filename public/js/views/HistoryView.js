/**
 * VISTA: historial de movimientos, compartida por ambos roles.
 *  page(esAdmin, usuario, params) → filtros (ids q, vh, fr, to, tp), botones de reporte PDF (ids rd, rm; solo admin) y contenedor #t
 *  table(esAdmin, d, pagina)      → administrador: columnas de auditoría; estudiante: fecha, hora, vehículo, tipo, estado
 */
SP.views.History={
  page(isAdmin,user,params){
    const {h}=SP.utils;
    // Fecha de hoy en hora de México (YYYY-MM-DD): el historial abre mostrando solo el día actual
    const hoy=new Date().toLocaleDateString('sv-SE',{timeZone:'America/Mexico_City'});
    // Botones de reporte (solo administrador): el día / mes se toma del campo "Desde"; si está vacío, hoy / mes actual
    const reports=isAdmin?`<div style="display:flex;gap:8px;align-items:flex-end;flex-wrap:wrap"><button type="button" class="btn" id="rd" title="Usa la fecha «Desde»; si está vacía, hoy">Reporte del día (PDF)</button><button type="button" class="btn" id="rm" title="Usa el mes de la fecha «Desde»; si está vacía, el mes actual">Reporte del mes (PDF)</button></div>`:'';
    return`<h2>${isAdmin?'Historial de entradas y salidas':'Mi historial'}</h2><div class="glass pad filters">${isAdmin?`<input id="q" placeholder="Usuario, matrícula escolar o vehicular…" value="${h(params.q||'')}">`:user.vehicles.length>1?`<select id="vh"><option value="">Todos mis vehículos</option>${user.vehicles.map(x=>`<option value="${x.id}">${h(x.placa||x.marca+' '+x.modelo)}</option>`).join('')}</select>`:''}<div><label>Desde</label><input type="date" id="fr" value="${h(params.fr||hoy)}"></div><div><label>Hasta</label><input type="date" id="to" value="${h(params.to||hoy)}"></div><div><label>Movimiento</label><select id="tp"><option value="">Todos</option><option value="entrada">Entradas</option><option value="salida">Salidas</option></select></div>${reports}</div>${isAdmin?'<small style="display:block;margin:6px 4px 0;color:var(--mut)">El reporte del día usa la fecha «Desde» (hoy si está vacía); el del mes usa el mes de «Desde» (el actual si está vacía).</small>':''}<div class="glass pad" id="t"></div>`},
  table(isAdmin,d,page){
    const {h,dateTime}=SP.utils,{Table,movementColumns}=SP.components;
    const cols=isAdmin?[...movementColumns(),['Tarjeta UID',r=>h(r.uid||'—')],['Origen',r=>h(r.source)],['Estado',r=>h(r.status)],['ID',r=>r.id]]
      :[['Fecha',r=>dateTime(r.at)[0]],['Hora',r=>dateTime(r.at)[1]],['Vehículo',r=>h(r.placa||r.vehiculo||'—')],['Movimiento',Table.movement],['Estado',r=>h(r.status)]];
    return Table.table(cols,d.rows,'No hay movimientos con esos filtros')+Table.pager(d.total,d.limit,page)}};
