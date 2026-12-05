const obtenerInventarioBloqueado = async (connection, productoId) => {
    const [productos] = await connection.query(
        `SELECT pro_codigo_producto,
                pro_nombre,
                pro_cantidad_disponible
         FROM producto
         WHERE pro_codigo_producto = ?
         FOR UPDATE`,
        [productoId]
    );

    if (productos.length === 0) {
        return null;
    }

    const producto = productos[0];
    let [filasInventario] = await connection.query(
        `SELECT inv_id_inventario,
                inv_entrada,
                inv_salida,
                inv_cantidad_stock
         FROM inventario
         WHERE pro_codigo_producto = ?
         ORDER BY inv_id_inventario DESC
         FOR UPDATE`,
        [productoId]
    );

    if (filasInventario.length === 0) {
        const stockInicial = Number(producto.pro_cantidad_disponible || 0);
        const [resultado] = await connection.query(
            `INSERT INTO inventario (
                pro_codigo_producto,
                inv_entrada,
                inv_salida,
                inv_cantidad_stock,
                inv_fecha_actualizacion
            ) VALUES (?, 0, 0, ?, CURDATE())`,
            [productoId, stockInicial]
        );

        const [nuevaFila] = await connection.query(
            `SELECT inv_id_inventario,
                    inv_entrada,
                    inv_salida,
                    inv_cantidad_stock
             FROM inventario
             WHERE inv_id_inventario = ?
             FOR UPDATE`,
            [resultado.insertId]
        );
        filasInventario = nuevaFila;
    }

    const stock = filasInventario.reduce(
        (total, fila) => total + Number(fila.inv_cantidad_stock || 0),
        0
    );

    return {
        producto,
        filasInventario,
        inventarioId: filasInventario[0].inv_id_inventario,
        stock
    };
};

const registrarMovimiento = async (connection, movimiento) => {
    const {
        productoId,
        usuarioId,
        tipo,
        cantidad,
        documento,
        observacion = null,
        numeroPedido = null
    } = movimiento;

    const inventario = await obtenerInventarioBloqueado(connection, productoId);

    if (!inventario) {
        const error = new Error("El producto indicado no existe");
        error.statusCode = 404;
        throw error;
    }

    const esEntrada = tipo === "ENTRADA" || tipo === "LIBERACION_RESERVA";
    const stockAnterior = inventario.stock;

    if (!esEntrada && stockAnterior < cantidad) {
        const error = new Error(
            `Stock insuficiente para ${inventario.producto.pro_nombre}. Disponible: ${stockAnterior}`
        );
        error.statusCode = 409;
        throw error;
    }

    const variacion = esEntrada ? cantidad : -cantidad;
    const stockNuevo = stockAnterior + variacion;

    if (esEntrada) {
        await connection.query(
            `UPDATE inventario
             SET inv_entrada = inv_entrada + ?,
                 inv_cantidad_stock = inv_cantidad_stock + ?,
                 inv_fecha_actualizacion = CURDATE()
             WHERE inv_id_inventario = ?`,
            [cantidad, cantidad, inventario.inventarioId]
        );
    } else {
        await connection.query(
            `UPDATE inventario
             SET inv_salida = inv_salida + ?,
                 inv_cantidad_stock = inv_cantidad_stock - ?,
                 inv_fecha_actualizacion = CURDATE()
             WHERE inv_id_inventario = ?`,
            [cantidad, cantidad, inventario.inventarioId]
        );
    }

    await connection.query(
        `INSERT INTO kardex_movimientos (
            pro_codigo_producto,
            usu_id_usuario,
            ped_numero_orden,
            kdx_tipo,
            kdx_cantidad,
            kdx_stock_anterior,
            kdx_stock_nuevo,
            kdx_documento,
            kdx_observacion
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
            productoId,
            usuarioId,
            numeroPedido,
            tipo,
            cantidad,
            stockAnterior,
            stockNuevo,
            documento,
            observacion
        ]
    );

    return {
        productoId,
        producto: inventario.producto.pro_nombre,
        tipo,
        cantidad,
        stockAnterior,
        stockNuevo
    };
};

module.exports = {
    obtenerInventarioBloqueado,
    registrarMovimiento
};
