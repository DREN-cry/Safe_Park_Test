const base = require('../db');
const raw = base.pool || base.db || base;

async function q(sql, p = []) {
  // better-sqlite3
  if (typeof raw.prepare === 'function') {
    const st = raw.prepare(sql);
    return st.reader ? st.all(...p) : st.run(...p);
  }
  // mysql2 (pool o conexión; también promise wrapper)
  if (typeof raw.query === 'function') {
    const r = await raw.query(sql, p);
    return Array.isArray(r) && Array.isArray(r[0]) ? r[0] : r;
  }
  throw new Error('db.js exporta algo no reconocido. Claves: ' + Object.keys(base).join(', '));
}

const db = { all: q, run: q };

const ANTIREBOTE_MS = 5000;
const TIPO_ENTRADA = 'entrada';   // ajusta si tu panel usa otros valores en access_log.tipo
const TIPO_SALIDA = 'salida';
const ultimos = new Map();        // uid -> timestamp de la última lectura procesada

// at = 'YYYY-MM-DD HH:mm:ss' en hora de México; day = 'YYYY-MM-DD'
function ahoraLocal() {
  const at = new Date().toLocaleString('sv-SE', { timeZone: 'America/Mexico_City' });
  return { at, day: at.slice(0, 10) };
}

async function registrarRfid(uid, dispositivo) {
  // 1. Anti-rebote
  const ahora = Date.now();
  if (ahora - (ultimos.get(uid) || 0) < ANTIREBOTE_MS) {
    return { ok: true, accion: 'ignorado', mensaje: 'Lectura repetida' };
  }
  ultimos.set(uid, ahora);

  const { at, day } = ahoraLocal();

  // 2. Tarjeta + usuario + vehículo
  const [card] = await db.all(
    `SELECT c.id AS card_id, c.active AS card_active, c.vehicle_id,
        u.id AS user_id, u.nombres, u.ap_paterno, u.telefono, u.active AS user_active,
        v.placa, v.marca, v.modelo, v.active AS vehicle_active
   FROM rfid_cards c
       LEFT JOIN users u ON u.id = c.user_id
       LEFT JOIN vehicles v ON v.id = c.vehicle_id
      WHERE c.uid = ?`,
    [uid]
  );

  // 3. Tarjeta desconocida: queda en scans para vincularla desde el panel
  if (!card) {
    await db.run('INSERT INTO scans (uid, at) VALUES (?, ?)', [uid, at]);
    return { ok: false, accion: 'denegado', mensaje: 'Tarjeta no registrada' };
  }

  // 4. Tarjeta sin usuario, o algo inactivo
  if (!card.user_id) {
    return { ok: false, accion: 'denegado', mensaje: 'Tarjeta sin usuario asignado' };
  }
  const motivo =
    !card.card_active ? 'Tarjeta desactivada' :
    !card.user_active ? 'Usuario inactivo' :
    (card.vehicle_id && !card.vehicle_active) ? 'Vehículo inactivo' : null;

  if (motivo) {
    await db.run(
      `INSERT INTO access_log (user_id, vehicle_id, uid, tipo, at, day, source, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [card.user_id, card.vehicle_id || null, uid, null, at, day, 'rfid', 'denegado']
    );
    return { ok: false, accion: 'denegado', mensaje: motivo };
  }

  // 5. Alternar entrada/salida según el último movimiento válido
  const [ultimo] = card.vehicle_id
    ? await db.all(
        `SELECT tipo FROM access_log
          WHERE user_id = ? AND vehicle_id = ? AND status = 'ok'
          ORDER BY id DESC LIMIT 1`,
        [card.user_id, card.vehicle_id])
    : await db.all(
        `SELECT tipo FROM access_log
          WHERE user_id = ? AND status = 'ok'
          ORDER BY id DESC LIMIT 1`,
        [card.user_id]);

  const tipo = ultimo && ultimo.tipo === TIPO_ENTRADA ? TIPO_SALIDA : TIPO_ENTRADA;

  await db.run(
    `INSERT INTO access_log (user_id, vehicle_id, uid, tipo, at, day, source, status)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [card.user_id, card.vehicle_id || null, uid, tipo, at, day, 'rfid', 'ok']
  );
  console.log(`RFID ${uid} (${dispositivo}) -> ${tipo}`);

  const nombre = [card.nombres, card.ap_paterno].filter(Boolean).join(' ');

  // 6. Aviso por WhatsApp sin bloquear la respuesta al ESP32
  avisarWhatsApp(card, tipo).catch(e => console.error('WhatsApp:', e.message));

  return {
    ok: true,
    accion: tipo,
    placa: card.placa || null,
    nombre,
    mensaje: `${tipo === TIPO_ENTRADA ? 'Bienvenido' : 'Hasta luego'} ${card.nombres || ''}`.trim(),
  };
}

async function avisarWhatsApp(card, tipo) {
  if (!card.telefono) {
    console.log('WA: el usuario', card.user_id, 'no tiene telefono');
    return;
  }

  let activo = false;
  try {
    const [cfg] = await db.all("SELECT v FROM settings WHERE k = 'whatsapp_enabled'");
    activo = !!cfg && String(cfg.v) === '1';
  } catch (e) {
    console.log('WA: error leyendo settings ->', e.message);
    return;
  }
  if (!activo) {
    console.log("WA: 'whatsapp_enabled' no está en '1' en settings");
    return;
  }

  const wa = require('./whatsapp');
  const to = '52' + String(card.telefono).replace(/\D/g, '').slice(-10);
  const nombreUsuario = card.nombres || 'usuario';
  const vehiculo = [card.marca, card.modelo].filter(Boolean).join(' ') || 'vehículo';

  console.log('WA: enviando plantilla a', to);
  const r = await wa.enviarPlantilla(to, 'mensaje_safe_park_v2', 'es', [
    {
      type: 'body',
      parameters: [
        { type: 'text', text: nombreUsuario },  // {{1}}
        { type: 'text', text: tipo },           // {{2}} entrada o salida
        { type: 'text', text: vehiculo },       // {{3}}
      ],
    },
  ]);
  console.log('WA: aceptado por Meta ->', JSON.stringify(r));
}
module.exports = { registrarRfid };