
const config = require('../config');

const { token, phoneId, version } = config.whatsapp;

const API_VERSION = version || 'v26.0';
const BASE = `https://graph.facebook.com/${API_VERSION}/${String(phoneId || '').trim()}/messages`;

async function enviar(payload) {
    if (!token || !phoneId) {
        throw new Error('Falta configurar WA_TOKEN o WA_PHONE_ID');
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);

    try {
        const res = await fetch(BASE, {
            method: 'POST',
            headers: {
                Authorization: `Bearer ${token}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                messaging_product: 'whatsapp',
                ...payload
            }),
            signal: controller.signal
        });

        const data = await res.json();

        if (!res.ok) {
            console.error('Error WhatsApp:', {
                status: res.status,
                error: data.error?.message,
                code: data.error?.code
            });

            throw new Error(
                data.error?.message || 'Error al enviar WhatsApp'
            );
        }

        return data;

    } finally {
        clearTimeout(timeout);
    }
}

// Enviar texto dentro de la ventana de atención de 24 horas.
async function enviarTexto(to, body) {
    return enviar({
        to: String(to).replace(/\D/g, ''),
        type: 'text',
        text: {
            preview_url: false,
            body
        }
    });
}

// Enviar plantilla aprobada por Meta.
async function enviarPlantilla(to, name, lang = 'es_MX', components = []) {
    return enviar({
        to: String(to).replace(/\D/g, ''),
        type: 'template',
        template: {
            name,
            language: { code: lang },
            components
        }
    });
}

module.exports = {
    enviarTexto,
    enviarPlantilla
};
