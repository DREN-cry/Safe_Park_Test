require('dotenv').config();
// Punto de arranque de SAFEPARK: configura Express y monta los módulos de src/routes. */
const express=require('express'),session=require('express-session'),{E}=require('./src/config'),{fail}=require('./src/lib/util');
require('./src/db');                                   // abre la BD y aplica database/schema.sql
const app=express();app.set('trust proxy',1);
// Solo registro y foto aceptan cuerpos grandes (imagen en base64); el resto, 50 kb
app.use(['/api/register','/api/account/photo'],express.json({limit:'3mb'}));
app.use(express.json({limit:'50kb'}));
app.use((q,r,n)=>{r.set({'X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY','Referrer-Policy':'same-origin'});n()});
app.use(session({secret:E.SESSION_SECRET||'dev-change-me',resave:false,saveUninitialized:false,cookie:{httpOnly:true,sameSite:'lax',maxAge:864e5,secure:E.NODE_ENV==='production'}}));
app.use(express.static('public'));
for(const m of ['auth','account','history','admin','device'])app.use(require('./src/routes/'+m));
app.use('/api',(q,r)=>fail(r,404,'Ruta no encontrada'));
// Manejo central de errores: nunca se filtran detalles internos al cliente
app.use((err,q,r,n)=>{if(r.headersSent)return n(err);const s=err.status||500;if(s>=500)console.error(err);
  r.status(s).json({error:s>=500?'Error interno del servidor':s===413?'El archivo es demasiado grande':'Solicitud inválida'})});
app.listen(+E.PORT||3000,()=>console.log('SAFEPARK en',E.BASE_URL||'http://localhost:3000'));
