const verificarRol = (...rolesPermitidos) => {
    return (req, res, next) => {
        if (!req.usuario) {
            return res.status(401).json({
                mensaje: "Debes iniciar sesión para continuar"
            });
        }

        const rolUsuario = req.usuario.usu_rol;

        if (!rolesPermitidos.includes(rolUsuario)) {
            return res.status(403).json({
                mensaje: "No tienes permisos para realizar esta operación"
            });
        }

        return next();
    };
};

module.exports = verificarRol;
