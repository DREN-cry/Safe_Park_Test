/**
 * VISTA: inicio de sesión. Solo devuelve HTML; los eventos (pestañas, mostrar contraseña, reenviar correo)
 * los enlaza controllers/AuthController.js usando los ids: f, lid, eye, un, y los atributos data-m.
 * params: parámetros del hash (v=1 correo verificado, v=0 enlace inválido, r=1 registro exitoso, p=1 contraseña cambiada).
 */
SP.views.Login=(()=>{
const notice=p=>p.v==='1'?'<div class="note ok">Correo verificado. Ya puedes iniciar sesión.</div>':p.v==='0'?'<div class="note bad">El enlace es inválido o ya venció.</div>':p.r?'<div class="note ok">Registro exitoso. Revisa tu correo y confirma tu cuenta antes de ingresar.</div>':p.p?'<div class="note ok">Contraseña actualizada.</div>':'';
/** Botón que aparece cuando el servidor responde que la cuenta no está verificada. */
const resendButton=()=>'<button type="button" class="btn" id="rs">Reenviar correo de verificación</button>';
const render=params=>SP.components.AuthLayout.page(`<div class="seg"><button type="button" data-m="student" class="on">Estudiante / Docente</button><button type="button" data-m="admin">Administrador</button></div>
${notice(params)}
<form id="f"><div class="fld"><label id="lid">Matrícula escolar</label><input name="id" required autocomplete="username"><small class="err" data-e="id"></small></div>
<div class="fld"><label>Contraseña</label><div class="row" style="flex-wrap:nowrap"><input name="password" type="password" required autocomplete="current-password"><button type="button" id="eye">👁</button></div></div>
<div id="un"></div><button class="pri btn" type="submit">Iniciar sesión</button></form><p style="margin-top:16px;text-align:center">¿Olvidaste tu contraseña? <a href="#/forgot">Da clic aquí</a></p><p style="text-align:center">¿No tienes cuenta? <a href="#/register">Regístrate aquí</a></p>`);
return{render,resendButton}})();
