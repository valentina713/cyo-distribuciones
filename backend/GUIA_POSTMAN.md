# C.Y.O Distribuciones — Backend y pruebas con Postman

## 1. Preparación

1. Importa la base de datos `CYO` en phpMyAdmin.
2. Selecciona la base `CYO` y abre la pestaña **SQL**.
3. Si todavía no lo has hecho, ejecuta el archivo `migrations/20261204_create_kardex_movimientos.sql`.
   - El script elimina el disparador `trg_ai_detalle_pedido`, porque descontaba existencias al crear un pedido pendiente.
   - También crea `kardex_movimientos`, que permite conservar el historial de entradas, salidas, reservas, liberaciones, usuarios y documentos soporte.
   - Los demás disparadores de inventario se conservan.
4. Ejecuta el nuevo archivo `migrations/20261205_create_producto_detalle.sql` para crear la información descriptiva de los productos. No reemplaza ni elimina los datos de `producto`.
5. Revisa el archivo `.env`. Debe apuntar a `DB_NAME=CYO`. Ajusta el usuario y la contraseña de MySQL si tu instalación no utiliza `root` sin contraseña.
6. Abre la terminal dentro de la carpeta `backend` y ejecuta:

```bash
npm install
npm run check
npm run dev
```

El servidor usa `http://localhost:3000` por defecto. `npm run check` valida la sintaxis de los archivos principales.

## 2. Autenticación

### Comprobar el servidor

- Método: `GET`
- URL: `http://localhost:3000/`

### Registrar un cliente

- Método: `POST`
- URL: `http://localhost:3000/api/auth/registro`
- Header: `Content-Type: application/json`
- Body → raw → JSON:

```json
{
  "documento": "1000000010",
  "nombre": "Cliente de Prueba",
  "correo": "cliente.prueba@ejemplo.com",
  "direccion": "Calle 10 # 20-30",
  "fechaNacimiento": "1998-05-12",
  "telefono": "3001234567",
  "contrasena": "ClavePrueba2026*"
}
```

El registro crea siempre usuarios con rol `Cliente` y estado `Activo`. No se recibe el rol desde Postman. La fecha debe corresponder a una persona mayor de 18 años. El documento y el correo deben ser únicos.

### Iniciar sesión

- Método: `POST`
- URL: `http://localhost:3000/api/auth/login`
- Body → raw → JSON:

```json
{
  "correo": "cliente.prueba@ejemplo.com",
  "contrasena": "ClavePrueba2026*"
}
```

Copia el valor `token` de la respuesta. En las solicitudes privadas usa **Authorization → Bearer Token** y pega el token.

### Verificar token

- Método: `GET`
- URL: `http://localhost:3000/api/auth/verificar`
- Authorization: Bearer Token del usuario que inició sesión.

Para probar las rutas administrativas, inicia sesión con una cuenta que tenga `usu_rol = Administrador` y usa su token.

## 3. Clientes y productos

| Método | URL | Acceso |
|---|---|---|
| GET | `http://localhost:3000/api/clientes` | Administrador |
| GET | `http://localhost:3000/api/productos` | Público |

La consulta de clientes devuelve datos de `usuarios`, sin exponer contraseñas. La ruta pública `GET /api/productos` incluye también `descripcion`, `historia` y `caracteristicas`, consultadas desde `producto_detalle`.

## 4. Pedidos

### Crear pedido como cliente

- Método: `POST`
- URL: `http://localhost:3000/api/pedidos`
- Authorization: Bearer Token de Cliente.
- Body → raw → JSON:

```json
{
  "productos": [
    { "id": 1, "cantidad": 2 },
    { "id": 3, "cantidad": 1 }
  ]
}
```

El precio se toma de `producto.pro_precio`; no se acepta un precio enviado por el cliente. El pedido se registra como `Pendiente` y **no descuenta existencias**.

### Consultar pedidos

| Método | URL | Acceso |
|---|---|---|
| GET | `http://localhost:3000/api/pedidos/mis-pedidos` | Cliente |
| GET | `http://localhost:3000/api/pedidos` | Administrador |
| GET | `http://localhost:3000/api/pedidos/NUMERO_DE_10_DIGITOS` | Administrador |

### Aprobar un pedido

- Método: `PATCH`
- URL: `http://localhost:3000/api/pedidos/NUMERO_DE_10_DIGITOS/estado`
- Authorization: Bearer Token de Administrador.
- Body → raw → JSON:

```json
{
  "estado": "Aprobado"
}
```

Al aprobar, el backend bloquea el producto durante la transacción, verifica el stock disponible, registra una `RESERVA_PEDIDO` en el Kardex y actualiza `inventario.inv_salida` y `inventario.inv_cantidad_stock`. Los disparadores existentes actualizan `producto.pro_cantidad_disponible` y `producto.pro_estado`.

Los estados permitidos siguen este flujo:

- `Pendiente` → `Aprobado` o `Cancelado`.
- `Aprobado` → `En preparación` o `Cancelado`.
- `En preparación` → `Entregado` o `Cancelado`.
- `Entregado` y `Cancelado` son estados finales.

Si un pedido aprobado o en preparación se cancela, se registra `LIBERACION_RESERVA` y las unidades vuelven al stock. Un pedido pendiente cancelado no modifica el inventario. No se permite cancelar un pedido entregado mediante esta ruta.

## 5. Entradas, salidas y Kardex

Todas estas rutas requieren token de Administrador.

| Método | URL | Función |
|---|---|---|
| GET | `http://localhost:3000/api/inventario` | Existencias actuales y acumulados de entrada/salida |
| GET | `http://localhost:3000/api/inventario/movimientos` | Historial de Kardex |
| GET | `http://localhost:3000/api/inventario/movimientos?productoId=1` | Historial de un producto |
| POST | `http://localhost:3000/api/inventario/entradas` | Registrar mercancía recibida |
| POST | `http://localhost:3000/api/inventario/salidas` | Registrar salida autorizada |

### Ejemplo de entrada

```json
{
  "productoId": 1,
  "cantidad": 20,
  "documento": "OC-2026-001",
  "observacion": "Recepción de mercancía del proveedor"
}
```

### Ejemplo de salida

```json
{
  "productoId": 1,
  "cantidad": 3,
  "documento": "TRASLADO-2026-001",
  "observacion": "Salida autorizada para traslado"
}
```

El documento soporte es obligatorio. El backend rechaza cantidades cero, negativas, decimales o superiores al límite. También rechaza las salidas que superen el stock disponible.

## 6. Prueba para comprobar que no se descuenta dos veces

1. Consulta `GET /api/inventario` y apunta el stock del producto 1.
2. Crea con el cliente un pedido de 2 unidades del producto 1.
3. Vuelve a consultar el inventario. El stock debe seguir igual porque el pedido está pendiente.
4. Aprueba el pedido desde la cuenta administradora.
5. Consulta de nuevo el inventario. El stock debe disminuir exactamente 2 unidades y el Kardex debe mostrar una `RESERVA_PEDIDO`.
6. Cancela ese pedido aprobado.
7. Consulta otra vez. El stock debe recuperar exactamente 2 unidades y el Kardex debe mostrar `LIBERACION_RESERVA`.

Haz esta prueba preferiblemente con un producto y cantidades que puedas identificar fácilmente.

## 7. Alcance de esta etapa

- La recuperación de contraseña queda deshabilitada en las rutas del backend; sus archivos quedan conservados para una etapa posterior.
- No se implementan descuentos, porque las reglas de negocio indican que C.Y.O. no maneja política de descuentos.
- La base no tiene aún tablas para cupos y pagos de cartera, licencias de clientes, lotes/vencimientos, órdenes de compra ni facturación completa. Esos procesos no se simulan con campos inventados y deben abordarse cuando se definan sus estructuras.
- El formulario actual de registro del frontend solo envía nombre, correo y contraseña. Para integrarlo con esta base habrá que agregar documento, dirección, fecha de nacimiento y teléfono en la siguiente etapa del frontend. En Postman, envía todos los campos del ejemplo.

## 8. Utilidad para cambiar la contraseña del administrador

El archivo `cambiarClaveAdmin.js` ya no utiliza un ID de usuario fijo. Para ejecutarlo, define temporalmente `ADMIN_EMAIL` y `ADMIN_NEW_PASSWORD` en `.env` y ejecuta `node cambiarClaveAdmin.js` desde `backend`. Después elimina `ADMIN_NEW_PASSWORD` de `.env`.
