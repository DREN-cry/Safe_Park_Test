/** Autenticación: registro (con fotografía), verificación de correo, login, recuperación de contraseña. */
const router=require('../lib/router')();
const bcrypt=require('bcryptjs'),{db}=require('../db'),{BASE,DOM,PROG}=require('../config'),{fail,rx,strong,now}=require('../lib/util');
const limit=require('../middleware/limit'),{mail}=require('../services/mail'),{mkToken,useToken}=require('../services/tokens'),photos=require('../services/photos');
const DUMMY=bcrypt.hashSync('x',10);   // hash falso: iguala el tiempo de respuesta cuando el usuario no existe

// Escapa texto del usuario antes de meterlo en el HTML del correo
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

// Correo formal de verificación: versión HTML con botón (estilos en línea para Gmail, Outlook, etc.)
const verifyHtml=(nombre,link)=>`<div style="background:#f3f4f6;padding:24px 12px;font-family:Arial,Helvetica,sans-serif">
<div style="max-width:560px;margin:0 auto;background:#ffffff;border-radius:12px;overflow:hidden">
<div style="background:#1e3a8a;padding:20px 32px;text-align:center"><span style="color:#ffffff;font-size:22px;font-weight:bold;letter-spacing:2px">SAFEPARK</span></div>
<div style="padding:32px;color:#374151;font-size:15px;line-height:1.6">
<h2 style="margin:0 0 16px;color:#111827;font-size:20px">Verificación de cuenta</h2>
<p style="margin:0 0 12px">Estimado(a) <strong>${esc(nombre)}</strong>:</p>
<p style="margin:0 0 12px">Hemos recibido una solicitud de registro en el sistema SAFEPARK con esta dirección de correo electrónico.</p>
<p style="margin:0 0 24px">Para activar su cuenta y poder iniciar sesión, es necesario confirmar que esta dirección le pertenece. Por favor, haga clic en el siguiente botón:</p>
<div style="text-align:center;margin:0 0 24px"><a href="${link}" style="display:inline-block;background:#2563eb;color:#ffffff;text-decoration:none;font-weight:bold;font-size:16px;padding:14px 32px;border-radius:8px">Verificar mi cuenta</a></div>
<p style="margin:0 0 8px;font-size:13px;color:#6b7280">Si el botón no funciona, copie y pegue la siguiente dirección en su navegador:</p>
<p style="margin:0 0 24px;font-size:13px;word-break:break-all"><a href="${link}" style="color:#2563eb">${link}</a></p>
<p style="margin:0 0 8px;font-size:13px;color:#6b7280">Este enlace es de un solo uso y tiene una vigencia de <strong>24 horas</strong>. Una vez vencido, podrá solicitar uno nuevo desde la pantalla de inicio de sesión.</p>
<p style="margin:0;font-size:13px;color:#6b7280">Si usted no realizó este registro, puede ignorar este mensaje con tranquilidad: la cuenta no se activará.</p>
</div>
<div style="background:#f9fafb;padding:16px 32px;text-align:center;color:#9ca3af;font-size:12px;line-height:1.5">Este es un mensaje automático, por favor no responda a este correo.<br>SAFEPARK · Sistema de control de acceso vehicular</div>
</div></div>`;

// Versión en texto plano (para clientes de correo que no muestran HTML)
const verifyText=(nombre,link)=>[`Estimado(a) ${nombre}:`,'',
  'Hemos recibido una solicitud de registro en el sistema SAFEPARK con esta dirección de correo electrónico.','',
  'Para activar su cuenta y poder iniciar sesión, confirme que esta dirección le pertenece abriendo el siguiente enlace:','',link,'',
  'Este enlace es de un solo uso y tiene una vigencia de 24 horas. Una vez vencido, podrá solicitar uno nuevo desde la pantalla de inicio de sesión.','',
  'Si usted no realizó este registro, puede ignorar este mensaje: la cuenta no se activará.','',
  'Este es un mensaje automático, por favor no responda a este correo.','SAFEPARK · Sistema de control de acceso vehicular'].join('\n');

const sendVerify=async u=>{const link=`${BASE}/verify?token=${await mkToken(u.id,'verify')}`;
  return mail(u.email,'Verificación de cuenta – SAFEPARK',verifyText(u.nombres,link),verifyHtml(u.nombres,link))};
 
/** Registro de estudiante o administrador. Valida TODO en el servidor, rechaza duplicados, guarda la cuenta como NO verificada
 * y envía el enlace de confirmación. El rol lo decide el servidor (administrador solo con correo del dominio autorizado). */
router.post('/api/register',limit(10),async(q,r)=>{const b=q.body||{},admin=b.type==='admin',e={},t=k=>String(b[k]||'').trim(),need=(k,x,m)=>{if(!x.test(t(k)))e[k]=m};
 ['nombres','ap_paterno','ap_materno'].forEach(k=>need(k,rx.name,'Dato inválido'));need('email',rx.email,'Correo inválido');need('telefono',rx.tel,'10 dígitos');
 if(!strong(b.password))e.password='Mínimo 8 caracteres con letras y números';if(b.password!==b.password2)e.password2='Las contraseñas no coinciden';
 
  // Validación en el servidor (el cliente solo ayuda al usuario): nunca se confía en lo que envía el navegador.
  const email=t('email').toLowerCase();let foto=null;
 
  // Administrador: el rol se asigna AQUÍ y solo con correo del dominio autorizado, nunca desde el formulario.
  if(admin){need('employee_id',/^[A-Za-z0-9-]{3,20}$/,'ID inválido');need('tipo_personal',/^[\p{L}\s]{3,40}$/u,'Requerido');if(!e.email&&!email.endsWith('@'+DOM))e.email=`Solo se permiten cuentas administrativas @${DOM}`}
 else{try{foto=photos.decode(b.foto)}catch(x){e.foto=x.message}need('matricula',/^[A-Za-z0-9]{5,15}$/,'Matrícula inválida');if(!PROG.includes(b.programa))e.programa='Selecciona un programa de la lista';['marca','modelo','color'].forEach(k=>need(k,/^.{2,40}$/,'Requerido'));const cc=+b.cilindraje;if(!(cc>=20&&cc<=2000))e.cilindraje='Entre 20 y 2000 cc';if(t('placa')&&!/^[A-Za-z0-9-]{4,10}$/.test(t('placa')))e.placa='Matrícula vehicular inválida';if(t('accesorios').length>200)e.accesorios='Máximo 200 caracteres'}
 if(Object.keys(e).length)return fail(r,422,'Revisa los campos marcados',{fields:e});
 
  // Rechazar cuentas duplicadas (correo, matrícula o ID de empleado).
  const d={},ex=(sql,v)=>db.get(sql,[v]);if(await ex('SELECT 1 FROM users WHERE email=?',email))d.email='Este correo ya está registrado';
 if(!admin&&await ex('SELECT 1 FROM users WHERE matricula=?',t('matricula').toUpperCase()))d.matricula='Esta matrícula ya está registrada';if(admin&&await ex('SELECT 1 FROM users WHERE employee_id=?',t('employee_id')))d.employee_id='ID ya registrado';
 if(Object.keys(d).length)return fail(r,409,'Ya existe una cuenta con esos datos',{fields:d});
 
  // Contraseña con bcrypt; la foto se guarda en disco hasta que todo lo anterior fue válido.
  const h=await bcrypt.hash(b.password,12);const photoName=foto?await photos.save(foto):null;
 let id;try{id=await db.tx(async tx=>{const x=await tx.run('INSERT INTO users(role,nombres,ap_paterno,ap_materno,matricula,employee_id,tipo_personal,programa,email,telefono,pass_hash,created_at,photo) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)',[admin?'admin':'user',t('nombres'),t('ap_paterno'),t('ap_materno'),admin?null:t('matricula').toUpperCase(),admin?t('employee_id'):null,admin?t('tipo_personal'):null,admin?null:b.programa,email,t('telefono'),h,now(),photoName]);
  if(!admin)await tx.run('INSERT INTO vehicles(user_id,tipo,placa,marca,modelo,color,cilindraje,accesorios) VALUES(?,?,?,?,?,?,?,?)',[x.lastInsertRowid,'moto',t('placa').toUpperCase()||null,t('marca'),t('modelo'),t('color'),+b.cilindraje,t('accesorios')]);return x.lastInsertRowid})}catch(x){await photos.remove(photoName);throw x}
 
  // La cuenta nace NO verificada; el acceso se habilita al abrir el enlace del correo.
  await sendVerify({id,email,nombres:t('nombres')});r.json({ok:true})});
 
/** Enlace del correo de verificación: consume el token y activa la cuenta; luego redirige al login con el resultado. */
router.get('/verify',async(q,r)=>{const t=await useToken(q.query.token,'verify');if(t)await db.run('UPDATE users SET verified=1 WHERE id=?',[t.user_id]);r.redirect('/#/login?v='+(t?1:0))});
 
/** Enlace de confirmación de un correo NUEVO: solo entonces reemplaza al correo anterior. */
router.get('/verify-email',async(q,r)=>{const t=await useToken(q.query.token,'email');if(t)try{await db.run('UPDATE users SET email=?,pending_email=NULL WHERE id=?',[t.data,t.user_id])}catch{}r.redirect('/#/login?v='+(t?1:0))});
 
/** Enlace del correo de recuperación: redirige a la pantalla del frontend que pide la nueva contraseña. */
router.get('/reset',(q,r)=>r.redirect('/#/reset/'+encodeURIComponent(q.query.token||'')));
const byId=(id,mode)=>mode==='admin'?db.get("SELECT * FROM users WHERE email=? AND role='admin'",[String(id||'').trim().toLowerCase()]):db.get("SELECT * FROM users WHERE matricula=? AND role='user'",[String(id||'').trim().toUpperCase()]);
 
/** Inicio de sesión. "mode" solo elige con qué identificador buscar (correo o matrícula); el rol real sale de la BD. */
router.post('/api/login',limit(15),async(q,r)=>{const{id,password,mode}=q.body||{};if(mode==='admin'&&!String(id).toLowerCase().endsWith('@'+DOM))return fail(r,403,`El acceso administrativo requiere un correo @${DOM}`);
 
  // Se compara la contraseña ANTES de revelar si la cuenta está sin verificar o inactiva (evita enumerar cuentas).
  const u=await byId(id,mode),ok=await bcrypt.compare(String(password||''),u?u.pass_hash:DUMMY);if(!u||!ok)return fail(r,401,'Credenciales incorrectas');
 if(!u.verified)return fail(r,403,'Debes verificar tu correo antes de ingresar.',{code:'unverified'});if(!u.active)return fail(r,403,'Tu cuenta está inactiva. Contacta a un administrador.');
 if(u.role==='admin'&&!u.email.endsWith('@'+DOM))return fail(r,403,'Cuenta sin autorización administrativa');
 
  // Sesión nueva tras autenticar (evita fijación de sesión).
  q.session.regenerate(()=>{q.session.uid=u.id;r.json({ok:true})})});
 
/** Cierra la sesión destruyéndola en el servidor. */
router.post('/api/logout',(q,r)=>q.session.destroy(()=>r.json({ok:true})));
 
/** Reenvía el correo de verificación. Responde igual exista o no la cuenta (no revela cuentas). */
router.post('/api/resend',limit(5),async(q,r)=>{const u=await byId(q.body.id,q.body.mode);if(u&&!u.verified)await sendVerify(u);r.json({ok:true})});
 
/** Recuperar contraseña: acepta correo o matrícula y envía el enlace al correo registrado. Respuesta siempre genérica. */
router.post('/api/forgot',limit(5),async(q,r)=>{const id=String(q.body.id||q.body.email||'').trim();const u=await db.get('SELECT * FROM users WHERE (email=? OR matricula=?) AND verified=1 AND active=1',[id.toLowerCase(),id.toUpperCase()]);if(u)await mail(u.email,'Recuperar contraseña SAFEPARK',`Restablece tu contraseña (válido 24 h):\n${BASE}/reset?token=${await mkToken(u.id,'reset')}`);r.json({ok:true})});
 
/** Establece la nueva contraseña con el token de recuperación (un solo uso, vigencia 24 h). */
router.post('/api/reset',limit(10),async(q,r)=>{if(!strong(q.body.password))return fail(r,422,'Mínimo 8 caracteres con letras y números');const t=await useToken(q.body.token,'reset');if(!t)return fail(r,400,'Enlace inválido o vencido');await db.run('UPDATE users SET pass_hash=? WHERE id=?',[await bcrypt.hash(q.body.password,12),t.user_id]);r.json({ok:true})});
module.exports=router;