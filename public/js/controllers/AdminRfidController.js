/**
 * CONTROLADOR: asignación de tarjetas RFID (administrador).
 * Flujo: buscar usuario por matrícula → el UID llega solo desde el lector (consulta periódica a lastScan) o se
 * escribe a mano (pruebas) → confirmar. Si la tarjeta es de otro usuario activo, pide confirmar la reasignación.
 */
SP.controllers.Rfid={async mount(v){
  const {Rfid}=SP.models,V=SP.views.Rfid;let user=null,lastId=0;
  v.innerHTML=V.page();const ls=v.querySelector('#ls');
  const list=async()=>{ls.innerHTML=V.cards(await Rfid.list())};
  ls.onclick=async e=>{const b=e.target.closest('[data-x]');
    if(b&&confirm('¿Desactivar esta tarjeta? Dejará de registrar accesos.')){await Rfid.deactivate(b.dataset.x);list()}};
  v.querySelector('#sr').onclick=async()=>{
    try{user=await Rfid.lookup(v.querySelector('#m').value);v.querySelector('#ui').innerHTML=V.userInfo(user)}
    catch(e){user=null;v.querySelector('#ui').innerHTML=V.error(e.message)}};
  // Rellena el UID automáticamente cuando el dispositivo envía una lectura nueva
  SP.lifecycle.every(async()=>{try{const s=await Rfid.lastScan();
    if(s.id&&s.id!==lastId){lastId=s.id;v.querySelector('#uid').value=s.uid;v.querySelector('#sc').textContent=`Lectura recibida del dispositivo: ${s.uid}`}}catch{}},SP.config.SCAN_POLL_MS);
  SP.utils.forms.bind('f',async b=>{
    if(!user)throw new Error('Primero busca y selecciona un usuario');
    const body={uid:b.uid,user_id:user.id,vehicle_id:v.querySelector('#vh').value||null};
    try{await Rfid.assign(body)}
    catch(e){if(!e.needsConfirm)throw e;
      if(!confirm(`La tarjeta pertenece a ${e.owner}. ¿Reasignarla a ${user.nombres}?`))return;
      await Rfid.assign({...body,force:true})}
    SP.components.Toast.show('Tarjeta asignada correctamente');list()});
  list()}};
