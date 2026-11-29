/** COMPONENTE: menú lateral. Recibe las opciones del rol (config.MENU), la opción activa y el usuario. */
SP.components.Sidebar={render(menu,active,user){
  const {h}=SP.utils;
  return`<aside class="glass side"><div class="brand"><img src="/assets/safepark-blanco.png" alt="SafePark"></div><nav>${menu.map(i=>`<a href="#/${i[0]}" class="${i[0]===active?'on':''}">${i[2]} ${i[1]}</a>`).join('')}<a href="#" id="out" style="margin-top:auto">⎋ Cerrar sesión</a></nav><div class="inst-side"><span class="chip"><img src="/assets/logo-uat.png" alt="UAT Tezontepec de Aldama"></span></div><div class="who">${h(user.nombres)} ${h(user.ap_paterno)}<br><small>${user.role==='admin'?'Administrador':h(user.programa)}</small></div></aside>`}};
