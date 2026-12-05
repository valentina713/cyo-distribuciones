import { useCallback, useEffect, useMemo, useState } from "react"
import Swal from "sweetalert2"
import { categoriasIniciales } from "../data/productos"
import "../Pages/Productos.css"
import "./CatalogoCliente.css"

// --- IMPORTACIONES CORREGIDAS CON EL ESPACIO ---
import aguila from "../assets/aguila.png"
import amarillo from "../assets/amarillo.png"
import antioqueno from "../assets/antioqueno.png"
import bigcola from "../assets/bigcola.png"
import cifrut from "../assets/cifrut.png"
import clubcolombia from "../assets/clubcolombia.png"
import corona from "../assets/corona.png"
import costena from "../assets/costena.png"
import costenaVerde from "../assets/costena verde.png" // <-- AQUI EL ESPACIO
import gatorade from "../assets/gatorade.jpeg"
import loko from "../assets/loko.jpeg"
import luckystrike from "../assets/luckystrike.jpeg"
import nectar from "../assets/nectar.png"
import rothmans from "../assets/rothmans.jpeg"
import todorico from "../assets/todorico.jpeg"

const API_URL = "http://localhost:3000/api"
const CARRITO_STORAGE_KEY = "carritoPedidoCYO"

const normalizarNombreProducto = (nombre) =>
  String(nombre || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim()


const palabrasGenericasProducto = new Set([
  "agua", "bebida", "cerveza", "cervezas", "cigarrillo",
  "cigarrillos", "gaseosa", "jugo", "papas", "producto",
])

// --- ARRAY ACTUALIZADO ---
const imagenesCatalogo = [
  ...categoriasIniciales.flatMap((categoria) =>
    categoria.productos.map((producto) => ({
      nombre: normalizarNombreProducto(producto.nombre),
      imagen: producto.imagen,
    }))
  ),
  // Mapeos de búsqueda para los productos de la base de datos
  { nombre: normalizarNombreProducto("aguila"), imagen: aguila },
  { nombre: normalizarNombreProducto("cerveza aguila"), imagen: aguila },
  { nombre: normalizarNombreProducto("amarillo"), imagen: amarillo },
  { nombre: normalizarNombreProducto("aguardiente amarillo"), imagen: amarillo },
  { nombre: normalizarNombreProducto("antioqueno"), imagen: antioqueno },
  { nombre: normalizarNombreProducto("aguardiente antioqueno"), imagen: antioqueno },
  { nombre: normalizarNombreProducto("bigcola"), imagen: bigcola },
  { nombre: normalizarNombreProducto("big cola"), imagen: bigcola },
  { nombre: normalizarNombreProducto("cifrut"), imagen: cifrut },
  { nombre: normalizarNombreProducto("club colombia"), imagen: clubcolombia },
  { nombre: normalizarNombreProducto("corona"), imagen: corona },
  { nombre: normalizarNombreProducto("cerveza corona"), imagen: corona },
  { nombre: normalizarNombreProducto("costena"), imagen: costena },
  { nombre: normalizarNombreProducto("cerveza costena"), imagen: costena },
  { nombre: normalizarNombreProducto("costena verde"), imagen: costenaVerde },
  { nombre: normalizarNombreProducto("gatorade"), imagen: gatorade },
  { nombre: normalizarNombreProducto("four loko"), imagen: loko },
  { nombre: normalizarNombreProducto("loko"), imagen: loko },
  { nombre: normalizarNombreProducto("luckystrike"), imagen: luckystrike },
  { nombre: normalizarNombreProducto("lucky strike"), imagen: luckystrike },
  { nombre: normalizarNombreProducto("nectar"), imagen: nectar },
  { nombre: normalizarNombreProducto("aguardiente nectar"), imagen: nectar },
  { nombre: normalizarNombreProducto("rothmans"), imagen: rothmans },
  { nombre: normalizarNombreProducto("todorico"), imagen: todorico },
  { nombre: normalizarNombreProducto("todo rico"), imagen: todorico },
]
const obtenerImagenProducto = (nombre) => {
  const nombreNormalizado = normalizarNombreProducto(nombre)
  const coincidenciaExacta = imagenesCatalogo.find(
    (producto) => producto.nombre === nombreNormalizado
  )
  if (coincidenciaExacta) return coincidenciaExacta.imagen

  const palabras = nombreNormalizado
    .split(" ")
    .filter((palabra) => palabra.length > 2 && !palabrasGenericasProducto.has(palabra))
  if (palabras.length === 0) return null

  const coincidenciasPorImagen = new Map()
  imagenesCatalogo.forEach((producto) => {
    const puntuacion = palabras.filter((palabra) =>
      producto.nombre.split(" ").includes(palabra)
    ).length
    const coincidencia = coincidenciasPorImagen.get(producto.imagen)
    if (puntuacion > (coincidencia?.puntuacion || 0)) {
      coincidenciasPorImagen.set(producto.imagen, { puntuacion, imagen: producto.imagen })
    }
  })
  const coincidencias = [...coincidenciasPorImagen.values()]
    .filter((producto) => producto.puntuacion > 0)
    .sort((a, b) => b.puntuacion - a.puntuacion)
  const mejorCoincidencia = coincidencias[0]
  if (
    mejorCoincidencia &&
    mejorCoincidencia.puntuacion > (coincidencias[1]?.puntuacion || 0)
  ) {
    return mejorCoincidencia.imagen
  }
  return null
}

const obtenerClaveCarrito = () => {
  const rol = localStorage.getItem("usuarioCYO")
  const email = localStorage.getItem("emailCYO")
  return rol === "cliente" && email
    ? `${CARRITO_STORAGE_KEY}:${email.toLowerCase()}`
    : CARRITO_STORAGE_KEY
}

const leerCarritoGuardado = () => {
  try {
    const clave = obtenerClaveCarrito()
    const guardadoPorClave = (storageKey) => {
      const datos = JSON.parse(localStorage.getItem(storageKey) || "[]")
      return Array.isArray(datos) ? datos : []
    }
    const guardado = [
      ...guardadoPorClave(clave === CARRITO_STORAGE_KEY ? clave : CARRITO_STORAGE_KEY),
      ...(clave === CARRITO_STORAGE_KEY ? [] : guardadoPorClave(clave)),
    ]

    const cantidades = new Map()
    guardado.forEach((item) => {
      const id = Number(item?.id)
      const cantidad = Number(item?.cantidad)
      if (
        Number.isSafeInteger(id) &&
        id > 0 &&
        Number.isSafeInteger(cantidad) &&
        cantidad > 0 &&
        cantidad <= 10000
      ) {
        cantidades.set(id, Math.min(10000, (cantidades.get(id) || 0) + cantidad))
      }
    })

    return [...cantidades].map(([id, cantidad]) => ({ id, cantidad }))
  } catch (error) {
    console.error("No se pudo recuperar el carrito guardado:", error.message)
    return []
  }
}

const leerRespuestaJson = async (respuesta) => {
  const tipoContenido = respuesta.headers.get("content-type") || ""
  if (!tipoContenido.includes("application/json")) {
    throw new Error(
      "El servidor no respondió en formato JSON. Verifica que el backend esté ejecutándose."
    )
  }
  return respuesta.json()
}

const formatoDinero = (valor) =>
  `$${Number(valor || 0).toLocaleString("es-CO", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`

function CatalogoCliente({ standalone = false, onRequestLogin }) {
  const [productos, setProductos] = useState([])
  const [carrito, setCarrito] = useState(leerCarritoGuardado)
  const [carritoAbierto, setCarritoAbierto] = useState(false)
  const [cargando, setCargando] = useState(true)
  const [enviando, setEnviando] = useState(false)
  const [error, setError] = useState("")

  const cargarProductos = useCallback(async () => {
    setCargando(true)
    setError("")

    try {
      const respuesta = await fetch(`${API_URL}/productos`)
      const datos = await leerRespuestaJson(respuesta)

      if (!respuesta.ok) {
        throw new Error(datos.mensaje || "No se pudo cargar el catálogo")
      }
      if (!Array.isArray(datos.productos)) {
        throw new Error("El catálogo recibido no tiene un formato válido")
      }

      setProductos(
        datos.productos.map((producto) => ({
          ...producto,
          id: Number(producto.id),
          precio: Number(producto.precio),
          precioVisible: Number(producto.precio),
          stock: Number(producto.stock),
        }))
      )
    } catch (errorCarga) {
      setError(errorCarga.message || "No fue posible conectar con el servidor")
    } finally {
      setCargando(false)
    }
  }, [])

  useEffect(() => {
    cargarProductos()
  }, [cargarProductos])

  useEffect(() => {
    const clave = obtenerClaveCarrito()
    localStorage.setItem(clave, JSON.stringify(carrito))
    if (clave !== CARRITO_STORAGE_KEY) {
      localStorage.removeItem(CARRITO_STORAGE_KEY)
    }
  }, [carrito])

  const productosPorId = useMemo(
    () => new Map(productos.map((producto) => [producto.id, producto])),
    [productos]
  )
  const categoriasProductos = useMemo(() => {
    const grupos = new Map()
    productos.forEach((producto) => {
      const nombre = producto.categoria || "Sin categoría"
      if (!grupos.has(nombre)) grupos.set(nombre, [])
      grupos.get(nombre).push(producto)
    })
    return [...grupos].map(([nombre, productosCategoria], indice) => ({
      id: `catalogo-categoria-${indice + 1}`,
      nombre,
      productos: productosCategoria,
    }))
  }, [productos])

  const articulosCarrito = carrito.map((item) => ({
    ...item,
    producto: productosPorId.get(item.id) || null,
    imagen: obtenerImagenProducto(productosPorId.get(item.id)?.nombre),
  }))
  const cantidadTotal = carrito.reduce((total, item) => total + item.cantidad, 0)
  const valorTotal = articulosCarrito.reduce(
    (total, item) =>
      item.producto
        ? total + item.producto.precio * item.cantidad
        : total,
    0
  )

  const agregarAlCarrito = async (producto) => {
    const existente = carrito.find((item) => item.id === producto.id)

    if (!existente && carrito.length >= 50) {
      await Swal.fire({
        icon: "warning",
        title: "Límite de productos",
        text: "Un pedido puede incluir hasta 50 productos diferentes.",
        confirmButtonColor: "#d4af37",
      })
      return
    }

    if (existente && existente.cantidad >= producto.stock) {
      await Swal.fire({
        icon: "info",
        title: "Límite de unidades",
        text: `Solo hay ${producto.stock} unidades disponibles de ${producto.nombre}.`,
        confirmButtonColor: "#d4af37",
      })
      return
    }

    setCarrito((actual) => {
      const itemExistente = actual.find((item) => item.id === producto.id)
      if (itemExistente) {
        return actual.map((item) =>
          item.id === producto.id
            ? { ...item, cantidad: Math.min(item.cantidad + 1, producto.stock) }
            : item
        )
      }
      return [...actual, { id: producto.id, cantidad: 1 }]
    })
  }

  const cambiarCantidad = (id, cantidadSolicitada) => {
    const producto = productosPorId.get(id)
    const cantidad = Number(cantidadSolicitada)
    if (
      !producto ||
      !Number.isSafeInteger(cantidad) ||
      cantidad < 1 ||
      cantidad > producto.stock
    ) {
      return
    }

    setCarrito((actual) =>
      actual.map((item) =>
        item.id === id ? { ...item, cantidad } : item
      )
    )
  }

  const quitarDelCarrito = (id) => {
    setCarrito((actual) => actual.filter((item) => item.id !== id))
  }

  const confirmarPedido = async () => {
    if (carrito.length === 0 || enviando) return

    const token = localStorage.getItem("tokenCYO")
    const rol = localStorage.getItem("usuarioCYO")
    if (!token || rol !== "cliente") {
      const requiereSesion = !token
      const resultado = await Swal.fire({
        icon: "info",
        title: requiereSesion ? "Inicia sesión para comprar" : "Acceso de cliente requerido",
        text: requiereSesion
          ? "El carrito se conservará. Inicia sesión con una cuenta Cliente para confirmar el pedido."
          : "Solo una cuenta con rol Cliente puede confirmar pedidos.",
        showCancelButton: requiereSesion,
        confirmButtonText: requiereSesion ? "Iniciar sesión" : "Entendido",
        cancelButtonText: "Ahora no",
        confirmButtonColor: "#d4af37",
        background: "#1a1a1a",
        color: "#ffffff",
      })
      if (requiereSesion && resultado.isConfirmed) onRequestLogin?.()
      return
    }

    const productosPedido = carrito.map((item) => {
      const producto = productosPorId.get(item.id)
      return {
        id: item.id,
        cantidad: item.cantidad,
        disponible: Boolean(producto && item.cantidad <= producto.stock),
      }
    })
    if (productosPedido.some((item) => !item.disponible)) {
      await Swal.fire({
        icon: "warning",
        title: "Actualiza tu carrito",
        text: "Hay productos que ya no están disponibles o superan el stock actual. Elimínalos o ajusta sus cantidades antes de continuar.",
        confirmButtonColor: "#d4af37",
        background: "#1a1a1a",
        color: "#ffffff",
      })
      return
    }

    const confirmacion = await Swal.fire({
      icon: "question",
      title: "¿Confirmar pedido?",
      text: `${cantidadTotal} unidades · Total estimado ${formatoDinero(valorTotal)}. El valor final se calculará con los precios vigentes en la base de datos.`,
      showCancelButton: true,
      confirmButtonText: "Confirmar compra",
      cancelButtonText: "Seguir comprando",
      confirmButtonColor: "#d4af37",
      background: "#1a1a1a",
      color: "#ffffff",
    })
    if (!confirmacion.isConfirmed) return

    setEnviando(true)
    try {
      const respuesta = await fetch(`${API_URL}/pedidos`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          productos: productosPedido.map(({ id, cantidad }) => ({ id, cantidad })),
        }),
      })
      const datos = await leerRespuestaJson(respuesta)

      if (!respuesta.ok) {
        throw new Error(datos.mensaje || "No se pudo registrar el pedido")
      }

      setCarrito([])
      setCarritoAbierto(false)
      void cargarProductos()

      await Swal.fire({
        icon: "success",
        title: "¡Pedido registrado!",
        text: `Tu pedido #${datos.pedido.numeroOrden} quedó pendiente. Total: ${formatoDinero(datos.pedido.total)}.`,
        confirmButtonColor: "#d4af37",
        background: "#1a1a1a",
        color: "#ffffff",
      })
    } catch (errorPedido) {
      await Swal.fire({
        icon: "error",
        title: "No se pudo registrar el pedido",
        text: errorPedido.message || "No fue posible conectar con el servidor",
        confirmButtonColor: "#d4af37",
        background: "#1a1a1a",
        color: "#ffffff",
      })
    } finally {
      setEnviando(false)
    }
  }

  const Contenedor = standalone ? "main" : "div"

  return (
    <Contenedor
      className={standalone ? "productos-page productos-page--standalone cc-catalog" : "cc-catalog cc-catalog--dashboard"}
      id={standalone ? "categorias" : undefined}
    >
      {standalone ? (
        <section className="productos-intro" aria-labelledby="productos-titulo">
          <div className="productos-intro__ornament" aria-hidden="true" />
          <p className="productos-eyebrow">C.Y.O DISTRIBUCIONES</p>
          <h1 id="productos-titulo">Nuestro catálogo</h1>
          <p className="productos-intro__text">
            Productos disponibles consultados desde nuestro catálogo actual.
          </p>
        </section>
      ) : (
        <h2 className="text-warning mb-3">Catálogo de Productos</h2>
      )}

      <div className="productos-cart-toolbar">
        <button
          type="button"
          className="productos-cart-toggle"
          aria-expanded={carritoAbierto}
          aria-controls="productos-cart-panel"
          onClick={() => setCarritoAbierto((abierto) => !abierto)}
        >
          <span aria-hidden="true">🛒</span>
          Mi carrito
          <span className="productos-cart-count" aria-live="polite">
            {cantidadTotal}
          </span>
        </button>
      </div>

      {carritoAbierto && (
        <aside
          id="productos-cart-panel"
          className="productos-cart-panel"
          aria-label="Carrito de compras"
        >
          <div className="productos-cart-heading">
            <div>
              <p className="productos-eyebrow">Tu selección</p>
              <h2>Carrito de compras</h2>
            </div>
            <button
              type="button"
              className="productos-cart-close"
              aria-label="Cerrar carrito"
              onClick={() => setCarritoAbierto(false)}
            >
              ×
            </button>
          </div>

          {articulosCarrito.length === 0 ? (
            <p className="productos-cart-empty">Aún no has agregado productos.</p>
          ) : (
            <>
              <ul className="productos-cart-items">
                {articulosCarrito.map((item) => (
                  <li className="productos-cart-item" key={item.id}>
                    {item.imagen ? (
                      <img
                        className="cc-cart-image"
                        src={item.imagen}
                        alt={item.producto?.nombre || `Producto ${item.id}`}
                      />
                    ) : (
                      <div className="cc-cart-image cc-cart-image--missing">
                        Imagen pendiente
                      </div>
                    )}
                    <div className="productos-cart-item__details">
                      <strong>
                        Código {item.id} · {item.producto?.nombre || "Producto no disponible"}
                      </strong>
                      <span>
                        Unitario: {item.producto ? formatoDinero(item.producto.precio) : "—"}
                        {" · "}
                        Subtotal: {item.producto
                          ? formatoDinero(item.producto.precio * item.cantidad)
                          : "—"}
                      </span>
                    </div>
                    <div className="productos-cart-item__actions">
                      <button
                        type="button"
                        aria-label={`Quitar una unidad de ${item.producto?.nombre || `producto ${item.id}`}`}
                        disabled={!item.producto || item.cantidad <= 1}
                        onClick={() => cambiarCantidad(item.id, item.cantidad - 1)}
                      >
                        −
                      </button>
                      <input
                        type="number"
                        min="1"
                        max={item.producto?.stock || item.cantidad}
                        step="1"
                        aria-label={`Cantidad de ${item.producto?.nombre || `producto ${item.id}`}`}
                        value={item.cantidad}
                        disabled={!item.producto}
                        onChange={(event) => cambiarCantidad(item.id, event.target.value)}
                      />
                      <button
                        type="button"
                        aria-label={`Agregar una unidad de ${item.producto?.nombre || `producto ${item.id}`}`}
                        disabled={!item.producto || item.cantidad >= item.producto.stock}
                        onClick={() => cambiarCantidad(item.id, item.cantidad + 1)}
                      >
                        +
                      </button>
                      <button
                        type="button"
                        className="productos-cart-remove"
                        onClick={() => quitarDelCarrito(item.id)}
                      >
                        Quitar
                      </button>
                    </div>
                  </li>
                ))}
              </ul>

              <div className="productos-cart-total">
                <span>Total estimado</span>
                <strong>{formatoDinero(valorTotal)}</strong>
              </div>
              <button
                type="button"
                className="productos-cart-submit"
                disabled={enviando || cargando}
                onClick={confirmarPedido}
              >
                {enviando ? "Registrando pedido..." : "Confirmar pedido"}
              </button>
            </>
          )}
        </aside>
      )}

      {cargando && <p className="cc-muted">Cargando catálogo...</p>}
      {error && (
        <div className="cc-error" role="alert">
          {error}
          <button type="button" className="cc-retry" onClick={cargarProductos}>
            Reintentar
          </button>
        </div>
      )}
      {!cargando && !error && productos.length === 0 && (
        <p className="cc-muted">No hay productos disponibles en este momento.</p>
      )}

      {!cargando && productos.length > 0 && (
        <>
          <nav className="productos-categorias" aria-label="Categorías de productos">
            {categoriasProductos.map((categoria) => (
              <a key={categoria.id} href={`#${categoria.id}`}>
                {categoria.nombre}
              </a>
            ))}
          </nav>
          <div className="productos-categorias-lista">
            {categoriasProductos.map((categoria) => (
              <section
                className="productos-categoria"
                id={categoria.id}
                key={categoria.id}
                aria-labelledby={`${categoria.id}-titulo`}
              >
                <header className="productos-categoria__header">
                  <div>
                    <p className="productos-categoria__eyebrow">
                      Catálogo conectado a MySQL
                    </p>
                    <h2 id={`${categoria.id}-titulo`}>{categoria.nombre}</h2>
                  </div>
                  <span className="productos-categoria__count">
                    {categoria.productos.length} productos
                  </span>
                </header>

                <div className="productos-grid">
                  {categoria.productos.map((producto, index) => {
                    const imagen = obtenerImagenProducto(producto.nombre)
                    return (
                      <article
                        className="producto-tile"
                        key={producto.id}
                        style={{ "--tile-index": index }}
                      >
                        <div className="producto-tile__image">
                          {imagen ? (
                            <img
                              src={imagen}
                              alt={producto.nombre}
                              loading="lazy"
                            />
                          ) : (
                            <div
                              className="cc-product-image-missing"
                              role="img"
                              aria-label={`No hay imagen disponible para ${producto.nombre}`}
                            >
                              <span aria-hidden="true">📦</span>
                              <small>Imagen pendiente</small>
                            </div>
                          )}
                          <span className="producto-tile__category">
                            {categoria.nombre}
                          </span>
                        </div>
                        <div className="producto-tile__content">
                          <span className="cc-product-code">
                            Código {producto.id}
                          </span>
                          <h3>{producto.nombre}</h3>
                          <p className="producto-tile__price">
                            {formatoDinero(producto.precioVisible)}
                          </p>
                          <p className="cc-stock">Stock: {producto.stock}</p>
                          <button
                            type="button"
                            className="producto-tile__add"
                            onClick={() => agregarAlCarrito(producto)}
                          >
                            Agregar al carrito
                          </button>
                        </div>
                      </article>
                    )
                  })}
                </div>
              </section>
            ))}
          </div>
        </>
      )}
    </Contenedor>
  )
}

export default CatalogoCliente