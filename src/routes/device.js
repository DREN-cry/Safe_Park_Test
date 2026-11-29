
/** Lector RFID (ESP32/ESP8266 + MFRC522) */
const router = require('../lib/router')();
const crypto = require('crypto');
const { db } = require('../db');
const { E, DEB } = require('../config');
const { fail, today, now } = require('../lib/util');
const events = require('../services/events');
const whatsapp = require('../services/whatsapp');

router.post('/api/device/scan', async (q, r) => {
    // Autenticación del dispositivo
    const k = q.get('x-api-key');

    if (
        !E.DEVICE_KEY ||
        !k ||
        k.length !== E.DEVICE_KEY.length ||
        !crypto.timingSafeEqual(
            Buffer.from(k),
            Buffer.from(E.DEVICE_KEY)
        )
    ) {
        return fail(r, 401, 'No autorizado');
    }

    // Normalizar UID
    const uid = String(q.body.uid || '')
        .toUpperCase()
        .replace(/[^0-9A-F]/g, '');

    if (uid.length < 8) {
        return fail(r, 400, 'UID inválido');
    }

    // Guardar lectura RFID
    await db.run(
        'INSERT INTO scans(uid, `at`) VALUES(?, ?)',
        [uid, now()]
    );

    // Buscar tarjeta activa
    const c = await db.get(
    `SELECT
        rc.*,
        u.telefono,
        CONCAT_WS(' ',
            u.nombres,
            u.ap_paterno,
            u.ap_materno
        ) AS nombre,
        CONCAT_WS(' ',
            v.marca,
            v.modelo
        ) AS modelo
     FROM rfid_cards rc
     INNER JOIN users u ON u.id = rc.user_id
     LEFT JOIN vehicles v ON v.id = rc.vehicle_id
     WHERE rc.uid = ? AND rc.active = 1`,
    [uid]
);
    

    if (!c) {
        return r.status(202).json({
            ok: true,
            registered: false
        });
    }

    // Consultar último movimiento
    const l = await db.get(
        `SELECT * FROM access_log
         WHERE user_id = ?
         AND COALESCE(vehicle_id, 0) = ?
         AND status = 'ok'
         ORDER BY id DESC LIMIT 1`,
        [c.user_id, c.vehicle_id || 0]
    );

    // Evitar lecturas repetidas
    if (l && Date.now() - Date.parse(l.at) < DEB * 1e3) {
        return r.json({
            ok: true,
            duplicate: true
        });
    }

    // Determinar entrada o salida
    const tipo = l && l.tipo === 'entrada'
        ? 'salida'
        : 'entrada';

    // Registrar movimiento
    const ins = await db.run(
        `INSERT INTO access_log
        (user_id, vehicle_id, uid, tipo, \`at\`, day, source)
        VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [c.user_id, c.vehicle_id, uid, tipo, now(), today(), 'rfid']
    );

    // Notificar al dashboard mediante SSE
    await events.announce(ins.lastInsertRowid);

   
// Enviar notificación al propietario de la tarjeta RFID

// Enviar plantilla de WhatsApp al propietario
try {
    let telefono = String(c.telefono || '').replace(/\D/g, '');

    // Agregar código de país de México
    if (telefono.length === 10) {
        telefono = '52' + telefono;
    }

    if (!/^52\d{10}$/.test(telefono)) {
        console.warn(
            'Número telefónico inválido para el usuario:',
            c.user_id
        );
    } else {
        const resultado = await whatsapp.enviarPlantilla(
            telefono,
            'mensaje_safe_park',
            'es',
            [
                {
                    type: 'body',
                    parameters: [
                        {
                            type: 'text',
                            text: c.nombre || 'Usuario'
                        },
                        {
                            type: 'text',
                            text: c.modelo || 'motocicleta'
                        },
                        {
                            type: 'text',
                            text: tipo
                        }
                    ]
                }
            ]
        );

        console.log(
            'Plantilla WhatsApp aceptada por Meta:',
            c.user_id,
            resultado
        );
    }
} catch (error) {
    console.error('Error WhatsApp:', error.message);
}



    return r.json({
        ok: true,
        tipo
    });
});

module.exports = router;
