/**
 * CONTROLADOR: usuarios registrados (administrador). Busca/filtra con antirrebote, pagina, abre el detalle en un
 * modal y permite activar/desactivar cuentas (con confirmación). Datos: SP.models.Users.
 */
SP.controllers.Users={mount(v){
  const {Users}=SP.models,V=SP.views.Users;let page=1,rows=[];
  v.innerHTML=V.page();const t=v.querySelector('#t'),val=id=>v.querySelector(id).value;
  const load=async()=>{const d=await Users.list({q:val('#q'),programa:val('#pr'),card:val('#cd'),page});rows=d.rows;t.innerHTML=V.table(d,page)};
  const reload=()=>{page=1;load()};                                  // al cambiar un filtro se vuelve a la página 1
  v.querySelector('#q').oninput=SP.utils.debounce(reload);v.querySelector('#pr').onchange=reload;v.querySelector('#cd').onchange=reload;
  t.onclick=e=>{                                                     // delegación: paginador y botones "Detalle"
    const p=e.target.closest('[data-p]');if(p&&!p.disabled){page=+p.dataset.p;load()}
    const b=e.target.closest('[data-d]');if(b)openDetail(rows[b.dataset.d])};
  function openDetail(u){
    const m=SP.components.Modal.open(V.detail(u));
    m.querySelector('#tg').onclick=async()=>{
      if(confirm(u.active?'¿Desactivar esta cuenta? El historial se conserva.':'¿Reactivar esta cuenta?')){await Users.setActive(u.id,!u.active);m.close();load()}}}
  load()}};
