/**
 * CONTROLADOR: configuración de la cuenta (ambos roles). Perfil (exige contraseña actual), fotografía y vehículos
 * (estudiante), capacidad y duración de la ventana emergente (administrador). Datos: Account y Parking.
 */
SP.controllers.Config={async mount(v){
  const {Account,Parking,Session}=SP.models,{bind,submit}=SP.utils.forms,{Toast}=SP.components,u=Session.user,adm=u.role==='admin';
  v.innerHTML=SP.views.Config.render(u,adm?await Parking.stats():null);
  bind('pf',async b=>{const r=await Account.updateProfile(b);Toast.show(r.msg);await Session.refresh()});
  v.querySelectorAll('.vf').forEach(f=>f.addEventListener('submit',e=>{e.preventDefault();
    submit(f,async b=>Toast.show((await Account.updateVehicle(f.dataset.id,b)).msg))}));
  if(adm){
    bind('cp',async b=>Toast.show((await Parking.setCapacity(+b.capacity)).msg));
    bind('pp',async b=>Toast.show((await Parking.setPopupSeconds(+b.seconds)).msg))
  }else{
    SP.controllers.Photo.init(v.querySelector('#ph'));
    bind('ph',async b=>{if(!b.foto)throw new Error('Selecciona o toma una fotografía');
      Toast.show((await Account.updatePhoto(b.foto)).msg);await Session.refresh();SP.controllers.Config.mount(v)})}}};
