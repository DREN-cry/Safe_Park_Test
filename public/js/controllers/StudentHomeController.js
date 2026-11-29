/** CONTROLADOR: inicio del estudiante. Permite elegir vehículo y refresca datos y estado cada REFRESH_MS. */
SP.controllers.StudentHome={async mount(v){
  const S=SP.models.Session;let sel=S.user.vehicles[0]?.id;
  const draw=async()=>{
    const u=S.user,x=u.vehicles.find(z=>z.id==sel),inside=x?x.inside:u.inside,
      hist=await SP.models.History.list({limit:5,vehicle_id:sel||''});
    v.innerHTML=SP.views.StudentHome.render(u,x,inside,hist.rows,sel);
    const s=v.querySelector('#vs');if(s)s.onchange=()=>{sel=s.value;draw()}};
  await draw();
  SP.lifecycle.every(async()=>{try{await S.refresh();draw()}catch{}},SP.config.REFRESH_MS)}};
