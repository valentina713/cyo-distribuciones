const conexion = require("../config/db");

const listarProductos = async (req, res) => {
    try {
        const [productos] = await conexion.promise().query(
            `SELECT p.pro_codigo_producto AS id,
                    p.pro_nombre AS nombre,
                    p.pro_precio AS precio,
                    p.pro_cantidad_disponible AS stock,
                    p.pro_estado AS estado,
                    p.pro_tipo AS tipo,
                    p.pro_contenido_ml AS contenidoMl,
                    m.mar_nombre_marca AS marca,
                    c.cat_nombre_categoria AS categoria,
                    pd.prd_descripcion AS descripcion,
                    pd.prd_historia AS historia,
                    pd.prd_caracteristicas AS caracteristicas
             FROM producto p
             INNER JOIN marca m
                ON m.mar_id_marca = p.mar_id_marca
             INNER JOIN categoria c
                ON c.cat_id_categoria = p.cat_id_categoria
             LEFT JOIN producto_detalle pd
                ON pd.pro_codigo_producto = p.pro_codigo_producto
             WHERE p.pro_estado = 'Disponible'
               AND p.pro_cantidad_disponible > 0
             ORDER BY c.cat_nombre_categoria, p.pro_nombre`
        );

        return res.status(200).json({
            productos: productos.map((producto) => ({
                ...producto,
                id: Number(producto.id),
                precio: Number(producto.precio),
                stock: Number(producto.stock),
                contenidoMl: Number(producto.contenidoMl)
            }))
        });
    } catch (error) {
        console.error("ERROR AL CONSULTAR PRODUCTOS:", error.message);
        return res.status(500).json({
            mensaje: "No se pudo cargar el catálogo de productos"
        });
    }
};


const listarProductosAdmin = async (req, res) => {
    try {
        const [productos] = await conexion.promise().query(
            `SELECT p.pro_codigo_producto AS id,
                    p.pro_nombre AS nombre,
                    p.pro_precio AS precio,
                    p.pro_cantidad_disponible AS stock,
                    p.pro_estado AS estado,
                    p.pro_tipo AS tipo,
                    p.pro_contenido_ml AS contenidoMl,
                    p.pro_imagen AS imagen,
                    m.mar_nombre_marca AS marca,
                    c.cat_nombre_categoria AS categoria,
                    pv.prv_nombre AS proveedor
             FROM producto p
             INNER JOIN marca m
                ON m.mar_id_marca = p.mar_id_marca
             INNER JOIN categoria c
                ON c.cat_id_categoria = p.cat_id_categoria
             LEFT JOIN proveedor pv
                ON pv.prv_id_proveedor = p.prv_id_proveedor
             ORDER BY c.cat_nombre_categoria, p.pro_nombre`
        );

        return res.status(200).json({
            productos: productos.map((producto) => ({
                ...producto,
                id: Number(producto.id),
                precio: Number(producto.precio),
                stock: Number(producto.stock),
                contenidoMl: Number(producto.contenidoMl)
            }))
        });
    } catch (error) {
        console.error("ERROR AL CONSULTAR INVENTARIO DE PRODUCTOS:", error.message);
        return res.status(500).json({ mensaje: "No se pudo cargar el inventario de productos" });
    }
};

module.exports = { listarProductos, listarProductosAdmin };
