const conexion = require("../config/db");
const { registrarMovimiento } = require("../services/inventarioService");

const obtenerInventario = async (req, res) => {
    try {
        const [inventario] = await conexion.promise().query(
            `SELECT p.pro_codigo_producto AS productoId,
                    p.pro_nombre AS producto,
                    m.mar_nombre_marca AS marca,
                    c.cat_nombre_categoria AS categoria,
                    p.pro_estado AS estado,
                    COALESCE(SUM(i.inv_entrada), 0) AS entradas,
                    COALESCE(SUM(i.inv_salida), 0) AS salidas,
                    CASE
                        WHEN COUNT(i.inv_id_inventario) = 0
                            THEN p.pro_cantidad_disponible
                        ELSE SUM(i.inv_cantidad_stock)
                    END AS stockActual,
                    MAX(i.inv_fecha_actualizacion) AS fechaActualizacion
             FROM producto p
             INNER JOIN marca m
                ON m.mar_id_marca = p.mar_id_marca
             INNER JOIN categoria c
                ON c.cat_id_categoria = p.cat_id_categoria
             LEFT JOIN inventario i
                ON i.pro_codigo_producto = p.pro_codigo_producto
             GROUP BY p.pro_codigo_producto,
                      p.pro_nombre,
                      m.mar_nombre_marca,
                      c.cat_nombre_categoria,
                      p.pro_estado,
                      p.pro_cantidad_disponible
             ORDER BY c.cat_nombre_categoria, p.pro_nombre`
        );

        return res.status(200).json({
            inventario: inventario.map((item) => ({
                ...item,
                productoId: Number(item.productoId),
                entradas: Number(item.entradas),
                salidas: Number(item.salidas),
                stockActual: Number(item.stockActual)
            }))
        });
    } catch (error) {
        console.error("ERROR AL CONSULTAR INVENTARIO:", error.message);
        return res.status(500).json({
            mensaje: "No se pudo consultar el inventario"
        });
    }
};

const listarMovimientos = async (req, res) => {
    const productoId = req.query.productoId
        ? Number(req.query.productoId)
        : null;

    if (productoId !== null && (!Number.isSafeInteger(productoId) || productoId < 1)) {
        return res.status(400).json({
            mensaje: "El parámetro productoId no es válido"
        });
    }

    const limiteSolicitado = Number(req.query.limite || 100);
    const limite = Number.isSafeInteger(limiteSolicitado)
        ? Math.min(Math.max(limiteSolicitado, 1), 200)
        : 100;

    try {
        const filtro = productoId === null
            ? ""
            : "WHERE k.pro_codigo_producto = ?";
        const valores = productoId === null
            ? [limite]
            : [productoId, limite];

        const [movimientos] = await conexion.promise().query(
            `SELECT k.kdx_id_movimiento AS movimientoId,
                    k.pro_codigo_producto AS productoId,
                    p.pro_nombre AS producto,
                    k.usu_id_usuario AS usuarioId,
                    u.usu_nombre_completo AS usuario,
                    k.ped_numero_orden AS numeroPedido,
                    k.kdx_tipo AS tipo,
                    k.kdx_cantidad AS cantidad,
                    k.kdx_stock_anterior AS stockAnterior,
                    k.kdx_stock_nuevo AS stockNuevo,
                    k.kdx_documento AS documento,
                    k.kdx_observacion AS observacion,
                    k.kdx_fecha AS fecha
             FROM kardex_movimientos k
             INNER JOIN producto p
                ON p.pro_codigo_producto = k.pro_codigo_producto
             INNER JOIN usuarios u
                ON u.usu_id_usuario = k.usu_id_usuario
             ${filtro}
             ORDER BY k.kdx_id_movimiento DESC
             LIMIT ?`,
            valores
        );

        return res.status(200).json({ movimientos });
    } catch (error) {
        console.error("ERROR AL CONSULTAR KARDEX:", error.message);
        return res.status(500).json({
            mensaje: "No se pudo consultar el historial de movimientos. Verifica que la ampliación SQL del Kardex esté instalada"
        });
    }
};

const crearMovimientoManual = (tipo) => async (req, res) => {
    const productoId = Number(req.body?.productoId);
    const cantidad = Number(req.body?.cantidad);
    const documento = String(req.body?.documento || "").trim();
    const observacion = String(req.body?.observacion || "").trim();

    if (
        !Number.isSafeInteger(productoId) || productoId < 1 ||
        !Number.isSafeInteger(cantidad) || cantidad < 1 || cantidad > 100000
    ) {
        return res.status(400).json({
            mensaje: "productoId y cantidad deben ser números enteros positivos válidos"
        });
    }

    if (!documento || documento.length > 50 || observacion.length > 255) {
        return res.status(400).json({
            mensaje: "El documento soporte es obligatorio (máximo 50 caracteres) y la observación no puede superar 255 caracteres"
        });
    }

    let connection;

    try {
        connection = await conexion.promise().getConnection();
        await connection.beginTransaction();

        const movimiento = await registrarMovimiento(connection, {
            productoId,
            usuarioId: req.usuario.id,
            tipo,
            cantidad,
            documento,
            observacion: observacion || null
        });

        await connection.commit();

        return res.status(201).json({
            mensaje: tipo === "ENTRADA"
                ? "Entrada de inventario registrada correctamente"
                : "Salida de inventario registrada correctamente",
            movimiento
        });
    } catch (error) {
        if (connection) {
            try {
                await connection.rollback();
            } catch (rollbackError) {
                console.error("ERROR AL REVERTIR MOVIMIENTO:", rollbackError.message);
            }
        }

        if (error.statusCode) {
            return res.status(error.statusCode).json({
                mensaje: error.message
            });
        }

        console.error("ERROR AL REGISTRAR MOVIMIENTO:", error.message);
        return res.status(500).json({
            mensaje: "No se pudo registrar el movimiento de inventario"
        });
    } finally {
        if (connection) {
            connection.release();
        }
    }
};

module.exports = {
    obtenerInventario,
    listarMovimientos,
    registrarEntrada: crearMovimientoManual("ENTRADA"),
    registrarSalida: crearMovimientoManual("SALIDA")
};
