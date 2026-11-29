/**
 * Acceso a la base de datos: MySQL mediante un pool de mysql2.
 * Las tablas ya existen en el servidor (se crearon con migrar.js), así que aquí no se aplica ningún esquema.
 * API (todo devuelve promesas):
 *   db.get(sql,params)  -> primera fila o undefined
 *   db.all(sql,params)  -> arreglo de filas
 *   db.run(sql,params)  -> { changes, lastInsertRowid }
 *   db.tx(async t=>{})  -> transacción; "t" tiene get/all/run sobre la misma conexión (commit/rollback automático)
 */
const mysql=require('mysql2/promise'),fs=require('fs'),path=require('path'),{E}=require('./config');
// Acepta DB_* (hosting) o AIVEN_* (las que ya usas en PowerShell)
const ALT={DB_HOST:'AIVEN_HOST',DB_PORT:'AIVEN_PORT',DB_USER:'AIVEN_USER',DB_PASSWORD:'AIVEN_PASSWORD',DB_NAME:'AIVEN_DB'};
const g=k=>E[k]??process.env[k]??process.env[ALT[k]];
 
// Certificado SSL 
let ca;

if (g('DB_CA_CERT')) {
  // Certificado proporcionado por Northflank
  ca = g('DB_CA_CERT').replace(/\\n/g, '\n').trim();
} else if (g('DB_CA_FILE')) {
  // Certificado indicado mediante una ruta
  ca = fs.readFileSync(g('DB_CA_FILE'), 'utf8');
} else if (E.NODE_ENV !== 'production') {
  // Certificado local para desarrollo
  ca = fs.readFileSync(
    path.join(__dirname, '../ca.pem'),
    'utf8'
  );
} else {
  throw new Error(
    'Falta DB_CA_CERT: configura el certificado SSL de Aiven'
  );
}

if (!ca.includes('-----BEGIN CERTIFICATE-----')) {
  throw new Error('El certificado DB_CA_CERT no tiene un formato PEM válido');
}
 
const pool=mysql.createPool({
  host:g('DB_HOST'),port:Number(g('DB_PORT')||3306),user:g('DB_USER'),password:g('DB_PASSWORD'),
  database:g('DB_NAME')||'defaultdb',ssl:{ca,minVersion:'TLSv1.2'},charset:'utf8mb4',
  waitForConnections:true,connectionLimit:5,connectTimeout:8000,
  enableKeepAlive:true,keepAliveInitialDelay:10000,
  maxIdle:2,idleTimeout:20000   // cierra las inactivas antes de que TiDB las corte
});

// Reintenta UNA vez las consultas de solo lectura si la conexión del pool estaba rota
const RESET=['ECONNRESET','PROTOCOL_CONNECTION_LOST','EPIPE'];
const retry=async f=>{try{return await f()}catch(e){if(RESET.includes(e.code))return await f();throw e}};

const mk=(h,rt)=>{
  const read=(sql,p)=>rt?retry(()=>h.query(sql,p)):h.query(sql,p);
  return{
    all:async(sql,p=[])=>(await read(sql,p))[0],
    get:async(sql,p=[])=>(await read(sql,p))[0][0],
    run:async(sql,p=[])=>{const[x]=await h.query(sql,p);return{changes:x.affectedRows,lastInsertRowid:x.insertId}}
  }
};

const db={...mk(pool,true),async tx(fn){
  const c=await pool.getConnection();
  try{await c.beginTransaction();const v=await fn(mk(c,false));await c.commit();return v}
  catch(e){await c.rollback();throw e}
  finally{c.release()}
}};
 
module.exports={db,pool};