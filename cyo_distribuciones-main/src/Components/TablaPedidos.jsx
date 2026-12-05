import { useCallback, useEffect, useState } from "react"
import Swal from "sweetalert2"

const ESTADOS = [
  "Pendiente",
  "Aprobado",
  "En preparación",
  "Entregado",
  "Cancelado",
]

const CLASES_ESTADO = {
  Pendiente: "pending",
  Aprobado: "approved",
  "En preparación": "preparing",
  Entregado: "confirmed",
  Cancelado: "cancelled",
}

function TablaPedidos() {
  const [pedidos, setPedidos] = useState([])
  const [pedidoDetalle, setPedidoDetalle] = useState(null)
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState("")

  const cargarPedidos = useCallback(async () => {
    setCargando(true)
    setError("")

    try {
      const respuesta = await fetch("http://localhost:3000/api/pedidos", {
        headers: {
          Authorization: `Bearer ${localStorage.getItem("tokenCYO")}`,
        },
      })
      const datos = await respuesta.json()

      if (!respuesta.ok) {
        throw new Error(datos.mensaje || "No se pudieron cargar los pedidos")
      }

      setPedidos(datos.pedidos)
    } catch (errorCarga) {
      setError(errorCarga.message || "No fue posible conectar con el servidor")
    } finally {
      setCargando(false)
    }
  }, [])

  useEffect(() => {
    cargarPedidos()
  }, [cargarPedidos])

  const verDetalle = async (numeroOrden) => {
    try {
      const respuesta = await fetch(
        `http://localhost:3000/api/pedidos/${encodeURIComponent(numeroOrden)}`,
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("tokenCYO")}`,
          },
        }
      )
      const datos = await respuesta.json()

      if (!respuesta.ok) {
        throw new Error(datos.mensaje || "No se pudo consultar el pedido")
      }

      setPedidoDetalle(datos.pedido)
    } catch (errorDetalle) {
      await Swal.fire({
        icon: "error",
        title: "No se pudo cargar el detalle",
        text: errorDetalle.message,
        confirmButtonColor: "#d4af37",
      })
    }
  }

  const cambiarEstado = async (numeroOrden, estado) => {
    try {
      const respuesta = await fetch(
        `http://localhost:3000/api/pedidos/${encodeURIComponent(numeroOrden)}/estado`,
        {
          method: "PATCH",
          headers: {
            Authorization: `Bearer ${localStorage.getItem("tokenCYO")}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ estado }),
        }
      )
      const datos = await respuesta.json()

      if (!respuesta.ok) {
        throw new Error(datos.mensaje || "No se pudo actualizar el estado")
      }

      setPedidos((actuales) =>
        actuales.map((pedido) =>
          pedido.numeroOrden === numeroOrden
            ? { ...pedido, estado }
            : pedido
        )
      )
      setPedidoDetalle((actual) =>
        actual?.numeroOrden === numeroOrden
          ? { ...actual, estado }
          : actual
      )

      await Swal.fire({
        icon: "success",
        title: "Estado actualizado",
        text: `El pedido ahora está ${estado.toLowerCase()}.`,
        confirmButtonColor: "#d4af37",
      })
      await cargarPedidos()
    } catch (errorCambio) {
      await Swal.fire({
        icon: "error",
        title: "No se pudo actualizar",
        text: errorCambio.message,
        confirmButtonColor: "#d4af37",
      })
    }
  }

  const formatoFecha = (fecha) => {
    if (!fecha) return "—"
    const [year, month, day] = String(fecha).slice(0, 10).split("-").map(Number)
    return new Date(year, month - 1, day).toLocaleDateString("es-CO")
  }

  const formatoDinero = (valor) =>
    `$${Number(valor || 0).toLocaleString("es-CO", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`

  const cantidadTotal = (productos) =>
    productos.reduce((total, producto) => total + Number(producto.cantidad), 0)

  return (
    <section className="hp-panel hp-admin-panel">
      <div className="hp-panel-header hp-orders-heading">
        <div>
          <p className="hp-eyebrow">OPERACIÓN</p>
          <h2>Pedidos de Clientes</h2>
          <p>Consulta los pedidos y actualiza sus estados</p>
        </div>
        <button
          type="button"
          className="hp-admin-primary-button"
          onClick={cargarPedidos}
          disabled={cargando}
        >
          {cargando ? "Actualizando..." : "Actualizar"}
        </button>
      </div>

      {error && <div className="hp-pedidos-error" role="alert">{error}</div>}

      <div className="hp-table-wrap mt-3">
        <table className="hp-table hp-admin-orders">
          <thead>
            <tr>
              <th>Número</th>
              <th>Cliente</th>
              <th>Productos</th>
              <th>Unidades</th>
              <th>Total</th>
              <th>Fecha</th>
              <th>Estado</th>
              <th>Detalle</th>
            </tr>
          </thead>
          <tbody>
            {cargando && pedidos.length === 0 && (
              <tr><td colSpan="8" className="text-center text-muted">Cargando pedidos...</td></tr>
            )}
            {!cargando && pedidos.length === 0 && (
              <tr><td colSpan="8" className="text-center text-muted">No hay pedidos registrados</td></tr>
            )}
            {pedidos.map((pedido) => (
              <tr key={pedido.numeroOrden}>
                <td>#{pedido.numeroOrden}</td>
                <td>
                  <strong>{pedido.cliente}</strong>
                  <small className="hp-order-email">{pedido.correo}</small>
                </td>
                <td>
                  {pedido.productos.map((producto) => (
                    <span className="hp-order-product-line" key={producto.productoId}>
                      Código {producto.productoId} · {producto.producto} × {producto.cantidad}
                    </span>
                  ))}
                </td>
                <td>{cantidadTotal(pedido.productos)}</td>
                <td>{formatoDinero(pedido.total)}</td>
                <td>{formatoFecha(pedido.fecha)}</td>
                <td>
                  <select
                    className={`hp-pedido-status hp-pedido-status--${CLASES_ESTADO[pedido.estado] || "pending"}`}
                    value={pedido.estado}
                    onChange={(event) =>
                      cambiarEstado(pedido.numeroOrden, event.target.value)
                    }
                    aria-label={`Cambiar estado del pedido ${pedido.numeroOrden}`}
                  >
                    {ESTADOS.map((estado) => (
                      <option key={estado} value={estado}>{estado}</option>
                    ))}
                  </select>
                </td>
                <td>
                  <button
                    type="button"
                    className="hp-admin-icon-button hp-order-detail-button"
                    onClick={() => verDetalle(pedido.numeroOrden)}
                  >
                    Ver
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {pedidoDetalle && (
        <div
          className="hp-pedido-modal-backdrop"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setPedidoDetalle(null)
          }}
        >
          <section
            className="hp-pedido-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="pedido-detalle-titulo"
          >
            <button
              type="button"
              className="hp-pedido-modal-close"
              onClick={() => setPedidoDetalle(null)}
              aria-label="Cerrar detalle"
            >
              ×
            </button>
            <p className="hp-eyebrow">DETALLE DEL PEDIDO</p>
            <h3 id="pedido-detalle-titulo">#{pedidoDetalle.numeroOrden}</h3>

            <div className="hp-pedido-client-info">
              <div><span>Cliente</span><strong>{pedidoDetalle.cliente}</strong></div>
              <div><span>Correo</span><strong>{pedidoDetalle.correo}</strong></div>
              <div><span>Teléfono</span><strong>{pedidoDetalle.telefono || "—"}</strong></div>
              <div><span>Fecha</span><strong>{formatoFecha(pedidoDetalle.fecha)}</strong></div>
            </div>

            <div className="hp-pedido-products">
              {pedidoDetalle.productos.map((producto) => (
                <div className="hp-pedido-product" key={producto.productoId}>
                  <div>
                    <strong>{producto.producto}</strong>
                    <span>
                      Código {producto.productoId} · {producto.cantidad} × {formatoDinero(producto.precio)}
                    </span>
                  </div>
                  <strong>{formatoDinero(producto.subtotal)}</strong>
                </div>
              ))}
            </div>

            <div className="hp-pedido-detail-footer">
              <label>
                <span>Estado</span>
                <select
                  className={`hp-pedido-status hp-pedido-status--${CLASES_ESTADO[pedidoDetalle.estado] || "pending"}`}
                  value={pedidoDetalle.estado}
                  onChange={(event) =>
                    cambiarEstado(pedidoDetalle.numeroOrden, event.target.value)
                  }
                >
                  {ESTADOS.map((estado) => (
                    <option key={estado} value={estado}>{estado}</option>
                  ))}
                </select>
              </label>
              <div className="hp-pedido-total">
                <span>Total</span>
                <strong>{formatoDinero(pedidoDetalle.total)}</strong>
              </div>
            </div>
          </section>
        </div>
      )}
    </section>
  )
}

export default TablaPedidos
