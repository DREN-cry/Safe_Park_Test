/**
 * CONTROLADOR: pantallas públicas (inicio de sesión, registro, recuperar y restablecer contraseña).
 * Cada showX() dibuja la vista en #app, enlaza sus eventos y usa SP.models.Auth para hablar con el servidor.
 */
SP.controllers.Auth=(()=>{
const app=()=>document.getElementById('app'),forms=()=>SP.utils.forms,Auth=()=>SP.models.Auth;

function showLogin(){
  let mode='student';                                         // pestaña activa: student | admin (solo cambia el identificador pedido)
  app().innerHTML=SP.views.Login.render(SP.utils.hashParams());
  const f=document.getElementById('f'),idInput=f.elements.id;
  document.querySelectorAll('[data-m]').forEach(b=>b.onclick=()=>{
    mode=b.dataset.m;document.querySelectorAll('[data-m]').forEach(x=>x.classList.toggle('on',x===b));
    document.getElementById('lid').textContent=mode==='admin'?'Correo institucional':'Matrícula escolar';idInput.type=mode==='admin'?'email':'text'});
  document.getElementById('eye').onclick=()=>f.password.type=f.password.type==='password'?'text':'password';
  // Cuenta sin verificar: ofrecer reenviar el correo de confirmación
  f.onerr=e=>{if(e.code==='unverified'){
    document.getElementById('un').innerHTML=SP.views.Login.resendButton();
    document.getElementById('rs').onclick=async()=>{await Auth().resendVerification(idInput.value,mode);SP.components.Toast.show('Si la cuenta existe, se envió un nuevo enlace.')}}};
  forms().bind('f',async b=>{await Auth().login({...b,mode});location.hash='#/home';SP.controllers.Router.route()})}

function showRegister(){
  let type='student';
  const draw=()=>{
    app().innerHTML=SP.views.Register.render(type);
    document.querySelectorAll('[data-t]').forEach(b=>b.onclick=()=>{type=b.dataset.t;draw()});
    if(type==='student')SP.controllers.Photo.init(document.getElementById('f'));
    forms().bind('f',async b=>{
      if(type==='student'&&!b.foto)throw Object.assign(new Error('Agrega tu fotografía'),{fields:{foto:'Agrega tu fotografía (súbela o tómala con la cámara)'}});
      await Auth().register({...b,type});location.hash='#/login?r=1'})};
  draw()}

function showForgot(){
  app().innerHTML=SP.views.Forgot.render();
  forms().bind('f',async b=>{await Auth().forgotPassword(b.id);document.getElementById('ok').innerHTML=SP.views.Forgot.sentNotice()})}

function showReset(token){
  app().innerHTML=SP.views.Reset.render();
  forms().bind('f',async b=>{await Auth().resetPassword(token,b.password);location.hash='#/login?p=1'})}

return{showLogin,showRegister,showForgot,showReset}})();
