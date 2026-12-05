const conexion = require("../config/db");
const argon2 = require("argon2");
const jwt = require("jsonwebtoken");

const registrarUsuario = async (req, res) => {
    const {
        documento,
        nombre,
        correo,
        direccion,
        fechaNacimiento,
        telefono,
        contrasena
    } = req.body || {};

    const datos = {
        documento: String(documento || "").trim(),
        nombre: String(nombre || "").trim(),
        correo: String(correo || "").trim().toLowerCase(),
        direccion: String(direccion || "").trim(),
        fechaNacimiento: String(fechaNacimiento || "").trim(),
        telefono: String(telefono || "").trim()
    };

    if (
        !datos.documento || !datos.nombre || !datos.correo ||
        !datos.direccion || !datos.fechaNacimiento ||
        !datos.telefono || typeof contrasena !== "string" || !contrasena
    ) {
        return res.status(400).json({
            mensaje: "Completa documento, nombre, correo, dirección, fecha de nacimiento, teléfono y contraseña"
        });
    }

    if (
        datos.documento.length > 20 || datos.nombre.length > 100 ||
        datos.correo.length > 100 || datos.direccion.length > 150 ||
        datos.telefono.length > 20 || !/^\d{4}-\d{2}-\d{2}$/.test(datos.fechaNacimiento)
    ) {
        return res.status(400).json({
            mensaje: "Uno o más campos tienen un formato o una longitud no válida"
        });
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(datos.correo)) {
        return res.status(400).json({
            mensaje: "Ingresa un correo electrónico válido"
        });
    }

    if (contrasena.length < 8) {
        return res.status(400).json({
            mensaje: "La contraseña debe tener al menos 8 caracteres"
        });
    }

    const fecha = new Date(`${datos.fechaNacimiento}T00:00:00`);
    if (Number.isNaN(fecha.getTime()) || fecha.toISOString().slice(0, 10) !== datos.fechaNacimiento) {
        return res.status(400).json({
            mensaje: "La fecha de nacimiento no es válida"
        });
    }

    const hoy = new Date();
    const fechaLimite = new Date(
        hoy.getFullYear() - 18,
        hoy.getMonth(),
        hoy.getDate()
    );

    if (fecha > fechaLimite) {
        return res.status(400).json({
            mensaje: "El usuario debe tener al menos 18 años"
        });
    }

    try {
        const hash = await argon2.hash(contrasena);

        await conexion.promise().query(
            `INSERT INTO usuarios (
                usu_documento,
                usu_nombre_completo,
                usu_correo_electronico,
                usu_direccion,
                usu_contrasena,
                usu_fecha_nacimiento,
                usu_telefono,
                usu_rol,
                usu_estado
            ) VALUES (?, ?, ?, ?, ?, ?, ?, 'Cliente', 'Activo')`,
            [
                datos.documento,
                datos.nombre,
                datos.correo,
                datos.direccion,
                hash,
                datos.fechaNacimiento,
                datos.telefono
            ]
        );

        return res.status(201).json({
            mensaje: "Cliente registrado correctamente"
        });
    } catch (error) {
        if (error.code === "ER_DUP_ENTRY") {
            return res.status(409).json({
                mensaje: "Ya existe una cuenta con ese documento o correo electrónico"
            });
        }

        if (error.code === "ER_SIGNAL_EXCEPTION") {
            return res.status(400).json({
                mensaje: error.sqlMessage || "Los datos no cumplen las reglas de registro"
            });
        }

        console.error("ERROR AL REGISTRAR CLIENTE:", error.message);
        return res.status(500).json({
            mensaje: "No se pudo registrar el cliente"
        });
    }
};


const obtenerPerfil = async (req, res) => {
    try {
        const [usuarios] = await conexion.promise().query(
            `SELECT usu_id_usuario AS id,
                    usu_documento AS documento,
                    usu_nombre_completo AS nombre,
                    usu_correo_electronico AS correo,
                    usu_direccion AS direccion,
                    DATE_FORMAT(usu_fecha_nacimiento, '%Y-%m-%d') AS fechaNacimiento,
                    usu_telefono AS telefono,
                    usu_estado AS estado
             FROM usuarios
             WHERE usu_id_usuario = ?
               AND usu_rol = 'Cliente'
             LIMIT 1`,
            [req.usuario.id]
        );

        if (usuarios.length === 0) {
            return res.status(404).json({ mensaje: "No se encontró el perfil del cliente" });
        }

        return res.status(200).json({ perfil: usuarios[0] });
    } catch (error) {
        console.error("ERROR AL CONSULTAR PERFIL:", error.message);
        return res.status(500).json({ mensaje: "No se pudo consultar el perfil" });
    }
};

const actualizarPerfil = async (req, res) => {
    const datos = {
        documento: String(req.body?.documento || "").trim(),
        nombre: String(req.body?.nombre || "").trim(),
        direccion: String(req.body?.direccion || "").trim(),
        fechaNacimiento: String(req.body?.fechaNacimiento || "").trim(),
        telefono: String(req.body?.telefono || "").trim()
    };

    if (
        !datos.documento || !datos.nombre || !datos.direccion ||
        !datos.fechaNacimiento || !datos.telefono
    ) {
        return res.status(400).json({ mensaje: "Completa todos los campos obligatorios del perfil" });
    }

    if (
        datos.documento.length > 20 || datos.nombre.length > 100 ||
        datos.direccion.length > 150 || datos.telefono.length > 20 ||
        !/^\d{4}-\d{2}-\d{2}$/.test(datos.fechaNacimiento)
    ) {
        return res.status(400).json({ mensaje: "Uno o más campos tienen un formato o una longitud no válida" });
    }

    const fecha = new Date(`${datos.fechaNacimiento}T00:00:00`);
    if (Number.isNaN(fecha.getTime()) || fecha.toISOString().slice(0, 10) !== datos.fechaNacimiento) {
        return res.status(400).json({ mensaje: "La fecha de nacimiento no es válida" });
    }

    const hoy = new Date();
    const fechaLimite = new Date(hoy.getFullYear() - 18, hoy.getMonth(), hoy.getDate());
    if (fecha > fechaLimite) {
        return res.status(400).json({ mensaje: "El usuario debe tener al menos 18 años" });
    }

    try {
        await conexion.promise().query(
            `UPDATE usuarios
             SET usu_documento = ?,
                 usu_nombre_completo = ?,
                 usu_direccion = ?,
                 usu_fecha_nacimiento = ?,
                 usu_telefono = ?
             WHERE usu_id_usuario = ?
               AND usu_rol = 'Cliente'`,
            [
                datos.documento,
                datos.nombre,
                datos.direccion,
                datos.fechaNacimiento,
                datos.telefono,
                req.usuario.id
            ]
        );

        return obtenerPerfil(req, res);
    } catch (error) {
        if (error.code === "ER_DUP_ENTRY") {
            return res.status(409).json({ mensaje: "Ya existe otro usuario con ese documento" });
        }
        if (error.code === "ER_SIGNAL_EXCEPTION") {
            return res.status(400).json({ mensaje: error.sqlMessage || "Los datos no cumplen las reglas de registro" });
        }

        console.error("ERROR AL ACTUALIZAR PERFIL:", error.message);
        return res.status(500).json({ mensaje: "No se pudo actualizar el perfil" });
    }
};

const iniciarSesion = async (req, res) => {
    const correo = String(req.body?.correo || "").trim().toLowerCase();
    const contrasena = req.body?.contrasena;

    if (!correo || typeof contrasena !== "string" || !contrasena) {
        return res.status(400).json({
            mensaje: "Correo y contraseña son obligatorios"
        });
    }

    if (!process.env.JWT_SECRET) {
        console.error("JWT_SECRET no está configurado");
        return res.status(500).json({
            mensaje: "El servidor no tiene configurada la autenticación"
        });
    }

    try {
        const [usuarios] = await conexion.promise().query(
            `SELECT usu_id_usuario,
                    usu_nombre_completo,
                    usu_correo_electronico,
                    usu_contrasena,
                    usu_rol,
                    usu_estado
             FROM usuarios
             WHERE usu_correo_electronico = ?
             LIMIT 1`,
            [correo]
        );

        if (usuarios.length === 0) {
            return res.status(401).json({
                mensaje: "Correo o contraseña incorrectos"
            });
        }

        const usuario = usuarios[0];

        if (usuario.usu_estado !== "Activo") {
            return res.status(403).json({
                mensaje: "La cuenta está inactiva. Comunícate con el administrador"
            });
        }

        const contrasenaValida = await argon2.verify(
            usuario.usu_contrasena,
            contrasena
        );

        if (!contrasenaValida) {
            return res.status(401).json({
                mensaje: "Correo o contraseña incorrectos"
            });
        }

        const token = jwt.sign(
            {
                id: usuario.usu_id_usuario,
                usu_rol: usuario.usu_rol
            },
            process.env.JWT_SECRET,
            { expiresIn: "2h" }
        );

        return res.status(200).json({
            mensaje: "Inicio de sesión exitoso",
            token,
            usuario: {
                id: usuario.usu_id_usuario,
                nombre: usuario.usu_nombre_completo,
                correo: usuario.usu_correo_electronico,
                rol: usuario.usu_rol,
                estado: usuario.usu_estado
            }
        });
    } catch (error) {
        console.error("ERROR AL INICIAR SESIÓN:", error.message);
        return res.status(500).json({
            mensaje: "No se pudo iniciar sesión"
        });
    }
};

module.exports = {
    registrarUsuario,
    iniciarSesion,
    obtenerPerfil,
    actualizarPerfil
};
