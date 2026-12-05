const jwt = require("jsonwebtoken");

const verificarToken = (req, res, next) => {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
        return res.status(401).json({
            mensaje: "Debes enviar un token con el formato Bearer <token>"
        });
    }

    const token = authHeader.slice(7).trim();

    if (!token || !process.env.JWT_SECRET) {
        return res.status(401).json({
            mensaje: "No fue posible validar la autenticación"
        });
    }

    try {
        const usuario = jwt.verify(token, process.env.JWT_SECRET);

        if (!Number.isSafeInteger(Number(usuario.id)) || Number(usuario.id) < 1) {
            return res.status(401).json({
                mensaje: "El token no contiene un usuario válido"
            });
        }

        req.usuario = {
            ...usuario,
            id: Number(usuario.id),
            usu_rol: usuario.usu_rol || usuario.rol
        };

        return next();
    } catch (error) {
        return res.status(401).json({
            mensaje: "El token es inválido o ha expirado"
        });
    }
};

module.exports = verificarToken;
