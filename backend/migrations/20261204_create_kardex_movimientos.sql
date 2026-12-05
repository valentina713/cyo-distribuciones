-- C.Y.O Distribuciones: soporte de Kardex y aprobación de pedidos
-- Ejecutar una sola vez después de importar la base de datos CYO.

-- El detalle del pedido no debe descontar stock al crear un pedido pendiente.
DROP TRIGGER IF EXISTS trg_ai_detalle_pedido;

-- Historial de movimientos con documento, usuario, producto y existencias.
CREATE TABLE IF NOT EXISTS kardex_movimientos (
    kdx_id_movimiento BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    pro_codigo_producto INT(11) NOT NULL,
    usu_id_usuario INT(11) NOT NULL,
    ped_numero_orden VARCHAR(10) DEFAULT NULL,
    kdx_tipo ENUM(
        'ENTRADA',
        'SALIDA',
        'RESERVA_PEDIDO',
        'LIBERACION_RESERVA'
    ) NOT NULL,
    kdx_cantidad INT(11) NOT NULL,
    kdx_stock_anterior INT(11) NOT NULL,
    kdx_stock_nuevo INT(11) NOT NULL,
    kdx_documento VARCHAR(50) NOT NULL,
    kdx_observacion VARCHAR(255) DEFAULT NULL,
    kdx_fecha DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (kdx_id_movimiento),
    KEY idx_kardex_producto_fecha (pro_codigo_producto, kdx_fecha),
    KEY idx_kardex_usuario (usu_id_usuario),
    KEY idx_kardex_pedido (ped_numero_orden),
    CONSTRAINT fk_kardex_producto
        FOREIGN KEY (pro_codigo_producto)
        REFERENCES producto (pro_codigo_producto)
        ON UPDATE CASCADE,
    CONSTRAINT fk_kardex_usuario
        FOREIGN KEY (usu_id_usuario)
        REFERENCES usuarios (usu_id_usuario)
        ON UPDATE CASCADE,
    CONSTRAINT fk_kardex_pedido
        FOREIGN KEY (ped_numero_orden)
        REFERENCES pedido (ped_numero_orden)
        ON UPDATE CASCADE,
    CONSTRAINT chk_kardex_cantidad
        CHECK (kdx_cantidad > 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
