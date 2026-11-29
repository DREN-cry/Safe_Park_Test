/**
 * Una sola vez: crea la tabla photos en Aiven y sube las fotos que hoy están como archivos en storage/photos.
 * Ejecutar desde la raíz del proyecto, con las variables DB_* definidas y ca.pem en la misma carpeta:
 *   node subir_fotos.js
 * Se puede repetir sin problema (INSERT IGNORE). No borra nada del disco.
 */
const mysql=require('mysql2/promise'),fs=require('fs'),path=require('path');
const DIR=path.join(__dirname,'storage/photos');
const NAME=/^[a-f0-9]{32}\.(jpg|png|webp)$/;
const MIME={jpg:'image/jpeg',png:'image/png',webp:'image/webp'};
 
(async()=>{
  const env=process.env,v=(a,b)=>env[a]??env[b];   // acepta AIVEN_* o DB_*
  const c=await mysql.createConnection({host:v('AIVEN_HOST','DB_HOST'),port:+v('AIVEN_PORT','DB_PORT'),user:v('AIVEN_USER','DB_USER'),password:v('AIVEN_PASSWORD','DB_PASSWORD'),database:v('AIVEN_DB','DB_NAME')||'defaultdb',ssl:{ca:fs.readFileSync('ca.pem')}});
 
  await c.query(`CREATE TABLE IF NOT EXISTS photos(
    name VARCHAR(100) PRIMARY KEY,
    mime VARCHAR(40) NOT NULL,
    data MEDIUMBLOB NOT NULL
  )`);
  console.log('Tabla photos lista');
 
  const files=fs.existsSync(DIR)?fs.readdirSync(DIR).filter(f=>NAME.test(f)):[];
  let subidas=0;
  for(const f of files){
    const ext=f.split('.').pop();
    const [r]=await c.query('INSERT IGNORE INTO photos(name,mime,data) VALUES(?,?,?)',[f,MIME[ext],fs.readFileSync(path.join(DIR,f))]);
    if(r.affectedRows)subidas++;
  }
  console.log(`Archivos en disco: ${files.length}, subidos ahora: ${subidas}`);
 
  // Usuarios cuya foto no existe en la tabla (quedarían sin imagen)
  const [huerfanos]=await c.query('SELECT u.id,u.email,u.photo FROM users u WHERE u.photo IS NOT NULL AND u.photo<>\'\' AND NOT EXISTS(SELECT 1 FROM photos p WHERE p.name=u.photo)');
  console.log(huerfanos.length?'Usuarios con foto faltante:':'Todos los usuarios con foto tienen su imagen en Aiven',huerfanos.length?huerfanos:'');
 
  await c.end();
})().catch(e=>{console.error('Error:',e.message);process.exit(1)});
 