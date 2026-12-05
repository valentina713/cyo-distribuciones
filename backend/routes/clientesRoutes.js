const express = require("express");
const router = express.Router();

const verificarToken = require("../middleware/authMiddleware");
const verificarRol = require("../middleware/verificarRol");
const { listarClientes } = require("../controllers/clientesController");

router.get("/", verificarToken, verificarRol("Administrador"), listarClientes);

module.exports = router;
