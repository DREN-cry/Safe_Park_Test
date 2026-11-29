/** CONTROLADOR: resumen del administrador. Se refresca cada REFRESH_MS y también cuando llega un evento en vivo. */
SP.controllers.Dashboard={async mount(v){
  const draw=async()=>{v.innerHTML=SP.views.Dashboard.render(await SP.models.Parking.stats())};
  await draw();
  const lc=SP.lifecycle;lc.onLive=()=>draw().catch(()=>{});lc.every(lc.onLive,SP.config.REFRESH_MS)}};
