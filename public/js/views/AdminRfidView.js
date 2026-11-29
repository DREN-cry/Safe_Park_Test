/**
 * VISTA: asignación de tarjetas RFID (administrador).
 *  page()          → formulario (#m matrícula, #sr buscar, #ui datos del usuario, #uid UID, #sc estado del lector) + lista #ls
 *  userInfo(u)     → datos del usuario encontrado y selector de vehículo (#vh)
 *  error(msg)      → mensaje cuando no se encuentra el usuario
 *  cards(d)        → tabla de tarjetas y cuántos usuarios siguen sin tarjeta
 */
SP.views.Rfid={
  page:()=>`<h2>Tarjetas RFID</h2><div class="two"><form class="glass pad" id="f"><h3>Asignar tarjeta</h3><div class="fld"><label>Matrícula escolar del usuario</label><div class="row" style="flex-wrap:nowrap"><input id="m" placeholder="Matrícula"><button type="button" id="sr">Buscar</button></div></div><div id="ui" class="muted">Busca un usuario para continuar.</div>
 <div class="fld"><label>UID de la tarjeta</label><input name="uid" id="uid" required pattern="[0-9A-Fa-f ]{8,24}" placeholder="Acerca la tarjeta al lector…"><small id="sc">Esperando lectura del lector. También puedes escribir el UID manualmente (pruebas).</small><small class="err" data-e="uid"></small></div><button class="pri btn" type="submit">Confirmar asignación</button></form><div class="glass pad" id="ls"></div></div>`,
  userInfo(u){const {h}=SP.utils;return`<p><b>${h(u.nombres+' '+u.ap_paterno+' '+u.ap_materno)}</b><br>${h(u.programa)}</p><div class="fld"><label>Vehículo</label><select id="vh"><option value="">Solo usuario (sin vehículo)</option>${u.vehicles.map(x=>`<option value="${x.id}">${h(x.marca+' '+x.modelo+' · '+(x.placa||'sin placa'))}</option>`).join('')}</select></div>`},
  error:msg=>`<div class="note bad">${SP.utils.h(msg)}</div>`,
  cards(d){const {h}=SP.utils,{Table}=SP.components;
    return`<h3>Tarjetas</h3><p class="muted">${d.pending} usuarios activos sin tarjeta pendiente de asignar</p>`+Table.table([['UID',c=>h(c.uid)],['Usuario',c=>h(c.nombre||'—')],['Vehículo',c=>h(c.placa||'—')],['Estado',c=>c.active?Table.badge('Activa','g'):Table.badge('Desactivada','r')],['',c=>c.active?`<button class="sm" data-x="${c.id}">Desactivar</button>`:'']],d.cards,'Aún no hay tarjetas asignadas')}};
