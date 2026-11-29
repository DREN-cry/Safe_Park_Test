/** Envío de correo por SMTP. Sin SMTP_HOST el enlace se imprime en consola (solo desarrollo).
 * mail(to, asunto, texto, html?) → si se pasa html, el correo lleva ese diseño y el texto queda como alternativa. */
const nodemailer=require('nodemailer'),{E}=require('../config');
const tx=E.SMTP_HOST?nodemailer.createTransport({host:E.SMTP_HOST,port:+E.SMTP_PORT||587,secure:E.SMTP_PORT==='465',auth:{user:E.SMTP_USER,pass:E.SMTP_PASS}}):null;
exports.mail=async(to,sub,text,html)=>{if(!tx){console.log(`\n[MAIL DEV → ${to}] ${sub}\n${text}\n`);return}
  try{await tx.sendMail({from:E.MAIL_FROM||E.SMTP_USER,to,subject:sub,text,...(html?{html}:{})})}catch(e){console.error('SMTP:',e.message)}};