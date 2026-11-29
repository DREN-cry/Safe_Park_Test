/**
 * VISTA: estructura común de los paneles (menú lateral + zona principal #v donde se dibuja cada pantalla).
 * El fondo cambia según el rol: edificio (administrador) · atlantes (alumnos).
 */
SP.views.AppShell={render:(user,menu,active)=>`<div class="layout ${user.role==='admin'?'bg-admin':'bg-alumno'}">${SP.components.Sidebar.render(menu,active,user)}<section class="main" id="v"><div class="skel"></div></section></div>`};
