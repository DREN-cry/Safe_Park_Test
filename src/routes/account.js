/** Cuenta propia: perfil, vehículo, fotografía. */
const router=require('../lib/router')();
const bcrypt=require('bcryptjs'),{db}=require('../db'),{BASE,DOM}=require('../config'),{fail,rx,strong}=require('../lib/util');
const auth=require('../middleware/auth'),{state}=require('../lib/queries'),{mail}=require('../services/mail'),{mkToken}=require('../services/tokens'),photos=require('../services/photos');
 
/** Datos de la cuenta autenticada, sus vehículos y el estado dentro/fuera de cada uno (sin hash ni nombre de archivo de foto). */
router.get('/api/me',auth(),async(q,r)=>{const{pass_hash,photo,...u}=q.u;u.foto_url=photos.url(q.u);
 const vs=await db.all('SELECT * FROM vehicles WHERE user_id=? AND active=1',[u.id]);
 u.vehicles=await Promise.all(vs.map(async v=>({...v,inside:await state(u.id,v.id)})));
 if(!u.vehicles.length)u.inside=await state(u.id,null);
 r.json(u)});
 
/** Actualiza el perfil propio. Exige contraseña actual; matrícula, programa e ID de empleado NO son editables. */
router.put('/api/account/profile',auth(),async(q,r)=>{const b=q.body||{},u=q.u,e={},t=k=>String(b[k]||'').trim();
 
  // Reautenticación: cualquier cambio del perfil exige la contraseña actual.
  if(!await bcrypt.compare(String(b.password_actual||''),u.pass_hash))return fail(r,403,'Contraseña actual incorrecta',{fields:{password_actual:'Incorrecta'}});
 ['nombres','ap_paterno','ap_materno'].forEach(k=>{if(!rx.name.test(t(k)))e[k]='Dato inválido'});if(!rx.tel.test(t('telefono')))e.telefono='10 dígitos';if(b.new_password&&!strong(b.new_password))e.new_password='Mínimo 8 caracteres con letras y números';
 
  // Cambio de correo: queda PENDIENTE hasta confirmar el enlace enviado al correo nuevo.
  const em=t('email').toLowerCase(),chg=em&&em!==u.email;
 if(chg){if(!rx.email.test(em))e.email='Correo inválido';else if(u.role==='admin'&&!em.endsWith('@'+DOM))e.email=`Debe ser @${DOM}`;else if(await db.get('SELECT 1 FROM users WHERE email=?',[em]))e.email='Correo en uso'}
 if(Object.keys(e).length)return fail(r,422,'Revisa los campos marcados',{fields:e});
 await db.run('UPDATE users SET nombres=?,ap_paterno=?,ap_materno=?,telefono=? WHERE id=?',[t('nombres'),t('ap_paterno'),t('ap_materno'),t('telefono'),u.id]);
 if(b.new_password)await db.run('UPDATE users SET pass_hash=? WHERE id=?',[await bcrypt.hash(b.new_password,12),u.id]);
 if(chg){await db.run('UPDATE users SET pending_email=? WHERE id=?',[em,u.id]);await mail(em,'Confirma tu nuevo correo SAFEPARK',`Confirma este correo:\n${BASE}/verify-email?token=${await mkToken(u.id,'email',em)}`)}
 r.json({ok:true,msg:chg?'Guardado. Confirma tu nuevo correo con el enlace enviado; mientras tanto seguirá activo el anterior.':'Cambios guardados'})});
 
/** Actualiza un vehículo; solo si pertenece al usuario autenticado. */
router.put('/api/account/vehicle/:id',auth('user'),async(q,r)=>{const b=q.body||{},e={},t=k=>String(b[k]||'').trim(),v=await db.get('SELECT * FROM vehicles WHERE id=? AND user_id=?',[+q.params.id,q.u.id]);if(!v)return fail(r,404,'Vehículo no encontrado');
 ['marca','modelo','color'].forEach(k=>{if(!/^.{2,40}$/.test(t(k)))e[k]='Requerido'});const cc=+b.cilindraje;if(!(cc>=20&&cc<=2000))e.cilindraje='Entre 20 y 2000 cc';if(t('placa')&&!/^[A-Za-z0-9-]{4,10}$/.test(t('placa')))e.placa='Inválida';
 if(Object.keys(e).length)return fail(r,422,'Revisa los campos',{fields:e});
 await db.run('UPDATE vehicles SET placa=?,marca=?,modelo=?,color=?,cilindraje=?,accesorios=? WHERE id=?',[t('placa').toUpperCase()||null,t('marca'),t('modelo'),t('color'),cc,t('accesorios').slice(0,200),v.id]);r.json({ok:true,msg:'Vehículo actualizado'})});
 
// Fotografía: solo el propio usuario o un administrador pueden verla
router.get('/api/photos/:id',auth(),async(q,r)=>{const id=+q.params.id;if(q.u.role!=='admin'&&q.u.id!==id)return fail(r,403,'Sin permisos');
  const row=await db.get('SELECT photo FROM users WHERE id=?',[id]),f=await photos.get(row?.photo);if(!f)return fail(r,404,'Sin fotografía');
  r.set({'Cache-Control':'private, max-age=86400','X-Content-Type-Options':'nosniff','Content-Type':f.mime});r.send(f.data)});
 
// Actualizar fotografía propia (estudiantes): reemplaza el archivo anterior
router.put('/api/account/photo',auth('user'),async(q,r)=>{let img;try{img=photos.decode(q.body.foto)}catch(x){return fail(r,422,x.message,{fields:{foto:x.message}})}
  const old=q.u.photo,name=await photos.save(img);await db.run('UPDATE users SET photo=? WHERE id=?',[name,q.u.id]);await photos.remove(old);
  r.json({ok:true,msg:'Fotografía actualizada',foto_url:photos.url({id:q.u.id,photo:name})})});
module.exports=router;