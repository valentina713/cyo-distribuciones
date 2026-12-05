const express = require("express");
const router = express.Router();

const verificarToken = require("../middleware/authMiddleware");
const verificarRol = require("../middleware/verificarRol");
const {
    listarProductos,
    listarProductosAdmin
} = require("../controllers/productosController");

// El catálogo público conserva el filtro de productos disponibles.
router.get("/", listarProductos);

// El inventario administrativo incluye todos los productos, incluso agotados.
router.get("/admin", verificarToken, verificarRol("Administrador"), listarProductosAdmin);

module.exports = router;
