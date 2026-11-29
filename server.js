
require('dotenv').config();

// Punto de arranque de SafePark
const express = require('express');
const session = require('express-session');
const { E } = require('./src/config');
const { fail } = require('./src/lib/util');

// Inicializar conexión a MySQL
require('./src/db');

const app = express();

app.set('trust proxy', 1);

// Límites de solicitudes
app.use(
  ['/api/register', '/api/account/photo'],
  express.json({ limit: '3mb' })
);

app.use(express.json({ limit: '50kb' }));

// Encabezados de seguridad
app.use((q, r, n) => {
  r.set({
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'same-origin'
  });
  n();
});

// Sesiones
app.use(session({
  secret: E.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    sameSite: 'lax',
    maxAge: 864e5,
    secure: E.NODE_ENV === 'production'
  }
}));

// Archivos estáticos
app.use(express.static('public'));

// Rutas
for (const m of ['auth', 'account', 'history', 'admin', 'device']) {
  app.use(require('./src/routes/' + m));
}

// Ruta API inexistente
app.use('/api', (q, r) => fail(r, 404, 'Ruta no encontrada'));

// Manejo central de errores
app.use((err, q, r, n) => {
  if (r.headersSent) return n(err);

  const s = err.status || 500;

  if (s >= 500) console.error(err);

  r.status(s).json({
    error: s >= 500
      ? 'Error interno del servidor'
      : s === 413
        ? 'El archivo es demasiado grande'
        : 'Solicitud inválida'
  });
});

// Iniciar servidor
const PORT = Number(E.PORT) || 3000;

app.listen(PORT, '0.0.0.0', () => {
  console.log(`SAFEPARK en ${E.BASE_URL}`);
});
