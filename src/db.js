
/**
 * Acceso a MySQL mediante mysql2/promise.
 * Las tablas ya existen y fueron creadas mediante migrar.js.
 */

const mysql = require('mysql2/promise');
const fs = require('fs');
const path = require('path');
const { E } = require('./config');

// Variables alternativas para desarrollo
const ALT = {
  DB_HOST: 'AIVEN_HOST',
  DB_PORT: 'AIVEN_PORT',
  DB_USER: 'AIVEN_USER',
  DB_PASSWORD: 'AIVEN_PASSWORD',
  DB_NAME: 'AIVEN_DB'
};

const g = k => E[k] ?? process.env[k] ?? process.env[ALT[k]];

// Validar configuración
const required = ['DB_HOST', 'DB_USER', 'DB_PASSWORD', 'DB_NAME'];

for (const key of required) {
  if (!g(key)) {
    throw new Error(`Falta configurar la variable ${key}`);
  }
}

// Certificado SSL de Aiven
let ca;

if (g('DB_CA_CERT')) {
  ca = g('DB_CA_CERT').replace(/\\n/g, '\n').trim();
} else if (g('DB_CA_FILE')) {
  ca = fs.readFileSync(g('DB_CA_FILE'), 'utf8');
} else if (g('NODE_ENV') !== 'production') {
  ca = fs.readFileSync(
    path.join(__dirname, '../ca.pem'),
    'utf8'
  );
} else {
  throw new Error('Falta DB_CA_CERT: configura el certificado SSL de Aiven');
}

if (!ca.includes('-----BEGIN CERTIFICATE-----')) {
  throw new Error('El certificado SSL no tiene un formato PEM válido');
}

// Pool de conexiones
const pool = mysql.createPool({
  host: g('DB_HOST'),
  port: Number(g('DB_PORT') || 3306),
  user: g('DB_USER'),
  password: g('DB_PASSWORD'),
  database: g('DB_NAME'),
  ssl: {
    ca,
    minVersion: 'TLSv1.2'
  },
  charset: 'utf8mb4',
  waitForConnections: true,
  connectionLimit: 5,
  connectTimeout: 10000,
  enableKeepAlive: true,
  keepAliveInitialDelay: 10000,
  maxIdle: 2,
  idleTimeout: 20000
});

// Reintentar una vez ciertos errores de conexión en lecturas
const RESET = [
  'ECONNRESET',
  'PROTOCOL_CONNECTION_LOST',
  'EPIPE'
];

const retry = async fn => {
  try {
    return await fn();
  } catch (e) {
    if (RESET.includes(e.code)) {
      return await fn();
    }
    throw e;
  }
};

// Interfaz compatible con el resto del proyecto
const mk = (h, rt) => {
  const read = (sql, p) =>
    rt ? retry(() => h.query(sql, p)) : h.query(sql, p);

  return {
    all: async (sql, p = []) =>
      (await read(sql, p))[0],

    get: async (sql, p = []) =>
      (await read(sql, p))[0][0],

    run: async (sql, p = []) => {
      const [x] = await h.query(sql, p);

      return {
        changes: x.affectedRows,
        lastInsertRowid: x.insertId
      };
    }
  };
};

// Transacciones
const db = {
  ...mk(pool, true),

  async tx(fn) {
    const c = await pool.getConnection();

    try {
      await c.beginTransaction();

      const result = await fn(mk(c, false));

      await c.commit();

      return result;
    } catch (e) {
      try {
        await c.rollback();
      } catch (rollbackError) {
        console.error('Error al revertir transacción:', rollbackError.message);
      }

      throw e;
    } finally {
      c.release();
    }
  }
};

module.exports = { db, pool };
