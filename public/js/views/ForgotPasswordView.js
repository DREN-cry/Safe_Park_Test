/** VISTA: solicitar enlace para recuperar contraseña (correo o matrícula). El contenedor #ok recibe la confirmación. */
SP.views.Forgot={
  render:()=>SP.components.AuthLayout.page(`<h3>Recuperar contraseña</h3><p class="muted">Escribe tu correo institucional o tu matrícula. Si la cuenta existe y está verificada, enviaremos un enlace (válido 24 h) al correo registrado.</p><form id="f">${SP.components.Fields.input('id','Correo o matrícula','text','required autocomplete="username"')}<button class="pri btn" type="submit">Enviar enlace</button></form><div id="ok"></div><p><a href="#/login">← Volver al inicio de sesión</a></p>`),
  sentNotice:()=>'<div class="note ok">Si la cuenta existe, enviamos un enlace a su correo. Revisa también la carpeta de spam.</div>'};
