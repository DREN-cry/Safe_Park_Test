/** MODELO DE AUTENTICACIÓN: inicio/cierre de sesión, registro, verificación y recuperación de contraseña. */
SP.models.Auth={
  login:b=>SP.api('/login','POST',b),                                   // b = {id, password, mode}
  logout:()=>SP.api('/logout','POST'),
  register:b=>SP.api('/register','POST',b),                             // b incluye type: 'student' | 'admin'
  resendVerification:(id,mode)=>SP.api('/resend','POST',{id,mode}),
  forgotPassword:id=>SP.api('/forgot','POST',{id}),                      // id = correo o matrícula
  resetPassword:(token,password)=>SP.api('/reset','POST',{token,password})
};
  