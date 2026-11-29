/**
 * CONTROLADOR: eventos en vivo del administrador (SSE desde /api/admin/events).
 * Mantiene UNA sola conexión mientras haya sesión de administrador. Ignora ids ya vistos (sin duplicados),
 * muestra siempre solo la notificación más reciente (MovementPopup) y avisa a la pantalla abierta mediante
 * SP.lifecycle.onLive para que refresque sus cifras. Si la conexión se cae, el navegador reconecta solo.
 */
SP.controllers.LiveEvents=(()=>{
let source=null,lastId=0;
const notify=()=>SP.lifecycle.onLive&&SP.lifecycle.onLive();
function start(){
  if(source)return;source=new EventSource('/api/admin/events');
  source.addEventListener('access',e=>{const d=JSON.parse(e.data);if(d.id<=lastId)return;lastId=d.id;SP.components.MovementPopup.show(d);notify()});
  source.onopen=notify}                       // al reconectar refresca cifras (no muestra eventos viejos)
function stop(){if(source){source.close();source=null}lastId=0;SP.components.MovementPopup.hide()}
return{start,stop}})();
