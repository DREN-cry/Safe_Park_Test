/**
 * COMPONENTE: avatar circular. Muestra las iniciales y, si el usuario tiene foto (pv = versión), la imagen encima.
 * Las fotos se piden a /api/photos/:id, que exige sesión y permisos. Tamaños: sm | lg | xl.
 */
SP.components.avatar=(id,name,pv,size='sm')=>{
  const {h}=SP.utils,ini=String(name||'?').split(' ').filter(Boolean).slice(0,2).map(w=>w[0]).join('').toUpperCase();
  return`<span class="av ${size}">${pv?`<img src="/api/photos/${id}?v=${pv}" alt="">`:''}<b>${h(ini)}</b></span>`};
