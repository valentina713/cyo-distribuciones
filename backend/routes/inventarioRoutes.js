const express = require("express");
const router = express.Router();

const verificarToken = require("../middleware/authMiddleware");
const verificarRol = require("../middleware/verificarRol");
const {
    obtenerInventario,
    listarMovimientos,
    registrarEntrada,
    registrarSalida
} = require("../controllers/inventarioController");

router.use(verificarToken, verificarRol("Administrador"));

router.get("/movimientos", listarMovimientos);
router.get("/", obtenerInventario);
router.post("/entradas", registrarEntrada);
router.post("/salidas", registrarSalida);

module.exports = router;
