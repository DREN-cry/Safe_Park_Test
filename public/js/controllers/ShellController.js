/** CONTROLADOR: estructura del panel autenticado. Dibuja el menú lateral y enlaza "Cerrar sesión". */
SP.controllers.Shell={mount(user,menu,active){
  document.getElementById('app').innerHTML=SP.views.AppShell.render(user,menu,active);
  document.getElementById('out').onclick=async e=>{e.preventDefault();
    if(confirm('¿Cerrar sesión?')){await SP.models.Auth.logout();location.hash='#/login';SP.controllers.Router.route()}}}};
