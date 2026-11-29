/** UTILIDADES DE FORMATO: escape de HTML, fechas en zona institucional, parámetros del hash y antirrebote. */
(()=>{
/** Escapa texto antes de insertarlo en HTML (evita inyección de código desde datos de usuarios). */
const h=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
/** Devuelve [fecha, hora] en la zona horaria institucional. */
const dateTime=i=>{const d=new Date(i);return[d.toLocaleDateString('es-MX',{timeZone:SP.config.TZ}),d.toLocaleTimeString('es-MX',{timeZone:SP.config.TZ})]};
/** Parámetros de la parte "?a=1&b=2" del hash actual (#/login?r=1). */
const hashParams=()=>Object.fromEntries(new URLSearchParams(location.hash.split('?')[1]||''));
/** Retrasa fn hasta que el usuario deja de escribir (búsquedas). */
const debounce=(fn,ms=300)=>{let t;return(...a)=>{clearTimeout(t);t=setTimeout(()=>fn(...a),ms)}};
SP.utils.h=h;SP.utils.dateTime=dateTime;SP.utils.hashParams=hashParams;SP.utils.debounce=debounce;
})();
