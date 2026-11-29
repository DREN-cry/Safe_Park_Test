/** Autenticación y autorización. Los permisos se leen SIEMPRE de la BD, nunca de lo que envía el navegador. */
const {db}=require('../db'),{DOM}=require('../config'),{fail}=require('../lib/util');
module.exports=role=>async(q,r,n)=>{
  const u=q.session.uid&&await db.get('SELECT * FROM users WHERE id=?',[q.session.uid]);
  if(!u||!u.active||!u.verified)return fail(r,401,'Sesión no válida');
  // El administrador debe tener rol 'admin' Y correo del dominio institucional
  if(role&&(u.role!==role||(role==='admin'&&!u.email.endsWith('@'+DOM))))return fail(r,403,'Sin permisos');
  q.u=u;n()};