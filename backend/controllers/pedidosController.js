const { randomInt } = require("node:crypto");
const conexion = require("../config/db");
const { registrarMovimiento } = require("../services/inventarioService");

const TRANSICIONES_PEDIDO = {
    "Pendiente": ["Aprobado", "Cancelado"],
    "Aprobado": ["En preparación", "Cancelado"],
    "En preparación": ["Entregado", "Cancelado"],
    "Entregado": [],
    "Cancelado": []
};

const obtenerCliente = async (connection, usuarioId) => {
    const [usuarios] = await connection.query(
        `SELECT usu_id_usuario,
                usu_nombre_completo,
                usu_correo_electronico,
                usu_telefono,
                usu_direccion
         FROM usuarios
         WHERE usu_id_usuario = ?
           AND usu_rol = 'Cliente'
           AND usu_estado = 'Activo'
         LIMIT 1`,
        [usuarioId]
    );

    return usuarios[0] || null;
};

const generarNumeroOrden = async (connection) => {
    for (let intento = 0; intento < 10; intento += 1) {
        const numero = String(randomInt(1000000000, 10000000000));
        const [existentes] = await connection.query(
            `SELECT ped_numero_orden
             FROM pedido
             WHERE ped_numero_orden = ?
             LIMIT 1`,
            [numero]
        );

        if (existentes.length === 0) {
            return numero;
        }
    }

    throw new Error("No fue posible generar un número de pedido único");
};

const mapearPedidos = (filas) => {
    const pedidosPorNumero = new Map();

    for (const fila of filas) {
        let pedido = pedidosPorNumero.get(fila.numeroOrden);

        if (!pedido) {
            pedido = {
                numeroOrden: fila.numeroOrden,
                fecha: fila.fecha,
                estado: fila.estado,
                total: Number(fila.total),
                clienteId: fila.clienteId,
                cliente: fila.cliente,
                correo: fila.correo,
                telefono: fila.telefono,
                direccion: fila.direccion,
                productos: []
            };
            pedidosPorNumero.set(fila.numeroOrden, pedido);
        }

        if (fila.productoId !== null) {
            pedido.productos.push({
                productoId: Number(fila.productoId),
                producto: fila.producto,
                cantidad: Number(fila.cantidad),
                precio: Number(fila.precio),
                subtotal: Number(fila.subtotal)
            });
        }
    }

    return [...pedidosPorNumero.values()];
};

const consultarPedidos = async (filtroSql = "", valores = []) => {
    const [filas] = await conexion.promise().query(
        `SELECT pe.ped_numero_orden AS numeroOrden,
                pe.ped_fecha AS fecha,
                pe.ped_estado AS estado,
                pe.ped_total AS total,
                u.usu_id_usuario AS clienteId,
                u.usu_nombre_completo AS cliente,
                u.usu_correo_electronico AS correo,
                u.usu_telefono AS telefono,
                u.usu_direccion AS direccion,
                dp.pro_codigo_producto AS productoId,
                pr.pro_nombre AS producto,
                dp.det_cantidad AS cantidad,
                dp.det_precio_unitario AS precio,
                dp.det_subtotal AS subtotal
         FROM pedido pe
         LEFT JOIN usuarios u
            ON u.usu_id_usuario = pe.usu_id_usuario
         LEFT JOIN detalle_pedido dp
            ON dp.ped_numero_orden = pe.ped_numero_orden
         LEFT JOIN producto pr
            ON pr.pro_codigo_producto = dp.pro_codigo_producto
         ${filtroSql}
         ORDER BY pe.ped_fecha DESC,
                  pe.ped_numero_orden DESC,
                  pr.pro_nombre`,
        valores
    );

    return mapearPedidos(filas);
};

const crearPedido = async (req, res) => {
    const productos = req.body?.productos;

    if (!Array.isArray(productos) || productos.length === 0 || productos.length > 50) {
        return res.status(400).json({
            mensaje: "Incluye entre 1 y 50 productos en el pedido"
        });
    }

    const cantidades = new Map();

    for (const item of productos) {
        const codigo = Number(item?.id ?? item?.productoId);
        const cantidad = Number(item?.cantidad);

        if (
            !Number.isSafeInteger(codigo) || codigo < 1 ||
            !Number.isSafeInteger(cantidad) || cantidad < 1 || cantidad > 10000
        ) {
            return res.status(400).json({
                mensaje: "Cada producto debe incluir un id válido y una cantidad entera positiva"
            });
        }

        cantidades.set(codigo, (cantidades.get(codigo) || 0) + cantidad);
    }

    if ([...cantidades.values()].some((cantidad) => cantidad > 10000)) {
        return res.status(400).json({
            mensaje: "La cantidad solicitada supera el límite permitido"
        });
    }

    let connection;

    try {
        connection = await conexion.promise().getConnection();
        await connection.beginTransaction();

        const cliente = await obtenerCliente(connection, req.usuario.id);
        if (!cliente) {
            await connection.rollback();
            return res.status(403).json({
                mensaje: "La cuenta de cliente no está activa o no tiene el rol Cliente"
            });
        }

        const codigos = [...cantidades.keys()].sort((a, b) => a - b);
        const placeholders = codigos.map(() => "?").join(", ");
        const [productosDb] = await connection.query(
            `SELECT pro_codigo_producto,
                    pro_nombre,
                    pro_precio,
                    pro_cantidad_disponible,
                    pro_estado
             FROM producto
             WHERE pro_codigo_producto IN (${placeholders})
             ORDER BY pro_codigo_producto
             FOR UPDATE`,
            codigos
        );

        if (productosDb.length !== codigos.length) {
            await connection.rollback();
            return res.status(409).json({
                mensaje: "Uno o más productos no existen"
            });
        }

        let totalCentavos = 0;
        const detalles = [];

        for (const producto of productosDb) {
            const cantidad = cantidades.get(producto.pro_codigo_producto);
            const stockDisponible = Number(producto.pro_cantidad_disponible);

            if (producto.pro_estado !== "Disponible" || stockDisponible < cantidad) {
                await connection.rollback();
                return res.status(409).json({
                    mensaje: `Stock insuficiente o producto no disponible: ${producto.pro_nombre}. Disponible: ${stockDisponible}`
                });
            }

            const precioCentavos = Math.round(Number(producto.pro_precio) * 100);
            const subtotalCentavos = precioCentavos * cantidad;

            if (!Number.isSafeInteger(subtotalCentavos)) {
                await connection.rollback();
                return res.status(400).json({
                    mensaje: "El valor de un producto supera el límite permitido"
                });
            }

            totalCentavos += subtotalCentavos;
            detalles.push({
                codigo: producto.pro_codigo_producto,
                cantidad,
                precio: precioCentavos / 100,
                subtotal: subtotalCentavos / 100
            });
        }

        if (!Number.isSafeInteger(totalCentavos)) {
            await connection.rollback();
            return res.status(400).json({
                mensaje: "El valor total del pedido supera el límite permitido"
            });
        }

        const numeroOrden = await generarNumeroOrden(connection);
        const total = totalCentavos / 100;

        await connection.query(
            `INSERT INTO pedido (
                ped_numero_orden,
                ped_fecha,
                usu_id_usuario,
                ped_estado,
                ped_total
            ) VALUES (?, CURDATE(), ?, 'Pendiente', ?)`,
            [numeroOrden, cliente.usu_id_usuario, total]
        );

        for (const detalle of detalles) {
            await connection.query(
                `INSERT INTO detalle_pedido (
                    ped_numero_orden,
                    pro_codigo_producto,
                    det_cantidad,
                    det_precio_unitario,
                    det_subtotal
                ) VALUES (?, ?, ?, ?, ?)`,
                [
                    numeroOrden,
                    detalle.codigo,
                    detalle.cantidad,
                    detalle.precio,
                    detalle.subtotal
                ]
            );
        }

        await connection.commit();

        return res.status(201).json({
            mensaje: "Pedido registrado correctamente. Está pendiente de aprobación",
            pedido: {
                numeroOrden,
                total,
                estado: "Pendiente",
                productos: detalles
            }
        });
    } catch (error) {
        if (connection) {
            try {
                await connection.rollback();
            } catch (rollbackError) {
                console.error("ERROR AL REVERTIR PEDIDO:", rollbackError.message);
            }
        }

        if (error.code === "ER_SIGNAL_EXCEPTION") {
            return res.status(409).json({
                mensaje: error.sqlMessage || "No hay stock suficiente para registrar el pedido"
            });
        }

        if (error.code === "ER_DUP_ENTRY") {
            return res.status(409).json({
                mensaje: "No se pudo asignar un número único al pedido. Intenta de nuevo"
            });
        }

        console.error("ERROR AL CREAR PEDIDO:", error.message);
        return res.status(500).json({
            mensaje: "No se pudo registrar el pedido"
        });
    } finally {
        if (connection) {
            connection.release();
        }
    }
};

const listarMisPedidos = async (req, res) => {
    try {
        const pedidos = await consultarPedidos(
            "WHERE pe.usu_id_usuario = ?",
            [req.usuario.id]
        );

        return res.status(200).json({ pedidos });
    } catch (error) {
        console.error("ERROR AL CONSULTAR PEDIDOS DEL CLIENTE:", error.message);
        return res.status(500).json({
            mensaje: "No se pudieron consultar tus pedidos"
        });
    }
};

const listarPedidos = async (req, res) => {
    try {
        const pedidos = await consultarPedidos();
        return res.status(200).json({ pedidos });
    } catch (error) {
        console.error("ERROR AL CONSULTAR PEDIDOS:", error.message);
        return res.status(500).json({
            mensaje: "No se pudieron consultar los pedidos"
        });
    }
};

const obtenerPedido = async (req, res) => {
    const numero = req.params.numero;

    if (!/^\d{10}$/.test(numero)) {
        return res.status(400).json({
            mensaje: "El número de pedido debe tener 10 dígitos"
        });
    }

    try {
        const pedidos = await consultarPedidos(
            "WHERE pe.ped_numero_orden = ?",
            [numero]
        );

        if (pedidos.length === 0) {
            return res.status(404).json({
                mensaje: "Pedido no encontrado"
            });
        }

        return res.status(200).json({ pedido: pedidos[0] });
    } catch (error) {
        console.error("ERROR AL CONSULTAR DETALLE DEL PEDIDO:", error.message);
        return res.status(500).json({
            mensaje: "No se pudo consultar el pedido"
        });
    }
};

const cambiarEstadoPedido = async (req, res) => {
    const numero = req.params.numero;
    const estadoNuevo = String(req.body?.estado || "").trim();

    if (!/^\d{10}$/.test(numero) || !Object.hasOwn(TRANSICIONES_PEDIDO, estadoNuevo)) {
        return res.status(400).json({
            mensaje: "El número o el estado del pedido no son válidos"
        });
    }

    let connection;

    try {
        connection = await conexion.promise().getConnection();
        await connection.beginTransaction();

        const [pedidos] = await connection.query(
            `SELECT ped_numero_orden, ped_estado
             FROM pedido
             WHERE ped_numero_orden = ?
             FOR UPDATE`,
            [numero]
        );

        if (pedidos.length === 0) {
            await connection.rollback();
            return res.status(404).json({
                mensaje: "Pedido no encontrado"
            });
        }

        const estadoActual = pedidos[0].ped_estado;
        const transicionesPermitidas = TRANSICIONES_PEDIDO[estadoActual] || [];

        if (!transicionesPermitidas.includes(estadoNuevo)) {
            await connection.rollback();
            return res.status(409).json({
                mensaje: `No se puede cambiar un pedido de ${estadoActual} a ${estadoNuevo}`
            });
        }

        const [detalles] = await connection.query(
            `SELECT dp.pro_codigo_producto AS productoId,
                    dp.det_cantidad AS cantidad,
                    p.pro_nombre AS producto
             FROM detalle_pedido dp
             INNER JOIN producto p
                ON p.pro_codigo_producto = dp.pro_codigo_producto
             WHERE dp.ped_numero_orden = ?
             ORDER BY dp.pro_codigo_producto`,
            [numero]
        );

        if (detalles.length === 0) {
            await connection.rollback();
            return res.status(409).json({
                mensaje: "No se puede actualizar un pedido sin productos"
            });
        }

        if (estadoNuevo === "Aprobado") {
            for (const detalle of detalles) {
                await registrarMovimiento(connection, {
                    productoId: Number(detalle.productoId),
                    usuarioId: req.usuario.id,
                    tipo: "RESERVA_PEDIDO",
                    cantidad: Number(detalle.cantidad),
                    documento: `PEDIDO-${numero}`,
                    observacion: "Reserva de existencias al aprobar el pedido",
                    numeroPedido: numero
                });
            }
        }

        if (
            estadoNuevo === "Cancelado" &&
            ["Aprobado", "En preparación"].includes(estadoActual)
        ) {
            for (const detalle of detalles) {
                await registrarMovimiento(connection, {
                    productoId: Number(detalle.productoId),
                    usuarioId: req.usuario.id,
                    tipo: "LIBERACION_RESERVA",
                    cantidad: Number(detalle.cantidad),
                    documento: `PEDIDO-${numero}`,
                    observacion: "Liberación de existencias por cancelación del pedido",
                    numeroPedido: numero
                });
            }
        }

        await connection.query(
            `UPDATE pedido
             SET ped_estado = ?
             WHERE ped_numero_orden = ?`,
            [estadoNuevo, numero]
        );

        await connection.commit();

        return res.status(200).json({
            mensaje: "Estado del pedido actualizado correctamente",
            pedido: {
                numeroOrden: numero,
                estadoAnterior: estadoActual,
                estado: estadoNuevo
            }
        });
    } catch (error) {
        if (connection) {
            try {
                await connection.rollback();
            } catch (rollbackError) {
                console.error("ERROR AL REVERTIR CAMBIO DE PEDIDO:", rollbackError.message);
            }
        }

        if (error.statusCode) {
            return res.status(error.statusCode).json({
                mensaje: error.message
            });
        }

        console.error("ERROR AL CAMBIAR ESTADO DEL PEDIDO:", error.message);
        return res.status(500).json({
            mensaje: "No se pudo actualizar el estado del pedido"
        });
    } finally {
        if (connection) {
            connection.release();
        }
    }
};

module.exports = {
    crearPedido,
    listarMisPedidos,
    listarPedidos,
    obtenerPedido,
    cambiarEstadoPedido
};
