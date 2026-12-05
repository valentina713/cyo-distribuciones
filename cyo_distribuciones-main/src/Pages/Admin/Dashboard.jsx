import { useState, useEffect, useCallback } from "react"
import Swal from "sweetalert2"
import Sidebar from "../../Components/Sidebar"
import "./Dashboard.css"

import TablaCervezas from "../../Components/TablaCervezas"
import TablaPedidos from "../../Components/TablaPedidos"
import TablaClientes from "../../Components/TablaClientes"

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3000/api"
const secciones = ["Resumen", "Productos", "Pedidos", "Clientes"]

function Dashboard({ onLogout }) {
  const [seccion, setSeccion] = useState("Resumen")
  const [productos, setProductos] = useState([])
  const [pedidos, setPedidos] = useState([])
  const [clientes, setClientes] = useState([])
  const [errorResumen, setErrorResumen] = useState("")
  const [cargandoResumen, setCargandoResumen] = useState(true)

  const cargarDatos = useCallback(async () => {
    setCargandoResumen(true)
    setErrorResumen("")

    const opciones = {
      headers: {
        Authorization: `Bearer ${localStorage.getItem("tokenCYO")}`
      }
    }

    try {
      const [respuestaProductos, respuestaPedidos, respuestaClientes] = await Promise.all([
        fetch(`${API_URL}/productos/admin`, opciones),
        fetch(`${API_URL}/pedidos`, opciones),
        fetch(`${API_URL}/clientes`, opciones)
      ])

      const [datosProductos, datosPedidos, datosClientes] = await Promise.all([
        respuestaProductos.json(),
        respuestaPedidos.json(),
        respuestaClientes.json()
      ])

      const respuestas = [
        [respuestaProductos, datosProductos],
        [respuestaPedidos, datosPedidos],
        [respuestaClientes, datosClientes]
      ]
      const respuestaFallida = respuestas.find(([respuesta]) => !respuesta.ok)
      if (respuestaFallida) {
        throw new Error(respuestaFallida[1].mensaje || "No se pudo consultar el resumen de administración")
      }

      if (
        !Array.isArray(datosProductos.productos) ||
        !Array.isArray(datosPedidos.pedidos) ||
        !Array.isArray(datosClientes.clientes)
      ) {
        throw new Error("El servidor devolvió información incompleta para el resumen")
      }

      setProductos(datosProductos.productos)
      setPedidos(datosPedidos.pedidos)
      setClientes(datosClientes.clientes)
    } catch (error) {
      setProductos([])
      setPedidos([])
      setClientes([])
      setErrorResumen(error.message || "No fue posible conectar con el servidor")
    } finally {
      setCargandoResumen(false)
    }
  }, [])

  useEffect(() => {
    cargarDatos()
  }, [cargarDatos, seccion])

  const confirmarSalida = () => {
    Swal.fire({
      title: "¿Cerrar sesión?",
      text: "Regresarás a la página principal",
      icon: "question",
      showCancelButton: true,
      confirmButtonText: "Sí, salir",
      cancelButtonText: "Cancelar",
      confirmButtonColor: "#b45309",
    }).then((resultado) => {
      if (resultado.isConfirmed) onLogout()
    })
  }

  const pendientes = pedidos.filter((pedido) => pedido.estado === "Pendiente").length
  const entregados = pedidos.filter((pedido) => pedido.estado === "Entregado").length
  const stockTotal = productos.reduce((total, producto) => total + Number(producto.stock || 0), 0)

  return (
    <div className="hp-dashboard hp-dashboard--admin">
      <Sidebar
        titulo="Administración"
        opciones={secciones}
        seccion={seccion}
        cambiarSeccion={setSeccion}
        cerrarSesion={confirmarSalida}
      />

      <main className="hp-main">
        <header className="hp-header">
          <div>
            <p className="hp-eyebrow">PANEL ADMINISTRATIVO</p>
            <h1>
              {seccion === "Resumen" ? "Bienvenido a la Distribuidora" : seccion}
            </h1>
            <p className="hp-subtitle">
              {seccion === "Resumen"
                ? "Resumen general de la operación"
                : "Consulta y gestión del catálogo y pedidos"}
            </p>
          </div>
          <div className="hp-user">
            <span className="hp-avatar">A</span>
            <span>Administrador</span>
          </div>
        </header>

        {seccion === "Resumen" && (
          <>
            {errorResumen && (
              <div className="hp-pedidos-error" role="alert">
                {errorResumen}
                <button type="button" className="hp-catalog-retry" onClick={cargarDatos}>
                  Reintentar
                </button>
              </div>
            )}

            <section className="hp-stats">
              {[
                { titulo: "Productos", valor: productos.length, icono: "📦" },
                { titulo: "Pedidos", valor: pedidos.length, icono: "🧾" },
                { titulo: "Pendientes", valor: pendientes, icono: "⏳" },
                { titulo: "Entregados", valor: entregados, icono: "✔️" },
                { titulo: "Stock total", valor: stockTotal, icono: "📦" },
                { titulo: "Clientes", valor: clientes.length, icono: "👤" },
              ].map((dato) => (
                <article className="hp-stat" key={dato.titulo}>
                  <div className="hp-stat-top">
                    <span>{dato.titulo}</span>
                    <span className="hp-stat-icon">{dato.icono}</span>
                  </div>
                  <strong>{cargandoResumen ? "…" : dato.valor.toLocaleString("es-CO")}</strong>
                </article>
              ))}
            </section>

            <section className="hp-panel hp-admin-panel">
              <div className="hp-panel-header">
                <div>
                  <p className="hp-eyebrow">ACTIVIDAD</p>
                  <h2>Pedidos recientes</h2>
                  <p>Últimos movimientos de la distribuidora</p>
                </div>
                <button
                  type="button"
                  className="hp-admin-primary-button"
                  onClick={cargarDatos}
                  disabled={cargandoResumen}
                >
                  {cargandoResumen ? "Actualizando..." : "Actualizar"}
                </button>
              </div>
              <div className="hp-table-wrap">
                <table className="hp-table">
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>Cliente</th>
                      <th>Productos</th>
                      <th>Cantidad</th>
                      <th>Total</th>
                      <th>Estado</th>
                    </tr>
                  </thead>
                  <tbody>
                    {cargandoResumen && (
                      <tr>
                        <td colSpan="6" className="text-center text-muted py-3">Cargando pedidos...</td>
                      </tr>
                    )}
                    {!cargandoResumen && pedidos.length === 0 && (
                      <tr>
                        <td colSpan="6" className="text-center text-muted py-3">Aún no hay pedidos registrados</td>
                      </tr>
                    )}
                    {!cargandoResumen && pedidos.slice(0, 5).map((pedido) => (
                      <tr key={pedido.numeroOrden}>
                        <td>{pedido.numeroOrden}</td>
                        <td>{pedido.cliente || "Cliente no disponible"}</td>
                        <td>{pedido.productos.map((producto) => producto.producto).join(", ")}</td>
                        <td>{pedido.productos.reduce((total, producto) => total + Number(producto.cantidad), 0)}</td>
                        <td>${Number(pedido.total || 0).toLocaleString("es-CO")}</td>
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
            </section>
          </>
        )}

        {seccion === "Productos" && <TablaCervezas />}
        {seccion === "Pedidos" && <TablaPedidos />}
        {seccion === "Clientes" && <TablaClientes />}

        <footer className="hp-footer">
          Distribuidora C.Y.O · Proyecto React
        </footer>
      </main>
    </div>
  )
}

export default Dashboard
