-- phpMyAdmin SQL Dump
-- version 5.2.1
-- https://www.phpmyadmin.net/
--
-- Servidor: localhost
-- Tiempo de generación: 05-12-2026 a las 04:54:08
-- Versión del servidor: 10.4.28-MariaDB
-- Versión de PHP: 8.0.28

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Base de datos: `CYO`
--

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `categoria`
--

CREATE TABLE `categoria` (
  `cat_id_categoria` int(11) NOT NULL,
  `cat_nombre_categoria` varchar(50) NOT NULL,
  `cat_descripcion` varchar(100) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Volcado de datos para la tabla `categoria`
--

INSERT INTO `categoria` (`cat_id_categoria`, `cat_nombre_categoria`, `cat_descripcion`) VALUES
(1, 'Cervezas', 'Bebidas alcohólicas fermentadas'),
(2, 'Licores', 'Bebidas destiladas'),
(3, 'Cigarrillos', 'Productos de tabaco'),
(4, 'Bebidas', 'Bebidas no alcohólicas'),
(5, 'PET', 'Botellas plásticas'),
(6, 'Snacks', 'Aperitivos y pasabocas'),
(7, 'Envases', 'Envases y empaques'),
(8, 'Otros', 'Productos varios');

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `detalle_pedido`
--

CREATE TABLE `detalle_pedido` (
  `ped_numero_orden` varchar(10) NOT NULL,
  `pro_codigo_producto` int(11) NOT NULL,
  `det_cantidad` int(11) NOT NULL,
  `det_precio_unitario` decimal(10,2) DEFAULT 0.00,
  `det_subtotal` decimal(10,2) DEFAULT 0.00
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Volcado de datos para la tabla `detalle_pedido`
--

INSERT INTO `detalle_pedido` (`ped_numero_orden`, `pro_codigo_producto`, `det_cantidad`, `det_precio_unitario`, `det_subtotal`) VALUES
('1815518679', 11, 1, 5500.00, 5500.00),
('1815518679', 13, 1, 3500.00, 3500.00);

--
-- Disparadores `detalle_pedido`
--
DELIMITER $$
CREATE TRIGGER `tr_validar_stock` BEFORE INSERT ON `detalle_pedido` FOR EACH ROW BEGIN
    DECLARE stock_actual INT;
    SELECT inv_cantidad_stock INTO stock_actual
    FROM inventario
    WHERE pro_codigo_producto = NEW.pro_codigo_producto
    ORDER BY inv_id_inventario DESC
    LIMIT 1;

    IF stock_actual IS NULL OR stock_actual < NEW.det_cantidad THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Error: No hay suficiente inventario inicial o stock para realizar la venta.';
    END IF;
END
$$
DELIMITER ;
DELIMITER $$
CREATE TRIGGER `trg_bi_detalle_pedido_subtotal` BEFORE INSERT ON `detalle_pedido` FOR EACH ROW BEGIN
    SET NEW.det_subtotal = NEW.det_cantidad * NEW.det_precio_unitario;
END
$$
DELIMITER ;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `inventario`
--

CREATE TABLE `inventario` (
  `inv_id_inventario` int(11) NOT NULL,
  `pro_codigo_producto` int(11) NOT NULL,
  `inv_entrada` int(11) DEFAULT 0,
  `inv_salida` int(11) DEFAULT 0,
  `inv_cantidad_stock` int(11) DEFAULT 0,
  `inv_fecha_actualizacion` date DEFAULT curdate()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Volcado de datos para la tabla `inventario`
--

INSERT INTO `inventario` (`inv_id_inventario`, `pro_codigo_producto`, `inv_entrada`, `inv_salida`, `inv_cantidad_stock`, `inv_fecha_actualizacion`) VALUES
(1, 1, 298, 0, 298, '2026-12-04'),
(2, 2, 296, 0, 296, '2026-12-04'),
(3, 3, 50, 0, 50, '2026-12-04'),
(4, 4, 60, 0, 60, '2026-12-04'),
(5, 5, 20, 0, 20, '2026-12-04'),
(6, 6, 15, 0, 15, '2026-12-04'),
(7, 7, 25, 0, 25, '2026-12-04'),
(8, 8, 40, 0, 40, '2026-12-04'),
(9, 9, 200, 0, 200, '2026-12-04'),
(10, 10, 150, 0, 150, '2026-12-04'),
(11, 11, 60, 0, 60, '2026-12-04'),
(12, 12, 80, 0, 80, '2026-12-04'),
(13, 13, 100, 0, 100, '2026-12-04'),
(14, 14, 80, 0, 80, '2026-12-04');

--
-- Disparadores `inventario`
--
DELIMITER $$
CREATE TRIGGER `trg_entrada_producto` AFTER INSERT ON `inventario` FOR EACH ROW BEGIN
    UPDATE producto
    SET pro_cantidad_disponible = pro_cantidad_disponible + NEW.inv_entrada
    WHERE pro_codigo_producto = NEW.pro_codigo_producto;
END
$$
DELIMITER ;
DELIMITER $$
CREATE TRIGGER `trg_salida_producto` AFTER INSERT ON `inventario` FOR EACH ROW BEGIN
    UPDATE producto
    SET pro_cantidad_disponible = pro_cantidad_disponible - NEW.inv_salida
    WHERE pro_codigo_producto = NEW.pro_codigo_producto;
END
$$
DELIMITER ;
DELIMITER $$
CREATE TRIGGER `trg_sumar_inventario` AFTER UPDATE ON `inventario` FOR EACH ROW UPDATE producto
SET pro_cantidad_disponible =
    pro_cantidad_disponible
    + (NEW.inv_entrada - OLD.inv_entrada)
    - (NEW.inv_salida - OLD.inv_salida)
WHERE pro_codigo_producto = NEW.pro_codigo_producto
$$
DELIMITER ;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `kardex_movimientos`
--

CREATE TABLE `kardex_movimientos` (
  `kdx_id_movimiento` bigint(20) UNSIGNED NOT NULL,
  `pro_codigo_producto` int(11) NOT NULL,
  `usu_id_usuario` int(11) NOT NULL,
  `ped_numero_orden` varchar(10) DEFAULT NULL,
  `kdx_tipo` enum('ENTRADA','SALIDA','RESERVA_PEDIDO','LIBERACION_RESERVA') NOT NULL,
  `kdx_cantidad` int(11) NOT NULL,
  `kdx_stock_anterior` int(11) NOT NULL,
  `kdx_stock_nuevo` int(11) NOT NULL,
  `kdx_documento` varchar(50) NOT NULL,
  `kdx_observacion` varchar(255) DEFAULT NULL,
  `kdx_fecha` datetime NOT NULL DEFAULT current_timestamp()
) ;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `marca`
--

CREATE TABLE `marca` (
  `mar_id_marca` int(11) NOT NULL,
  `mar_nombre_marca` varchar(50) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Volcado de datos para la tabla `marca`
--

INSERT INTO `marca` (`mar_id_marca`, `mar_nombre_marca`) VALUES
(1, 'Bavaria'),
(5, 'Bebidas'),
(2, 'Central cervecera'),
(4, 'Cigarrillos'),
(8, 'Envases'),
(3, 'Licores'),
(9, 'Otros'),
(6, 'PET'),
(7, 'Snacks');

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `password_reset_tokens`
--

CREATE TABLE `password_reset_tokens` (
  `token_id` bigint(20) UNSIGNED NOT NULL,
  `usu_id_usuario` int(11) NOT NULL,
  `token_hash` char(64) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  `expires_at` datetime NOT NULL,
  `used_at` datetime DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT current_timestamp(),
  `attempts` tinyint(3) UNSIGNED NOT NULL DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Volcado de datos para la tabla `password_reset_tokens`
--

INSERT INTO `password_reset_tokens` (`token_id`, `usu_id_usuario`, `token_hash`, `expires_at`, `used_at`, `created_at`, `attempts`) VALUES
(1, 4, 'b282cf0d4b1ee7ca08412022eb293550589d47d71da93944ebedf65845309ca7', '2026-12-05 04:01:11', '2026-12-05 03:51:12', '2026-12-04 22:51:11', 0);

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `pedido`
--

CREATE TABLE `pedido` (
  `ped_numero_orden` varchar(10) NOT NULL,
  `ped_fecha` date DEFAULT curdate(),
  `usu_id_usuario` int(11) DEFAULT NULL,
  `ped_estado` varchar(20) NOT NULL,
  `ped_total` decimal(10,2) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Volcado de datos para la tabla `pedido`
--

INSERT INTO `pedido` (`ped_numero_orden`, `ped_fecha`, `usu_id_usuario`, `ped_estado`, `ped_total`) VALUES
('1815518679', '2026-12-04', 2, 'Cancelado', 9000.00);

--
-- Disparadores `pedido`
--
DELIMITER $$
CREATE TRIGGER `trg_bi_pedido_estado` BEFORE INSERT ON `pedido` FOR EACH ROW BEGIN
    SET NEW.ped_estado = 'Pendiente';
END
$$
DELIMITER ;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `producto`
--

CREATE TABLE `producto` (
  `pro_codigo_producto` int(11) NOT NULL,
  `pro_nombre` varchar(50) NOT NULL,
  `mar_id_marca` int(11) NOT NULL,
  `pro_tipo` varchar(50) NOT NULL,
  `pro_contenido_ml` int(11) NOT NULL,
  `pro_precio` decimal(10,0) NOT NULL,
  `pro_cantidad_disponible` int(11) NOT NULL,
  `cat_id_categoria` int(11) NOT NULL,
  `prv_id_proveedor` varchar(10) NOT NULL,
  `pro_estado` varchar(20) DEFAULT 'Activo',
  `pro_imagen` varchar(255) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Volcado de datos para la tabla `producto`
--

INSERT INTO `producto` (`pro_codigo_producto`, `pro_nombre`, `mar_id_marca`, `pro_tipo`, `pro_contenido_ml`, `pro_precio`, `pro_cantidad_disponible`, `cat_id_categoria`, `prv_id_proveedor`, `pro_estado`, `pro_imagen`) VALUES
(1, 'Poker', 1, 'Cerveza', 330, 67500, 298, 1, 'PRV001', 'Disponible', NULL),
(2, 'Aguila', 1, 'Cerveza', 330, 67800, 296, 1, 'PRV001', 'Disponible', NULL),
(3, 'Club Colombia', 1, 'Cerveza', 330, 4000, 50, 1, 'PRV001', 'Disponible', NULL),
(4, 'Cerveza Costeña', 1, 'Cerveza', 330, 3000, 60, 1, 'PRV001', 'Disponible', NULL),
(5, 'Aguardiente Amarillo', 1, 'Licor', 750, 56000, 20, 2, 'PRV001', 'Disponible', NULL),
(6, 'Aguardiente Antioqueño', 1, 'Licor', 750, 52000, 15, 2, 'PRV001', 'Disponible', NULL),
(7, 'Aguardiente Néctar', 1, 'Licor', 750, 48000, 25, 2, 'PRV001', 'Disponible', NULL),
(8, 'Four Loko', 1, 'Licor', 695, 15000, 40, 2, 'PRV001', 'Disponible', NULL),
(9, 'Cigarrillos Rothmans', 1, 'Cigarrillo', 0, 8000, 200, 3, 'PRV001', 'Disponible', NULL),
(10, 'Cigarrillos Lucky Strike', 1, 'Cigarrillo', 0, 9500, 150, 3, 'PRV001', 'Disponible', NULL),
(11, 'Jugo Cifrut', 1, 'Bebida', 500, 5500, 60, 4, 'PRV001', 'Disponible', NULL),
(12, 'Gaseosa Big Cola', 1, 'Bebida', 400, 4500, 80, 4, 'PRV001', 'Disponible', NULL),
(13, 'Gatorade', 1, 'Bebida', 600, 3500, 100, 4, 'PRV001', 'Disponible', NULL),
(14, 'Todo Rico', 1, 'Snack', 0, 4500, 80, 5, 'PRV001', 'Disponible', NULL);

--
-- Disparadores `producto`
--
DELIMITER $$
CREATE TRIGGER `trg_bi_producto_estado` BEFORE INSERT ON `producto` FOR EACH ROW BEGIN
    IF NEW.pro_cantidad_disponible = 0 THEN
        SET NEW.pro_estado = 'Agotado';
    ELSE
        SET NEW.pro_estado = 'Disponible';
    END IF;
END
$$
DELIMITER ;
DELIMITER $$
CREATE TRIGGER `trg_bu_producto_estado` BEFORE UPDATE ON `producto` FOR EACH ROW BEGIN
    IF NEW.pro_cantidad_disponible <= 0 THEN
        SET NEW.pro_cantidad_disponible = 0;
        SET NEW.pro_estado = 'Agotado';
    ELSE
        SET NEW.pro_estado = 'Disponible';
    END IF;
END
$$
DELIMITER ;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `producto_detalle`
--

CREATE TABLE `producto_detalle` (
  `pro_codigo_producto` int(11) NOT NULL,
  `prd_descripcion` text NOT NULL,
  `prd_historia` text DEFAULT NULL,
  `prd_caracteristicas` text DEFAULT NULL,
  `prd_fecha_actualizacion` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Volcado de datos para la tabla `producto_detalle`
--

INSERT INTO `producto_detalle` (`pro_codigo_producto`, `prd_descripcion`, `prd_historia`, `prd_caracteristicas`, `prd_fecha_actualizacion`) VALUES
(1, 'Cerveza Poker en presentación de 330 ml. En el catálogo de C.Y.O Distribuciones se identifica como una cerveza y se organiza dentro de la categoría Cervezas.', NULL, 'Tipo: Cerveza | Contenido: 330 ml | Categoría: Cervezas', '2026-12-05 01:26:39'),
(2, 'Cerveza Aguila en presentación de 330 ml. Esta ficha reúne la información comercial y la disponibilidad registrada para su consulta en el catálogo.', NULL, 'Tipo: Cerveza | Contenido: 330 ml | Categoría: Cervezas', '2026-12-05 01:26:39'),
(3, 'Club Colombia es una cerveza en presentación de 330 ml, registrada en la categoría Cervezas del catálogo de C.Y.O Distribuciones.', NULL, 'Tipo: Cerveza | Contenido: 330 ml | Categoría: Cervezas', '2026-12-05 01:26:39'),
(4, 'Cerveza Costeña en presentación de 330 ml. Su ficha permite consultar la presentación, el precio y las existencias disponibles.', NULL, 'Tipo: Cerveza | Contenido: 330 ml | Categoría: Cervezas', '2026-12-05 01:26:39'),
(5, 'Aguardiente Amarillo en presentación de 750 ml. Se encuentra registrado en la categoría Licores del catálogo.', NULL, 'Tipo: Licor | Contenido: 750 ml | Categoría: Licores', '2026-12-05 01:26:39'),
(6, 'Aguardiente Antioqueño en presentación de 750 ml. Consulta en esta ficha los datos comerciales y la disponibilidad registrada.', NULL, 'Tipo: Licor | Contenido: 750 ml | Categoría: Licores', '2026-12-05 01:26:39'),
(7, 'Aguardiente Néctar en presentación de 750 ml, incluido en la categoría Licores del catálogo de C.Y.O Distribuciones.', NULL, 'Tipo: Licor | Contenido: 750 ml | Categoría: Licores', '2026-12-05 01:26:39'),
(8, 'Four Loko en presentación de 695 ml. El catálogo lo clasifica dentro de la categoría Licores.', NULL, 'Tipo: Licor | Contenido: 695 ml | Categoría: Licores', '2026-12-05 01:26:39'),
(9, 'Cigarrillos Rothmans. Esta ficha permite consultar su identificación en el catálogo y los datos de disponibilidad registrados.', NULL, 'Tipo: Cigarrillo | Categoría: Cigarrillos', '2026-12-05 01:26:39'),
(10, 'Cigarrillos Lucky Strike. Consulta su precio y disponibilidad actual en el catálogo de C.Y.O Distribuciones.', NULL, 'Tipo: Cigarrillo | Categoría: Cigarrillos', '2026-12-05 01:26:39'),
(11, 'Jugo Cifrut en presentación de 500 ml, registrado dentro de la categoría Bebidas del catálogo.', NULL, 'Tipo: Bebida | Contenido: 500 ml | Categoría: Bebidas', '2026-12-05 01:26:39'),
(12, 'Gaseosa Big Cola en presentación de 400 ml. Su ficha reúne los datos de presentación, precio y existencias registradas.', NULL, 'Tipo: Bebida | Contenido: 400 ml | Categoría: Bebidas', '2026-12-05 01:26:39'),
(13, 'Gatorade en presentación de 600 ml, incluido en la categoría Bebidas del catálogo de C.Y.O Distribuciones.', NULL, 'Tipo: Bebida | Contenido: 600 ml | Categoría: Bebidas', '2026-12-05 01:26:39'),
(14, 'Todo Rico es un producto tipo snack que forma parte de la categoría Snacks del catálogo.', NULL, 'Tipo: Snack | Categoría: Snacks', '2026-12-05 01:26:39');

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `proveedor`
--

CREATE TABLE `proveedor` (
  `prv_id_proveedor` varchar(10) NOT NULL,
  `prv_direccion` varchar(100) NOT NULL,
  `prv_nombre` varchar(100) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Volcado de datos para la tabla `proveedor`
--

INSERT INTO `proveedor` (`prv_id_proveedor`, `prv_direccion`, `prv_nombre`) VALUES
('PRV001', 'Calle Bavaria #1-23', 'Proveedor Genérico');

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `usuarios`
--

CREATE TABLE `usuarios` (
  `usu_id_usuario` int(11) NOT NULL,
  `usu_documento` varchar(20) NOT NULL,
  `usu_nombre_completo` varchar(100) NOT NULL,
  `usu_correo_electronico` varchar(100) NOT NULL,
  `usu_direccion` varchar(150) NOT NULL,
  `usu_contrasena` varchar(255) NOT NULL,
  `usu_fecha_nacimiento` date NOT NULL,
  `usu_telefono` varchar(20) NOT NULL,
  `usu_rol` enum('Administrador','Cliente') NOT NULL DEFAULT 'Cliente',
  `usu_estado` enum('Activo','Inactivo') NOT NULL DEFAULT 'Activo'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Volcado de datos para la tabla `usuarios`
--

INSERT INTO `usuarios` (`usu_id_usuario`, `usu_documento`, `usu_nombre_completo`, `usu_correo_electronico`, `usu_direccion`, `usu_contrasena`, `usu_fecha_nacimiento`, `usu_telefono`, `usu_rol`, `usu_estado`) VALUES
(1, '1000000001', 'Administrador CYO', 'admin@cyo.com', 'Dirección de prueba - CYO', '$argon2id$v=19$m=65536,t=3,p=4$iuC7qCUmVoJA3Ga5wIV1pg$GOh73ahrmegVLkXdtRF+MlZDyN7iIXmxzkDtPR3iR/k', '1990-01-15', '3000000001', 'Administrador', 'Activo'),
(2, '1000000002', 'Cliente Demo', 'cliente@cyo.com', 'Dirección de prueba - Cliente Demo', '$argon2id$v=19$m=65536,t=3,p=4$Pgg423hbL4WnECyVLuPWxg$LzoUGwn9Dy60j0ohBrQvFi+9HpGlYCcXX341gi6YIF8', '1995-06-20', '3000000002', 'Cliente', 'Activo'),
(3, '1000000010', 'Cliente de Prueba', 'cliente.prueba@ejemplo.com', 'Calle 10 # 20-30', '$argon2id$v=19$m=65536,t=3,p=4$3NSJexY7uONdNcpQCSUw8A$kROyziFLh1IcocmR+iqpV+MkUpcMm0ZqKvb5e2LOTq0', '1998-05-12', '3001234567', 'Cliente', 'Activo'),
(4, '1012371262', 'valentina peñuela gonzalez', 'valentina.penuela713@gmail.com', 'Calle 16, Comuna Soacha Central, Soacha ciudad, Cundinamarca', '$argon2id$v=19$m=65536,t=3,p=4$R1UjEwXGYYIJr7hPifDtKA$Ie6K6KtbpPfPisJ3WL64XlSKnnScud+QGxFMx2vfa5w', '2008-11-12', '3138688715', 'Cliente', 'Activo');

--
-- Disparadores `usuarios`
--
DELIMITER $$
CREATE TRIGGER `trg_validar_edad_usuario_insert` BEFORE INSERT ON `usuarios` FOR EACH ROW BEGIN
    IF NEW.`usu_fecha_nacimiento` IS NULL
       OR TIMESTAMPDIFF(YEAR, NEW.`usu_fecha_nacimiento`, CURDATE()) < 18 THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'El usuario debe tener al menos 18 años';
    END IF;
END
$$
DELIMITER ;
DELIMITER $$
CREATE TRIGGER `trg_validar_edad_usuario_update` BEFORE UPDATE ON `usuarios` FOR EACH ROW BEGIN
    IF NEW.`usu_fecha_nacimiento` IS NULL
       OR TIMESTAMPDIFF(YEAR, NEW.`usu_fecha_nacimiento`, CURDATE()) < 18 THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'El usuario debe tener al menos 18 años';
    END IF;
END
$$
DELIMITER ;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `venta`
--

CREATE TABLE `venta` (
  `fac_numero_factura` varchar(10) NOT NULL,
  `ped_numero_orden` varchar(10) NOT NULL,
  `usu_id_usuario` int(11) DEFAULT NULL,
  `fac_fecha` date DEFAULT curdate(),
  `fac_total` decimal(10,2) DEFAULT 0.00,
  `fac_estado` varchar(20) DEFAULT 'Activa',
  `fac_fecha_devolucion` date DEFAULT NULL,
  `fac_motivo_devolucion` varchar(150) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------

--
-- Estructura Stand-in para la vista `v_administradores`
-- (Véase abajo para la vista actual)
--
CREATE TABLE `v_administradores` (
`id` int(11)
,`documento` varchar(20)
,`nombre` varchar(100)
,`rol` enum('Administrador','Cliente')
,`correo` varchar(100)
,`telefono` varchar(20)
,`fecha_nacimiento` date
,`direccion` varchar(150)
,`estado` enum('Activo','Inactivo')
);

-- --------------------------------------------------------

--
-- Estructura Stand-in para la vista `v_clientes`
-- (Véase abajo para la vista actual)
--
CREATE TABLE `v_clientes` (
`id` int(11)
,`documento` varchar(20)
,`nombre` varchar(100)
,`rol` enum('Administrador','Cliente')
,`correo` varchar(100)
,`telefono` varchar(20)
,`fecha_nacimiento` date
,`direccion` varchar(150)
,`estado` enum('Activo','Inactivo')
);

-- --------------------------------------------------------

--
-- Estructura Stand-in para la vista `v_productos_completos`
-- (Véase abajo para la vista actual)
--
CREATE TABLE `v_productos_completos` (
`pro_codigo_producto` int(11)
,`pro_nombre` varchar(50)
,`marca` varchar(50)
,`categoria` varchar(50)
,`pro_tipo` varchar(50)
,`pro_contenido_ml` int(11)
,`pro_precio` decimal(10,0)
,`pro_cantidad_disponible` int(11)
,`pro_estado` varchar(20)
,`prv_id_proveedor` varchar(10)
,`nombre_proveedor` varchar(100)
);

-- --------------------------------------------------------

--
-- Estructura Stand-in para la vista `v_proveedores`
-- (Véase abajo para la vista actual)
--
CREATE TABLE `v_proveedores` (
`prv_id_proveedor` varchar(10)
,`prv_nombre` varchar(100)
,`prv_direccion` varchar(100)
);

-- --------------------------------------------------------

--
-- Estructura Stand-in para la vista `v_usuarios_resumen`
-- (Véase abajo para la vista actual)
--
CREATE TABLE `v_usuarios_resumen` (
`id` int(11)
,`documento` varchar(20)
,`nombre` varchar(100)
,`rol` enum('Administrador','Cliente')
,`correo` varchar(100)
,`telefono` varchar(20)
,`fecha_nacimiento` date
,`direccion` varchar(150)
,`estado` enum('Activo','Inactivo')
);

-- --------------------------------------------------------

--
-- Estructura para la vista `v_administradores`
--
DROP TABLE IF EXISTS `v_administradores`;

CREATE ALGORITHM=UNDEFINED DEFINER=`root`@`localhost` SQL SECURITY DEFINER VIEW `cyo`.`v_administradores`  AS SELECT `v_usuarios_resumen`.`id` AS `id`, `v_usuarios_resumen`.`documento` AS `documento`, `v_usuarios_resumen`.`nombre` AS `nombre`, `v_usuarios_resumen`.`rol` AS `rol`, `v_usuarios_resumen`.`correo` AS `correo`, `v_usuarios_resumen`.`telefono` AS `telefono`, `v_usuarios_resumen`.`fecha_nacimiento` AS `fecha_nacimiento`, `v_usuarios_resumen`.`direccion` AS `direccion`, `v_usuarios_resumen`.`estado` AS `estado` FROM `cyo`.`v_usuarios_resumen` WHERE `v_usuarios_resumen`.`rol` = 'Administrador' ;

-- --------------------------------------------------------

--
-- Estructura para la vista `v_clientes`
--
DROP TABLE IF EXISTS `v_clientes`;

CREATE ALGORITHM=UNDEFINED DEFINER=`root`@`localhost` SQL SECURITY DEFINER VIEW `cyo`.`v_clientes`  AS SELECT `v_usuarios_resumen`.`id` AS `id`, `v_usuarios_resumen`.`documento` AS `documento`, `v_usuarios_resumen`.`nombre` AS `nombre`, `v_usuarios_resumen`.`rol` AS `rol`, `v_usuarios_resumen`.`correo` AS `correo`, `v_usuarios_resumen`.`telefono` AS `telefono`, `v_usuarios_resumen`.`fecha_nacimiento` AS `fecha_nacimiento`, `v_usuarios_resumen`.`direccion` AS `direccion`, `v_usuarios_resumen`.`estado` AS `estado` FROM `cyo`.`v_usuarios_resumen` WHERE `v_usuarios_resumen`.`rol` = 'Cliente' ;

-- --------------------------------------------------------

--
-- Estructura para la vista `v_productos_completos`
--
DROP TABLE IF EXISTS `v_productos_completos`;

CREATE ALGORITHM=UNDEFINED DEFINER=`root`@`localhost` SQL SECURITY DEFINER VIEW `cyo`.`v_productos_completos`  AS SELECT `pr`.`pro_codigo_producto` AS `pro_codigo_producto`, `pr`.`pro_nombre` AS `pro_nombre`, `m`.`mar_nombre_marca` AS `marca`, `c`.`cat_nombre_categoria` AS `categoria`, `pr`.`pro_tipo` AS `pro_tipo`, `pr`.`pro_contenido_ml` AS `pro_contenido_ml`, `pr`.`pro_precio` AS `pro_precio`, `pr`.`pro_cantidad_disponible` AS `pro_cantidad_disponible`, `pr`.`pro_estado` AS `pro_estado`, `pv`.`prv_id_proveedor` AS `prv_id_proveedor`, `pv`.`prv_nombre` AS `nombre_proveedor` FROM (((`cyo`.`producto` `pr` join `cyo`.`marca` `m` on(`pr`.`mar_id_marca` = `m`.`mar_id_marca`)) join `cyo`.`categoria` `c` on(`pr`.`cat_id_categoria` = `c`.`cat_id_categoria`)) left join `cyo`.`proveedor` `pv` on(`pr`.`prv_id_proveedor` = `pv`.`prv_id_proveedor`)) ;

-- --------------------------------------------------------

--
-- Estructura para la vista `v_proveedores`
--
DROP TABLE IF EXISTS `v_proveedores`;

CREATE ALGORITHM=UNDEFINED DEFINER=`root`@`localhost` SQL SECURITY DEFINER VIEW `cyo`.`v_proveedores`  AS SELECT `cyo`.`proveedor`.`prv_id_proveedor` AS `prv_id_proveedor`, `cyo`.`proveedor`.`prv_nombre` AS `prv_nombre`, `cyo`.`proveedor`.`prv_direccion` AS `prv_direccion` FROM `cyo`.`proveedor` ;

-- --------------------------------------------------------

--
-- Estructura para la vista `v_usuarios_resumen`
--
DROP TABLE IF EXISTS `v_usuarios_resumen`;

CREATE ALGORITHM=UNDEFINED DEFINER=`root`@`localhost` SQL SECURITY DEFINER VIEW `cyo`.`v_usuarios_resumen`  AS SELECT `cyo`.`usuarios`.`usu_id_usuario` AS `id`, `cyo`.`usuarios`.`usu_documento` AS `documento`, `cyo`.`usuarios`.`usu_nombre_completo` AS `nombre`, `cyo`.`usuarios`.`usu_rol` AS `rol`, `cyo`.`usuarios`.`usu_correo_electronico` AS `correo`, `cyo`.`usuarios`.`usu_telefono` AS `telefono`, `cyo`.`usuarios`.`usu_fecha_nacimiento` AS `fecha_nacimiento`, `cyo`.`usuarios`.`usu_direccion` AS `direccion`, `cyo`.`usuarios`.`usu_estado` AS `estado` FROM `cyo`.`usuarios` ;

--
-- Índices para tablas volcadas
--

--
-- Indices de la tabla `categoria`
--
ALTER TABLE `categoria`
  ADD PRIMARY KEY (`cat_id_categoria`),
  ADD UNIQUE KEY `cat_nombre_categoria` (`cat_nombre_categoria`);

--
-- Indices de la tabla `detalle_pedido`
--
ALTER TABLE `detalle_pedido`
  ADD PRIMARY KEY (`ped_numero_orden`,`pro_codigo_producto`),
  ADD KEY `fk_detalle_producto` (`pro_codigo_producto`),
  ADD KEY `idx_detalle_pedido_producto` (`pro_codigo_producto`);

--
-- Indices de la tabla `inventario`
--
ALTER TABLE `inventario`
  ADD PRIMARY KEY (`inv_id_inventario`),
  ADD KEY `fk_inventario_producto` (`pro_codigo_producto`),
  ADD KEY `idx_inventario_producto` (`pro_codigo_producto`);

--
-- Indices de la tabla `kardex_movimientos`
--
ALTER TABLE `kardex_movimientos`
  ADD PRIMARY KEY (`kdx_id_movimiento`),
  ADD KEY `idx_kardex_producto_fecha` (`pro_codigo_producto`,`kdx_fecha`),
  ADD KEY `idx_kardex_usuario` (`usu_id_usuario`),
  ADD KEY `idx_kardex_pedido` (`ped_numero_orden`);

--
-- Indices de la tabla `marca`
--
ALTER TABLE `marca`
  ADD PRIMARY KEY (`mar_id_marca`),
  ADD UNIQUE KEY `mar_nombre_marca` (`mar_nombre_marca`);

--
-- Indices de la tabla `password_reset_tokens`
--
ALTER TABLE `password_reset_tokens`
  ADD PRIMARY KEY (`token_id`),
  ADD UNIQUE KEY `uq_password_reset_token_hash` (`token_hash`),
  ADD KEY `idx_password_reset_user_active` (`usu_id_usuario`,`used_at`,`expires_at`);

--
-- Indices de la tabla `pedido`
--
ALTER TABLE `pedido`
  ADD PRIMARY KEY (`ped_numero_orden`),
  ADD KEY `idx_pedido_persona` (`usu_id_usuario`),
  ADD KEY `idx_pedido_fecha_estado` (`ped_fecha`,`ped_estado`),
  ADD KEY `idx_pedido_usuario` (`usu_id_usuario`);

--
-- Indices de la tabla `producto`
--
ALTER TABLE `producto`
  ADD PRIMARY KEY (`pro_codigo_producto`),
  ADD KEY `idx_producto_marca` (`mar_id_marca`),
  ADD KEY `idx_producto_categoria` (`cat_id_categoria`),
  ADD KEY `idx_producto_proveedor` (`prv_id_proveedor`),
  ADD KEY `idx_producto_nombre_marca` (`pro_nombre`,`mar_id_marca`);

--
-- Indices de la tabla `producto_detalle`
--
ALTER TABLE `producto_detalle`
  ADD PRIMARY KEY (`pro_codigo_producto`);

--
-- Indices de la tabla `proveedor`
--
ALTER TABLE `proveedor`
  ADD PRIMARY KEY (`prv_id_proveedor`);

--
-- Indices de la tabla `usuarios`
--
ALTER TABLE `usuarios`
  ADD PRIMARY KEY (`usu_id_usuario`),
  ADD UNIQUE KEY `uq_usuarios_documento` (`usu_documento`),
  ADD UNIQUE KEY `uq_usuarios_correo` (`usu_correo_electronico`),
  ADD KEY `idx_usuarios_rol_estado` (`usu_rol`,`usu_estado`);

--
-- Indices de la tabla `venta`
--
ALTER TABLE `venta`
  ADD PRIMARY KEY (`fac_numero_factura`),
  ADD KEY `idx_venta_pedido` (`ped_numero_orden`),
  ADD KEY `fk_venta_persona` (`usu_id_usuario`),
  ADD KEY `idx_venta_usuario` (`usu_id_usuario`);

--
-- AUTO_INCREMENT de las tablas volcadas
--

--
-- AUTO_INCREMENT de la tabla `categoria`
--
ALTER TABLE `categoria`
  MODIFY `cat_id_categoria` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=9;

--
-- AUTO_INCREMENT de la tabla `inventario`
--
ALTER TABLE `inventario`
  MODIFY `inv_id_inventario` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=15;

--
-- AUTO_INCREMENT de la tabla `kardex_movimientos`
--
ALTER TABLE `kardex_movimientos`
  MODIFY `kdx_id_movimiento` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT de la tabla `marca`
--
ALTER TABLE `marca`
  MODIFY `mar_id_marca` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=10;

--
-- AUTO_INCREMENT de la tabla `password_reset_tokens`
--
ALTER TABLE `password_reset_tokens`
  MODIFY `token_id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=2;

--
-- AUTO_INCREMENT de la tabla `producto`
--
ALTER TABLE `producto`
  MODIFY `pro_codigo_producto` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=15;

--
-- AUTO_INCREMENT de la tabla `usuarios`
--
ALTER TABLE `usuarios`
  MODIFY `usu_id_usuario` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=5;

--
-- Restricciones para tablas volcadas
--

--
-- Filtros para la tabla `detalle_pedido`
--
ALTER TABLE `detalle_pedido`
  ADD CONSTRAINT `fk_detalle_pedido` FOREIGN KEY (`ped_numero_orden`) REFERENCES `pedido` (`ped_numero_orden`),
  ADD CONSTRAINT `fk_detalle_producto` FOREIGN KEY (`pro_codigo_producto`) REFERENCES `producto` (`pro_codigo_producto`);

--
-- Filtros para la tabla `inventario`
--
ALTER TABLE `inventario`
  ADD CONSTRAINT `fk_inventario_producto` FOREIGN KEY (`pro_codigo_producto`) REFERENCES `producto` (`pro_codigo_producto`);

--
-- Filtros para la tabla `kardex_movimientos`
--
ALTER TABLE `kardex_movimientos`
  ADD CONSTRAINT `fk_kardex_pedido` FOREIGN KEY (`ped_numero_orden`) REFERENCES `pedido` (`ped_numero_orden`) ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_kardex_producto` FOREIGN KEY (`pro_codigo_producto`) REFERENCES `producto` (`pro_codigo_producto`) ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_kardex_usuario` FOREIGN KEY (`usu_id_usuario`) REFERENCES `usuarios` (`usu_id_usuario`) ON UPDATE CASCADE;

--
-- Filtros para la tabla `password_reset_tokens`
--
ALTER TABLE `password_reset_tokens`
  ADD CONSTRAINT `fk_password_reset_user` FOREIGN KEY (`usu_id_usuario`) REFERENCES `usuarios` (`usu_id_usuario`) ON DELETE CASCADE;

--
-- Filtros para la tabla `pedido`
--
ALTER TABLE `pedido`
  ADD CONSTRAINT `fk_pedido_usuario` FOREIGN KEY (`usu_id_usuario`) REFERENCES `usuarios` (`usu_id_usuario`) ON DELETE SET NULL ON UPDATE CASCADE;

--
-- Filtros para la tabla `producto`
--
ALTER TABLE `producto`
  ADD CONSTRAINT `fk_producto_categoria` FOREIGN KEY (`cat_id_categoria`) REFERENCES `categoria` (`cat_id_categoria`),
  ADD CONSTRAINT `fk_producto_marca` FOREIGN KEY (`mar_id_marca`) REFERENCES `marca` (`mar_id_marca`),
  ADD CONSTRAINT `fk_producto_proveedor` FOREIGN KEY (`prv_id_proveedor`) REFERENCES `proveedor` (`prv_id_proveedor`);

--
-- Filtros para la tabla `producto_detalle`
--
ALTER TABLE `producto_detalle`
  ADD CONSTRAINT `fk_producto_detalle_producto` FOREIGN KEY (`pro_codigo_producto`) REFERENCES `producto` (`pro_codigo_producto`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Filtros para la tabla `venta`
--
ALTER TABLE `venta`
  ADD CONSTRAINT `fk_venta_pedido` FOREIGN KEY (`ped_numero_orden`) REFERENCES `pedido` (`ped_numero_orden`),
  ADD CONSTRAINT `fk_venta_usuario` FOREIGN KEY (`usu_id_usuario`) REFERENCES `usuarios` (`usu_id_usuario`) ON DELETE SET NULL ON UPDATE CASCADE;
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
