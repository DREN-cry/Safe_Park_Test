/**
 * UTILIDADES DE FORMULARIOS
 * Enlazan un <form> con una función asíncrona: bloquean el botón mientras se envía, limpian errores previos,
 * y si el servidor responde con error muestran el mensaje general (aviso) y el error junto a cada campo.
 */
(()=>{
/** Pinta (o limpia) los mensajes bajo cada campo; `errs` es {campo:'mensaje'}. */
const showErrors=(form,errs={})=>form.querySelectorAll('[data-e]').forEach(s=>s.textContent=errs[s.dataset.e]||'');
/** Ejecuta fn(datosDelFormulario). Si lanza un error, lo muestra. form.onerr (opcional) recibe el error. */
async function submit(form,fn){
  const btn=form.querySelector('button[type=submit]');btn.disabled=true;showErrors(form);
  try{await fn(Object.fromEntries(new FormData(form)))}
  catch(e){showErrors(form,e.fields);SP.components.Toast.show(e.message,false);form.onerr&&form.onerr(e)}
  finally{btn.disabled=false}}
/** Atajo: enlaza el evento submit del formulario con id `id`. */
const bind=(id,fn)=>document.getElementById(id).addEventListener('submit',e=>{e.preventDefault();submit(e.target,fn)});
SP.utils.forms={showErrors,submit,bind};
})();
