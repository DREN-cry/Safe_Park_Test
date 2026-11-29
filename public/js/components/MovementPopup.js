/**
 * COMPONENTE: ventana emergente de entrada/salida (administrador). Solo existe UNA a la vez: show() elimina la
 * anterior y reinicia el temporizador, de modo que siempre se ve el movimiento más reciente. `d` es el evento
 * que arma el servidor (services/events.js) con los datos del usuario que pasó la tarjeta.
 */
SP.components.MovementPopup=(()=>{
let timer=null;
const hide=()=>{clearTimeout(timer);document.getElementById('pop')?.remove()};
function show(d){
  const {h,dateTime}=SP.utils;hide();
  const [fecha,hora]=dateTime(d.at),entrada=d.tipo==='entrada',el=document.createElement('div');
  el.id='pop';el.className='glass pop '+(entrada?'in':'out');el.setAttribute('role','alert');
  el.innerHTML=`${SP.components.avatar(d.user_id,d.nombre,d.pv,'xl')}<div><span class="mv">${entrada?'ENTRADA':'SALIDA'}</span><h3>${h(d.nombre)}</h3><p>Matrícula <b>${h(d.matricula)}</b></p><p>${d.vehiculo?`🛵 ${h(d.vehiculo)}${d.color?' · '+h(d.color):''}${d.placa?' · '+h(d.placa):''}`:'Sin vehículo asociado'}</p><p class="muted">${fecha} · ${hora}</p></div><button class="x" aria-label="Cerrar">✕</button><i class="cd" style="animation-duration:${d.ttl}s"></i>`;
  el.querySelector('.x').onclick=()=>el.remove();document.body.append(el);timer=setTimeout(()=>el.remove(),d.ttl*1e3)}
return{show,hide}})();
