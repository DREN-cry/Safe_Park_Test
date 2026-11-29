/**
 * Fotografías de perfil. Los bytes se guardan en la tabla `photos` de la BD (Aiven); en users.photo solo queda
 * el nombre aleatorio. Se sirven únicamente por /api/photos/:id con permisos.
 */
const crypto=require('crypto'),{db}=require('../db');
const MAX=+process.env.MAX_PHOTO_BYTES||1572864;                     // tamaño máximo ya decodificado (1.5 MB)
const NAME=/^[a-f0-9]{32}\.(jpg|png|webp)$/;                         // formato de nombre que generamos nosotros
const MIME={jpg:'image/jpeg',png:'image/png',webp:'image/webp'};
// Se comprueban los "magic bytes" reales: el tipo declarado por el cliente no es confiable.
const TYPES={jpeg:{ext:'jpg',ok:b=>b[0]===0xFF&&b[1]===0xD8&&b[2]===0xFF},
  png:{ext:'png',ok:b=>b.subarray(0,8).equals(Buffer.from('89504e470d0a1a0a','hex'))},
  webp:{ext:'webp',ok:b=>b.subarray(0,4).toString()==='RIFF'&&b.subarray(8,12).toString()==='WEBP'}};
/** Valida un data-URL base64 y devuelve {buf,ext}; lanza Error con mensaje legible si no es válido. */
exports.decode=d=>{const m=/^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/]+={0,2})$/.exec(String(d||''));
  if(!m)throw new Error('Agrega una fotografía válida (JPG, PNG o WebP)');
  const buf=Buffer.from(m[2],'base64');
  if(buf.length>MAX)throw new Error('La fotografía supera el tamaño máximo permitido');
  if(!TYPES[m[1]].ok(buf))throw new Error('El archivo no es una imagen válida');
  return{buf,ext:TYPES[m[1]].ext}};
/** Guarda la imagen en la BD y devuelve su nombre aleatorio (asíncrono). */
exports.save=async({buf,ext})=>{const n=crypto.randomBytes(16).toString('hex')+'.'+ext;
  await db.run('INSERT INTO photos(name,mime,data) VALUES(?,?,?)',[n,MIME[ext],buf]);return n};
/** Borra la imagen anterior; un fallo aquí no debe romper la petición. */
exports.remove=async n=>{if(NAME.test(n||''))try{await db.run('DELETE FROM photos WHERE name=?',[n])}catch(e){console.error('photos.remove:',e.message)}};
/** Devuelve {mime,data} (data es un Buffer) o undefined si no existe. */
exports.get=async n=>NAME.test(n||'')?db.get('SELECT mime,data FROM photos WHERE name=?',[n]):undefined;
exports.url=u=>u&&u.photo?`/api/photos/${u.id}?v=${u.photo.slice(0,8)}`:null;   // ?v= evita caché obsoleta al cambiar la foto