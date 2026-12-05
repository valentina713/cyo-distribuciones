import { useCallback, useEffect, useState } from "react"

function MisPedidos() {
  const [pedidos, setPedidos] = useState([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState("")

  const cargarPedidos = useCallback(async () => {
    setCargando(true)
    setError("")

    try {
      const respuesta = await fetch(
        "http://localhost:3000/api/pedidos/mis-pedidos",
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("tokenCYO")}`,
          },
        }
      )
      const datos = await respuesta.json()

      if (!respuesta.ok) {
        throw new Error(datos.mensaje || "No se pudieron cargar tus pedidos")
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

  const formatoFecha = (fecha) => {
    if (!fecha) return "—"
    const isoDate = String(fecha).slice(0, 10)
    const [year, month, day] = isoDate.split("-").map(Number)
    return new Date(year, month - 1, day).toLocaleDateString("es-CO")
  }

  const formatoDinero = (valor) =>
    `$${Number(valor || 0).toLocaleString("es-CO", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`

  return (
    <div>
      <div className="hp-orders-heading">
        <h2 className="text-warning mb-4">Mis Pedidos</h2>
        <button
          type="button"
          className="hp-admin-primary-button"
          onClick={cargarPedidos}
          disabled={cargando}
        >
          {cargando ? "Actualizando..." : "Actualizar"}
        </button>
      </div>

      {error && (
        <div className="hp-pedidos-error" role="alert">
          {error}
        </div>
      )}

      {cargando && pedidos.length === 0 ? (
        <p className="text-muted">Cargando tus pedidos...</p>
      ) : pedidos.length === 0 ? (
        <p className="text-muted">Aún no has realizado ningún pedido.</p>
      ) : (
        <div className="hp-table-wrap">
          <table className="hp-table hp-customer-orders">
            <thead>
              <tr>
                <th>Número</th>
                <th>Productos y cantidades</th>
                <th>Fecha</th>
                <th>Total</th>
                <th>Estado</th>
              </tr>
            </thead>
            <tbody>
              {pedidos.map((pedido) => (
                <tr key={pedido.numeroOrden}>
                  <td>#{pedido.numeroOrden}</td>
                  <td>
                    <ul className="hp-order-products">
                      {pedido.productos.map((producto) => (
                        <li key={producto.productoId}>
                          <strong>{producto.producto} × {producto.cantidad}</strong>
                          <small>
                            Código {producto.productoId} · {formatoDinero(producto.precio)} c/u · Subtotal {formatoDinero(producto.subtotal)}
                          </small>
                        </li>
                      ))}
                    </ul>
                  </td>
                  <td>{formatoFecha(pedido.fecha)}</td>
                  <td>{formatoDinero(pedido.total)}</td>
                  <td>
                    <span className={`hp-status ${pedido.estado === "Entregado" ? "confirmed" : "pending"}`}>
                      {pedido.estado}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

export default MisPedidos
