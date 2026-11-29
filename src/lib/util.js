/** Utilidades pequeñas compartidas por rutas y servicios. */
const crypto=require('crypto'),{TZ}=require('../config');
exports.sha=s=>crypto.createHash('sha256').update(s).digest('hex');           // para guardar tokens sin exponerlos
exports.now=()=>new Date().toISOString();                                      // instante en UTC
exports.today=()=>new Date().toLocaleDateString('en-CA',{timeZone:TZ});        // día calendario institucional (AAAA-MM-DD)
exports.fail=(r,c,m,x={})=>r.status(c).json({error:m,...x});                   // respuesta de error uniforme
exports.rx={email:/^[^\s@]+@[^\s@]+\.[^\s@]+$/,tel:/^\d{10}$/,name:/^[\p{L}\s.'-]{2,60}$/u};
exports.strong=p=>typeof p==='string'&&p.length>=8&&/\d/.test(p)&&/[A-Za-z]/.test(p);
