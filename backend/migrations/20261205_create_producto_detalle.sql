CREATE TABLE IF NOT EXISTS producto_detalle (
    pro_codigo_producto INT(11) NOT NULL,
    prd_descripcion TEXT NOT NULL,
    prd_historia TEXT DEFAULT NULL,
    prd_caracteristicas TEXT DEFAULT NULL,
    prd_fecha_actualizacion TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (pro_codigo_producto),
    CONSTRAINT fk_producto_detalle_producto
        FOREIGN KEY (pro_codigo_producto)
        REFERENCES producto (pro_codigo_producto)
        ON DELETE CASCADE
        ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

INSERT IGNORE INTO producto_detalle
    (pro_codigo_producto, prd_descripcion, prd_historia, prd_caracteristicas)
VALUES
    (1, 'Cerveza Poker en presentación de 330 ml. En el catálogo de C.Y.O Distribuciones se identifica como una cerveza y se organiza dentro de la categoría Cervezas.', NULL, 'Tipo: Cerveza | Contenido: 330 ml | Categoría: Cervezas'),
    (2, 'Cerveza Aguila en presentación de 330 ml. Esta ficha reúne la información comercial y la disponibilidad registrada para su consulta en el catálogo.', NULL, 'Tipo: Cerveza | Contenido: 330 ml | Categoría: Cervezas'),
    (3, 'Club Colombia es una cerveza en presentación de 330 ml, registrada en la categoría Cervezas del catálogo de C.Y.O Distribuciones.', NULL, 'Tipo: Cerveza | Contenido: 330 ml | Categoría: Cervezas'),
    (4, 'Cerveza Costeña en presentación de 330 ml. Su ficha permite consultar la presentación, el precio y las existencias disponibles.', NULL, 'Tipo: Cerveza | Contenido: 330 ml | Categoría: Cervezas'),
    (5, 'Aguardiente Amarillo en presentación de 750 ml. Se encuentra registrado en la categoría Licores del catálogo.', NULL, 'Tipo: Licor | Contenido: 750 ml | Categoría: Licores'),
    (6, 'Aguardiente Antioqueño en presentación de 750 ml. Consulta en esta ficha los datos comerciales y la disponibilidad registrada.', NULL, 'Tipo: Licor | Contenido: 750 ml | Categoría: Licores'),
    (7, 'Aguardiente Néctar en presentación de 750 ml, incluido en la categoría Licores del catálogo de C.Y.O Distribuciones.', NULL, 'Tipo: Licor | Contenido: 750 ml | Categoría: Licores'),
    (8, 'Four Loko en presentación de 695 ml. El catálogo lo clasifica dentro de la categoría Licores.', NULL, 'Tipo: Licor | Contenido: 695 ml | Categoría: Licores'),
    (9, 'Cigarrillos Rothmans. Esta ficha permite consultar su identificación en el catálogo y los datos de disponibilidad registrados.', NULL, 'Tipo: Cigarrillo | Categoría: Cigarrillos'),
    (10, 'Cigarrillos Lucky Strike. Consulta su precio y disponibilidad actual en el catálogo de C.Y.O Distribuciones.', NULL, 'Tipo: Cigarrillo | Categoría: Cigarrillos'),
    (11, 'Jugo Cifrut en presentación de 500 ml, registrado dentro de la categoría Bebidas del catálogo.', NULL, 'Tipo: Bebida | Contenido: 500 ml | Categoría: Bebidas'),
    (12, 'Gaseosa Big Cola en presentación de 400 ml. Su ficha reúne los datos de presentación, precio y existencias registradas.', NULL, 'Tipo: Bebida | Contenido: 400 ml | Categoría: Bebidas'),
    (13, 'Gatorade en presentación de 600 ml, incluido en la categoría Bebidas del catálogo de C.Y.O Distribuciones.', NULL, 'Tipo: Bebida | Contenido: 600 ml | Categoría: Bebidas'),
    (14, 'Todo Rico es un producto tipo snack que forma parte de la categoría Snacks del catálogo.', NULL, 'Tipo: Snack | Categoría: Snacks');
