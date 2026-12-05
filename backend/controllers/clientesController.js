const conexion = require("../config/db");

const listarClientes = async (req, res) => {
    try {
        const [clientes] = await conexion.promise().query(
            `SELECT usu_id_usuario AS id,
                    usu_documento AS documento,
                    usu_nombre_completo AS nombre,
                    usu_correo_electronico AS correo,
                    usu_direccion AS direccion,
                    DATE_FORMAT(usu_fecha_nacimiento, '%Y-%m-%d') AS fechaNacimiento,
                    usu_telefono AS telefono,
                    usu_estado AS estado
             FROM usuarios
             WHERE usu_rol = 'Cliente'
             ORDER BY usu_nombre_completo, usu_correo_electronico`
        );

        return res.status(200).json({ clientes });
    } catch (error) {
        console.error("ERROR AL CONSULTAR CLIENTES:", error.message);
        return res.status(500).json({
            mensaje: "No se pudieron consultar los clientes"
        });
    }
};

module.exports = { listarClientes };
