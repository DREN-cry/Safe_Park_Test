const express = require('express');
const config = require('../config');
const db = require('../db');   // descomenta y ajusta a como exporta tu db.js7
const { registrarRfid } = require('../services/accesos');

const router = express.Router();

// Solo el ESP32 con la clave correcta puede llamar
router.use((req, res, next) => {
  if (req.get('x-api-key') !== process.env.ESP_API_KEY) {
    return res.status(401).json({ ok: false, mensaje: 'No autorizado' });
  }
  next();
});

router.post('/', async (req, res) => {
  const uid = String(req.body.uid || '').toLowerCase();
  const dispositivo = req.body.dispositivo || 'desconocido';
  if (!uid) return res.status(400).json({ ok: false, mensaje: 'Falta uid' });


  try {
    const r = await registrarRfid(uid, dispositivo);
    // 200 si fue entrada, salida o lectura repetida; 403 si la tarjeta no es válida
    res.status(r.ok || r.accion === 'ignorado' ? 200 : 403).json(r);
  } catch (e) {
    console.error(e);
    res.status(500).json({ ok: false, mensaje: 'Error del servidor' });
  }
});

module.exports = router;