
/** Configuración central de SafePark */
require('dotenv').config();

const E = {
    ...process.env,

    DEVICE_KEY: process.env.ESP_API_KEY || process.env.DEVICE_KEY || '',
    SESSION_SECRET: process.env.SESSION_SECRET || 'dev-change-me',
    PORT: process.env.PORT || 3000,
    BASE_URL: process.env.BASE_URL || 'http://localhost:3000',
    ADMIN_DOMAIN: process.env.ADMIN_DOMAIN || 'utvm.edu.mx',
    DEBOUNCE_SECONDS: process.env.DEBOUNCE_SECONDS || 10,
    TZ_INST: process.env.TZ_INST || 'America/Mexico_City',

    PHONE: process.env.PHONE || '',
    WA_TOKEN: process.env.WA_TOKEN || '',
    WA_PHONE_ID: process.env.WA_PHONE_ID || '',
    WA_VERSION: process.env.WA_VERSION || 'v26.0',

    NODE_ENV: process.env.NODE_ENV || 'development'
};

module.exports = {
    E,

    TZ: E.TZ_INST,
    DOM: E.ADMIN_DOMAIN.toLowerCase(),

    BASE: E.BASE_URL,

    DEB: +E.DEBOUNCE_SECONDS || 10,

    PROG: [
        'Tecnologías de la Información',
        'Turismo',
        'Gastronomía',
        'Administración',
        'Contaduría',
        'Docente',
        'Personal'
    ],

    whatsapp: {
        token: E.WA_TOKEN,
        phoneId: E.WA_PHONE_ID,
        version: E.WA_VERSION
    }
};
