const express = require("express");
const router = express.Router();

const {
    registrarUsuario,
    iniciarSesion,
    obtenerPerfil,
    actualizarPerfil
} = require("../controllers/authController");
const {
    solicitarRecuperacion,
    verificarCodigoYRestablecer
} = require("../controllers/passwordResetController");
const verificarToken = require("../middleware/authMiddleware");
const verificarRol = require("../middleware/verificarRol");

// Registro, inicio de sesión y recuperación de contraseña
router.post("/registro", registrarUsuario);
router.post("/login", iniciarSesion);
router.post("/solicitar-recuperacion", solicitarRecuperacion);
router.post("/verificar-codigo", verificarCodigoYRestablecer);

// Perfil del cliente: siempre se consulta por el ID incluido en el token
router.get("/perfil", verificarToken, verificarRol("Cliente"), obtenerPerfil);
router.put("/perfil", verificarToken, verificarRol("Cliente"), actualizarPerfil);

// Verificación de sesión
router.get("/verificar", verificarToken, (req, res) => {
    return res.status(200).json({
        mensaje: "Token válido. Acceso autorizado",
        usuario: req.usuario
    });
});

// Acceso por rol
router.get("/admin", verificarToken, verificarRol("Administrador"), (req, res) => {
    return res.status(200).json({
        mensaje: "Bienvenido al área administrativa",
        usuario: req.usuario
    });
});

router.get("/cliente", verificarToken, verificarRol("Cliente"), (req, res) => {
    return res.status(200).json({
        mensaje: "Bienvenido al área de clientes",
        usuario: req.usuario
    });
});

module.exports = router;
