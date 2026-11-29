/**
 * CONFIGURACIÓN Y ESPACIO DE NOMBRES GLOBAL
 * -----------------------------------------
 * Todo el frontend cuelga de `window.SP` (sin bundler: cada archivo es un script clásico envuelto en una función
 * para no ensuciar el ámbito global). Capas MVC:
 *   SP.models      → datos: hablan con la API del servidor, no tocan el DOM.
 *   SP.views       → HTML: reciben datos y devuelven texto HTML, no tienen eventos ni llamadas a la API.
 *   SP.controllers → lógica: dibujan una vista, enlazan eventos y coordinan modelos y vistas.
 *   SP.components  → piezas reutilizables (tabla, avatar, modal, avisos...).
 *   SP.utils       → funciones auxiliares sin estado.
 */
window.SP={models:{},views:{},controllers:{},components:{},utils:{}};
SP.config={
  TZ:'America/Mexico_City',                  // zona horaria institucional para mostrar fechas
  REFRESH_MS:15000,                          // refresco periódico de paneles
  SCAN_POLL_MS:2000,                         // cada cuánto se consulta la última lectura del lector RFID
  TOAST_MS:4500,                             // duración de los avisos
  PHOTO_TYPES:['image/jpeg','image/png','image/webp'],PHOTO_MAX_MB:5,
  // Programas educativos válidos (el servidor vuelve a validarlos)
  PROGRAMS:['Tecnologías de la Información','Turismo','Gastronomía','Administración','Contaduría','Docente','Personal'],
  // Menú lateral por rol: [ruta, texto, icono]
  MENU:{
    admin:[['home','Inicio','⌂'],['users','Usuarios registrados','☷'],['history','Historial','☰'],['rfid','Tarjetas RFID','◉'],['config','Configuración','⚙']],
    user:[['home','Inicio','⌂'],['history','Mi historial','☰'],['config','Configuración','⚙']]}
};
