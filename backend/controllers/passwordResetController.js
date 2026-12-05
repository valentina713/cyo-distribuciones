const { createHmac, randomInt, timingSafeEqual } = require("node:crypto");
const argon2 = require("argon2");
const conexion = require("../config/db");
const {
    correoRecuperacionDisponible,
    enviarCodigoRecuperacion
} = require("../services/emailService");

const MENSAJE_SOLICITUD =
    "Si el correo corresponde a una cuenta activa, recibirás un código de recuperación.";
const DURACION_CODIGO_MINUTOS = 10;
const MAX_INTENTOS = 5;

// El secreto evita que un volcado de la base de datos permita probar fácilmente
// todas las combinaciones posibles del código de seis dígitos.
const hashCodigo = (correo, codigo) => {
    const secreto = process.env.RESET_CODE_SECRET || process.env.JWT_SECRET;
    if (!secreto) throw new Error("Falta configurar RESET_CODE_SECRET o JWT_SECRET");
    return createHmac("sha256", secreto)
        .update(`${correo.toLowerCase()}:${codigo}`)
        .digest("hex");
};

const solicitarRecuperacion = async (req, res) => {
    const correo = typeof req.body?.correo === "string"
        ? req.body.correo.trim().toLowerCase()
        : "";

    if (!correo || correo.length > 100 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) {
        return res.status(400).json({ mensaje: "Ingresa un correo electrónico válido" });
    }

    if (!correoRecuperacionDisponible()) {
        return res.status(503).json({
            mensaje: "El servicio de correo no está configurado. Revisa las variables SMTP del backend."
        });
    }

    let connection;
    let codigoHash;
    let usuario;

    try {
        const [usuarios] = await conexion.promise().query(
            `SELECT usu_id_usuario, usu_nombre_completo, usu_correo_electronico
             FROM usuarios
             WHERE LOWER(usu_correo_electronico) = ?
               AND usu_estado = 'Activo'
             LIMIT 1`,
            [correo]
        );

        // La misma respuesta evita revelar si un correo está registrado.
        if (usuarios.length === 0) {
            return res.status(200).json({ mensaje: MENSAJE_SOLICITUD });
        }

        usuario = usuarios[0];
        connection = await conexion.promise().getConnection();
        await connection.beginTransaction();

        const [recientes] = await connection.query(
            `SELECT token_id
             FROM password_reset_tokens
             WHERE usu_id_usuario = ?
               AND created_at > DATE_SUB(NOW(), INTERVAL 60 SECOND)
             ORDER BY created_at DESC
             LIMIT 1
             FOR UPDATE`,
            [usuario.usu_id_usuario]
        );

        if (recientes.length > 0) {
            await connection.rollback();
            // Mantener una respuesta genérica también evita revelar si el correo existe.
            return res.status(200).json({ mensaje: MENSAJE_SOLICITUD });
        }

        const codigo = String(randomInt(0, 1000000)).padStart(6, "0");
        codigoHash = hashCodigo(correo, codigo);

        await connection.query(
            `UPDATE password_reset_tokens
             SET used_at = UTC_TIMESTAMP()
             WHERE usu_id_usuario = ? AND used_at IS NULL`,
            [usuario.usu_id_usuario]
        );

        await connection.query(
            `INSERT INTO password_reset_tokens
             (usu_id_usuario, token_hash, expires_at, attempts)
             VALUES (?, ?, DATE_ADD(UTC_TIMESTAMP(), INTERVAL ${DURACION_CODIGO_MINUTOS} MINUTE), 0)`,
            [usuario.usu_id_usuario, codigoHash]
        );

        await connection.commit();
        connection.release();
        connection = null;

        try {
            await enviarCodigoRecuperacion({
                correo: usuario.usu_correo_electronico,
                nombre: usuario.usu_nombre_completo,
                codigo,
                minutos: DURACION_CODIGO_MINUTOS
            });
        } catch (errorCorreo) {
            await conexion.promise().query(
                `UPDATE password_reset_tokens
                 SET used_at = UTC_TIMESTAMP()
                 WHERE token_hash = ? AND used_at IS NULL`,
                [codigoHash]
            );
            console.error("ERROR AL ENVIAR CÓDIGO DE RECUPERACIÓN:", errorCorreo.message);
            return res.status(503).json({
                mensaje: "No se pudo enviar el código. Revisa la configuración del correo e inténtalo más tarde."
            });
        }

        return res.status(200).json({ mensaje: MENSAJE_SOLICITUD });
    } catch (error) {
        if (connection) {
            try { await connection.rollback(); } catch (rollbackError) {
                console.error("ERROR AL REVERTIR SOLICITUD:", rollbackError.message);
            }
        }
        console.error("ERROR AL SOLICITAR RECUPERACIÓN:", error.message);
        return res.status(500).json({ mensaje: "No se pudo procesar la solicitud de recuperación" });
    } finally {
        if (connection) connection.release();
    }
};

const verificarCodigoYRestablecer = async (req, res) => {
    const correo = typeof req.body?.correo === "string"
        ? req.body.correo.trim().toLowerCase()
        : "";
    const codigo = typeof req.body?.codigo === "string"
        ? req.body.codigo.trim()
        : "";
    const contrasena = req.body?.contrasena;

    if (
        !correo || correo.length > 100 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo) ||
        !/^\d{6}$/.test(codigo) ||
        typeof contrasena !== "string" || contrasena.length < 8 || contrasena.length > 128
    ) {
        return res.status(400).json({
            mensaje: "Verifica el correo, el código de seis dígitos y la contraseña (8 a 128 caracteres)."
        });
    }

    let connection;

    try {
        connection = await conexion.promise().getConnection();
        await connection.beginTransaction();

        const [usuarios] = await connection.query(
            `SELECT usu_id_usuario
             FROM usuarios
             WHERE LOWER(usu_correo_electronico) = ? AND usu_estado = 'Activo'
             LIMIT 1`,
            [correo]
        );

        if (usuarios.length === 0) {
            await connection.rollback();
            return res.status(400).json({ mensaje: "El código es inválido o ha vencido. Solicita uno nuevo." });
        }

        const usuarioId = usuarios[0].usu_id_usuario;
        const [codigos] = await connection.query(
            `SELECT token_id, token_hash, attempts
             FROM password_reset_tokens
             WHERE usu_id_usuario = ?
               AND used_at IS NULL
               AND expires_at > UTC_TIMESTAMP()
             ORDER BY created_at DESC
             LIMIT 1
             FOR UPDATE`,
            [usuarioId]
        );

        if (codigos.length === 0) {
            await connection.rollback();
            return res.status(400).json({ mensaje: "El código es inválido o ha vencido. Solicita uno nuevo." });
        }

        const registro = codigos[0];
        if (Number(registro.attempts) >= MAX_INTENTOS) {
            await connection.query(
                "UPDATE password_reset_tokens SET used_at = UTC_TIMESTAMP() WHERE token_id = ?",
                [registro.token_id]
            );
            await connection.commit();
            return res.status(429).json({ mensaje: "Superaste los cinco intentos. Solicita un código nuevo." });
        }

        const hashIngresado = Buffer.from(hashCodigo(correo, codigo), "hex");
        const hashAlmacenado = Buffer.from(registro.token_hash, "hex");
        const codigoCorrecto = hashIngresado.length === hashAlmacenado.length &&
            timingSafeEqual(hashIngresado, hashAlmacenado);
        if (!codigoCorrecto) {
            const intentosActualizados = Number(registro.attempts) + 1;
            await connection.query(
                `UPDATE password_reset_tokens
                 SET attempts = ?,
                     used_at = CASE WHEN ? >= ${MAX_INTENTOS} THEN UTC_TIMESTAMP() ELSE used_at END
                 WHERE token_id = ?`,
                [intentosActualizados, intentosActualizados, registro.token_id]
            );
            await connection.commit();
            const restantes = MAX_INTENTOS - intentosActualizados;
            return res.status(400).json({
                mensaje: restantes > 0
                    ? `El código ingresado no es correcto. Te quedan ${restantes} intentos.`
                    : "Superaste los cinco intentos. Solicita un código nuevo."
            });
        }

        const nuevoHash = await argon2.hash(contrasena);
        await connection.query(
            `UPDATE usuarios
             SET usu_contrasena = ?
             WHERE usu_id_usuario = ? AND usu_estado = 'Activo'`,
            [nuevoHash, usuarioId]
        );

        await connection.query(
            `UPDATE password_reset_tokens
             SET used_at = UTC_TIMESTAMP()
             WHERE usu_id_usuario = ? AND used_at IS NULL`,
            [usuarioId]
        );

        await connection.commit();
        return res.status(200).json({
            mensaje: "¡Contraseña actualizada correctamente! Ya puedes iniciar sesión."
        });
    } catch (error) {
        if (connection) {
            try { await connection.rollback(); } catch (rollbackError) {
                console.error("ERROR AL REVERTIR RESTABLECIMIENTO:", rollbackError.message);
            }
        }
        console.error("ERROR AL RESTABLECER CONTRASEÑA:", error.message);
        return res.status(500).json({ mensaje: "No se pudo actualizar la contraseña" });
    } finally {
        if (connection) connection.release();
    }
};

module.exports = {
    solicitarRecuperacion,
    verificarCodigoYRestablecer
};
