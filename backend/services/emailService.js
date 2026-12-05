const nodemailer = require("nodemailer");

const obtenerConfiguracion = () => {
    const host = process.env.SMTP_HOST;
    const port = Number(process.env.SMTP_PORT);
    const user = process.env.SMTP_USER;
    const password = process.env.SMTP_PASSWORD;
    const from = process.env.SMTP_FROM;

    if (!host || !Number.isInteger(port) || port < 1 || port > 65535 ||
        !user || !password || !from) {
        return null;
    }

    return { host, port, user, password, from };
};

const escaparHtml = (texto) =>
    String(texto).replace(/[&<>"']/g, (caracter) => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        "\"": "&quot;",
        "'": "&#39;"
    })[caracter]);

const correoRecuperacionDisponible = () => Boolean(obtenerConfiguracion());

const enviarCodigoRecuperacion = async ({ correo, nombre, codigo, minutos = 10 }) => {
    const config = obtenerConfiguracion();
    if (!config) {
        const error = new Error("Configuración SMTP incompleta");
        error.code = "SMTP_CONFIG_MISSING";
        throw error;
    }

    const transporter = nodemailer.createTransport({
        host: config.host,
        port: config.port,
        secure: config.port === 465,
        requireTLS: config.port !== 465,
        auth: { user: config.user, pass: config.password },
        connectionTimeout: 15000,
        greetingTimeout: 15000,
        socketTimeout: 20000
    });

    const nombreSeguro = escaparHtml(nombre || "usuario");
    const codigoSeguro = escaparHtml(codigo);

    try {
        await transporter.sendMail({
            from: config.from,
            to: correo,
            subject: "Tu código de recuperación | C.Y.O Distribuciones",
            text: `Hola ${nombre || "usuario"}. Tu código para recuperar la contraseña es: ${codigo}. Vence en ${minutos} minutos y solo puede utilizarse una vez. Si no solicitaste este código, ignora este correo.`,
            html: `<div style="background:#111;color:#fff;padding:32px;font-family:Arial,sans-serif"><div style="max-width:560px;margin:auto;border:1px solid #d4af37;border-radius:12px;padding:28px"><p style="color:#d4af37;letter-spacing:2px;font-size:12px;font-weight:bold">C.Y.O DISTRIBUCIONES</p><h1 style="font-size:24px">Recupera tu contraseña</h1><p>Hola ${nombreSeguro}. Recibimos una solicitud para recuperar el acceso a tu cuenta.</p><p style="margin:28px 0 8px">Tu código de verificación es:</p><div style="background:#252525;border-radius:10px;padding:18px;text-align:center;color:#f5c542;font-size:34px;font-weight:bold;letter-spacing:9px">${codigoSeguro}</div><p>El código vence en ${minutos} minutos y solo puede utilizarse una vez. Tienes un máximo de cinco intentos.</p><p style="color:#aaa;font-size:12px">Si no solicitaste este código, puedes ignorar este mensaje. Tu contraseña no cambiará.</p></div></div>`
        });
    } finally {
        transporter.close();
    }
};

module.exports = {
    correoRecuperacionDisponible,
    enviarCodigoRecuperacion
};
