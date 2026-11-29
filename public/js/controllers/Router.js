/**
 * CONTROLADOR PRINCIPAL: enrutador por hash (#/pantalla). En cada cambio de ruta:
 *  1) limpia temporizadores de la pantalla anterior, 2) consulta la sesión al servidor,
 *  3) sin sesión → pantallas públicas; con sesión → menú del rol + controlador de la pantalla.
 * Una ruta que el rol no tiene en su menú cae en "home". Los permisos reales siempre los exige el servidor.
 */
SP.controllers.Router=(()=>{
async function route(){
  SP.lifecycle.clear();
  const [path]=location.hash.slice(2).split('?'),[page,arg]=path.split('/'),C=SP.controllers;
  const user=await SP.models.Session.load();
  if(!user){                                                          // ---- zona pública ----
    C.LiveEvents.stop();
    return page==='register'?C.Auth.showRegister():page==='forgot'?C.Auth.showForgot():page==='reset'?C.Auth.showReset(arg):C.Auth.showLogin()}
  const admin=user.role==='admin',menu=SP.config.MENU[user.role],active=menu.some(i=>i[0]===page)?page:'home';
  C.Shell.mount(user,menu,active);                                    // ---- zona autenticada ----
  admin?C.LiveEvents.start():C.LiveEvents.stop();                     // notificaciones en vivo solo para administradores
  const v=document.getElementById('v');
  const screen={home:admin?C.Dashboard:C.StudentHome,users:C.Users,history:C.History,rfid:C.Rfid,config:C.Config}[active];
  try{await screen.mount(v)}catch(e){v.innerHTML=`<div class="note bad">${SP.utils.h(e.message)}</div>`}}
/** Arranque: escucha los cambios de hash y dibuja la pantalla inicial. */
const start=()=>{addEventListener('hashchange',route);route()};
return{route,start}})();
