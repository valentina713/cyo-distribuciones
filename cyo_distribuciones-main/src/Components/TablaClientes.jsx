import { useCallback, useEffect, useState } from "react"

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3000/api"

function TablaClientes() {
  const [clientes, setClientes] = useState([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState("")

  const cargarClientes = useCallback(async () => {
    setCargando(true)
    setError("")

    try {
      const respuesta = await fetch(`${API_URL}/clientes`, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem("tokenCYO")}`,
        },
      })
      const tipoContenido = respuesta.headers.get("content-type") || ""
      if (!tipoContenido.includes("application/json")) {
        throw new Error("El servidor no respondió en formato JSON. Verifica que el backend esté ejecutándose.")
      }

      const datos = await respuesta.json()
      if (!respuesta.ok) {
        throw new Error(datos.mensaje || "No se pudieron cargar los clientes")
      }
      if (!Array.isArray(datos.clientes)) {
        throw new Error("La respuesta de clientes no tiene un formato válido")
      }

      setClientes(datos.clientes)
    } catch (errorCarga) {
      setClientes([])
      setError(errorCarga.message || "No fue posible conectar con el servidor")
    } finally {
      setCargando(false)
    }
  }, [])

  useEffect(() => {
    cargarClientes()
  }, [cargarClientes])

  const formatoFecha = (fecha) => {
    if (!fecha) return "—"
    const [año, mes, dia] = String(fecha).slice(0, 10).split("-").map(Number)
    return new Date(año, mes - 1, dia).toLocaleDateString("es-CO")
  }

  return (
    <section className="hp-panel hp-admin-panel">
      <div className="hp-panel-header">
        <div>
          <p className="hp-eyebrow">DIRECTORIO</p>
          <h2>Clientes</h2>
          <p>Información de contacto consultada desde la base de datos</p>
        </div>
        <button
          type="button"
          className="hp-admin-primary-button"
          onClick={cargarClientes}
          disabled={cargando}
        >
          {cargando ? "Actualizando..." : "Actualizar"}
        </button>
      </div>
      {error && <div className="hp-pedidos-error" role="alert">{error}</div>}
      <div className="hp-table-wrap mt-3">
        <table className="hp-table">
          <thead>
            <tr>
              <th>Documento</th>
              <th>Nombre</th>
              <th>Correo</th>
              <th>Teléfono</th>
              <th>Fecha de nacimiento</th>
              <th>Dirección</th>
            </tr>
          </thead>
          <tbody>
            {cargando && clientes.length === 0 && (
              <tr><td colSpan="6" className="text-center text-muted">Cargando clientes...</td></tr>
            )}
            {!cargando && !error && clientes.length === 0 && (
              <tr><td colSpan="6" className="text-center text-muted">No hay clientes registrados</td></tr>
            )}
            {clientes.map((cliente) => (
              <tr key={cliente.id}>
                <td>{cliente.documento || "—"}</td>
                <td>{cliente.nombre}</td>
                <td>{cliente.correo}</td>
                <td>{cliente.telefono || "—"}</td>
                <td>{formatoFecha(cliente.fechaNacimiento)}</td>
                <td>{cliente.direccion || "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}

export default TablaClientes
