const express = require("express");
const router = express.Router();

const verificarToken = require("../middleware/authMiddleware");
const verificarRol = require("../middleware/verificarRol");
const {
    crearPedido,
    listarMisPedidos,
    listarPedidos,
    obtenerPedido,
    cambiarEstadoPedido
} = require("../controllers/pedidosController");

router.post("/", verificarToken, verificarRol("Cliente"), crearPedido);
router.get(
    "/mis-pedidos",
    verificarToken,
    verificarRol("Cliente"),
    listarMisPedidos
);
router.get("/", verificarToken, verificarRol("Administrador"), listarPedidos);
router.get(
    "/:numero",
    verificarToken,
    verificarRol("Administrador"),
    obtenerPedido
);
router.patch(
    "/:numero/estado",
    verificarToken,
    verificarRol("Administrador"),
    cambiarEstadoPedido
);

module.exports = router;
