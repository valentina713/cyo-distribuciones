require("dotenv").config();

const conexion = require("./config/db");
const argon2 = require("argon2");

const cambiarClaveAdmin = async () => {
    const correo = String(process.env.ADMIN_EMAIL || "admin@cyo.com").trim().toLowerCase();
    const nuevaContrasena = process.env.ADMIN_NEW_PASSWORD;

    if (!nuevaContrasena || nuevaContrasena.length < 8) {
        throw new Error("Define ADMIN_NEW_PASSWORD con una contraseña de al menos 8 caracteres en .env");
    }

    const hash = await argon2.hash(nuevaContrasena);
    const [resultado] = await conexion.promise().query(
        `UPDATE usuarios
         SET usu_contrasena = ?
         WHERE usu_correo_electronico = ?
           AND usu_rol = 'Administrador'`,
        [hash, correo]
    );

    if (resultado.affectedRows !== 1) {
        throw new Error("No se encontró un administrador con el correo indicado");
    }

    console.log("La contraseña del administrador se actualizó correctamente");
};

cambiarClaveAdmin()
    .catch((error) => {
        console.error("No fue posible actualizar la contraseña:", error.message);
        process.exitCode = 1;
    })
    .finally(() => conexion.end());
