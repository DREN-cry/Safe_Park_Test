/** Limitador simple de intentos por IP y ruta (en memoria). Para varios servidores usar un almacén compartido. */
const {fail}=require('../lib/util'),hits=new Map();
module.exports=n=>(q,r,nx)=>{const k=q.ip+q.path,a=(hits.get(k)||[]).filter(t=>Date.now()-t<9e5);
  if(a.length>=n)return fail(r,429,'Demasiados intentos. Espera unos minutos.');a.push(Date.now());hits.set(k,a);nx()};
