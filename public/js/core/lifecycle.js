/**
 * CICLO DE VIDA DE LA PANTALLA ACTUAL
 * Guarda los temporizadores y el "gancho" de eventos en vivo de la vista abierta. El enrutador llama a clear()
 * antes de cambiar de pantalla, así ninguna vista deja intervalos activos ni recibe eventos de otra pantalla.
 */
SP.lifecycle={
  timers:[],
  onLive:null,                                                  // función a ejecutar cuando llega un evento en vivo
  every(fn,ms){const id=setInterval(fn,ms);this.timers.push(id);return id},
  clear(){this.timers.forEach(clearInterval);this.timers=[];this.onLive=null}
};
