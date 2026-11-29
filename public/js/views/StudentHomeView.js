/**
 * VISTA: inicio del estudiante. render(usuario, vehículo elegido, dentro?, movimientos, id elegido)
 * `inside` viene calculado por el servidor con los movimientos reales: true=dentro, false=fuera, null=sin datos.
 * Selector de vehículo: #vs (solo si tiene más de uno).
 */
SP.views.StudentHome={render(u,x,inside,rows,sel){
  const {h,dateTime}=SP.utils,{Table,avatar}=SP.components;
  return`<h2>Hola, ${h(u.nombres)}</h2><div class="grid"><div class="glass card"><b>Mis datos</b>${avatar(u.id,u.nombres+' '+u.ap_paterno,u.foto_url?u.foto_url.split('v=')[1]:null,'lg')}${u.foto_url?'':'<a href="#/config">Agrega tu fotografía</a>'}<small>${h(u.nombres+' '+u.ap_paterno+' '+u.ap_materno)}</small><small>${h(u.email)}</small><small>${h(u.programa)}</small><small>Matrícula: ${h(u.matricula)}</small><small>Tel. ${h(u.telefono)}</small></div>
 <div class="glass card"><b>Mi vehículo</b>${u.vehicles.length>1?`<select id="vs">${u.vehicles.map(z=>`<option value="${z.id}" ${z.id==sel?'selected':''}>${h(z.placa||z.marca+' '+z.modelo)}</option>`).join('')}</select>`:''}${x?`<small>Placa: ${h(x.placa||'—')}</small><small>${h(x.marca)} ${h(x.modelo)} · ${h(x.color)}</small><small>${h(x.cilindraje)} cc</small><small>${h(x.accesorios||'Sin accesorios registrados')}</small>`:'<small>Sin vehículo registrado</small>'}</div>
 <div class="glass card"><b>Estado en el estacionamiento</b><div class="status"><span class="dot ${inside===true?'in':inside===false?'out':''}"></span>${inside===true?'Dentro del estacionamiento':inside===false?'Fuera del estacionamiento':'Sin movimientos registrados'}</div></div></div>
 <div class="glass pad"><div class="row"><h3>Movimientos recientes</h3><a class="btn" href="#/history">Ver historial completo</a></div>${Table.table([['Fecha',r=>dateTime(r.at)[0]],['Hora',r=>dateTime(r.at)[1]],['Vehículo',r=>h(r.placa||r.vehiculo||'—')],['Movimiento',Table.movement]],rows,'<img class="mascot" src="/assets/mascota.jpg" alt="Mascota de la universidad"><br>Aún no tienes movimientos')}</div>`}};
