require("dotenv").config();

const express = require("express");
const cors = require("cors");
const conexion = require("./config/db");

const authRoutes = require("./routes/authRoutes");
const pedidosRoutes = require("./routes/pedidosRoutes");
const productosRoutes = require("./routes/productosRoutes");
const clientesRoutes = require("./routes/clientesRoutes");
const inventarioRoutes = require("./routes/inventarioRoutes");

const app = express();
const origenesPermitidos = process.env.FRONTEND_URL
    ? process.env.FRONTEND_URL.split(",").map((origen) => origen.trim())
    : true;

// Configuración general
app.use(cors({ origin: origenesPermitidos }));
app.use(express.json({ limit: "1mb" }));

// Estado del servidor
app.get("/", (req, res) => {
    return res.status(200).json({
        mensaje: "API de C.Y.O Distribuciones funcionando correctamente"
    });
});

// Rutas principales
app.use("/api/auth", authRoutes);
app.use("/api/pedidos", pedidosRoutes);
app.use("/api/productos", productosRoutes);
app.use("/api/clientes", clientesRoutes);
app.use("/api/inventario", inventarioRoutes);

// Manejo de rutas inexistentes y errores
app.use((req, res) => {
    return res.status(404).json({
        mensaje: "La ruta solicitada no existe"
    });
});

app.use((error, req, res, next) => {
    if (error instanceof SyntaxError && error.status === 400 && "body" in error) {
        return res.status(400).json({
            mensaje: "El cuerpo de la solicitud debe contener JSON válido"
        });
    }

    console.error("ERROR NO CONTROLADO:", error.message);
    return res.status(500).json({
        mensaje: "Ocurrió un error interno en el servidor"
    });
});

// Inicio del servidor
const iniciarServidor = async () => {
    if (!process.env.JWT_SECRET) {
        throw new Error("Falta configurar JWT_SECRET en el archivo .env");
    }

    await conexion.promise().query("SELECT 1");

    const puerto = Number(process.env.PORT || 3000);
    app.listen(puerto, () => {
        console.log("--------------------------------------");
        console.log(" C.Y.O DISTRIBUCIONES - BACKEND");
        console.log("--------------------------------------");
        console.log(`Servidor disponible en http://localhost:${puerto}`);
        console.log("Rutas disponibles:");
        console.log("GET    /");
        console.log("POST   /api/auth/registro");
        console.log("POST   /api/auth/login");
        console.log("POST   /api/auth/solicitar-recuperacion");
        console.log("POST   /api/auth/verificar-codigo");
        console.log("GET    /api/auth/verificar");
        console.log("GET    /api/auth/perfil");
        console.log("PUT    /api/auth/perfil");
        console.log("GET    /api/clientes");
        console.log("GET    /api/productos");
        console.log("GET    /api/productos/admin");
        console.log("POST   /api/pedidos");
        console.log("GET    /api/pedidos/mis-pedidos");
        console.log("GET    /api/pedidos");
        console.log("GET    /api/pedidos/:numero");
        console.log("PATCH  /api/pedidos/:numero/estado");
        console.log("GET    /api/inventario");
        console.log("GET    /api/inventario/movimientos");
        console.log("POST   /api/inventario/entradas");
        console.log("POST   /api/inventario/salidas");
        console.log("--------------------------------------");
    });
};

if (require.main === module) {
    iniciarServidor().catch((error) => {
        console.error("No fue posible iniciar el backend:", error.message);
        process.exitCode = 1;
    });
}

module.exports = { app, iniciarServidor };
