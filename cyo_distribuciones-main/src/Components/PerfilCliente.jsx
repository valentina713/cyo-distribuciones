import { useCallback, useEffect, useState } from "react"
import Swal from "sweetalert2"

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3000/api"

const fechaMaximaPermitida = () => {
  const hoy = new Date()
  const fecha = new Date(hoy.getFullYear() - 18, hoy.getMonth(), hoy.getDate())
  const año = fecha.getFullYear()
  const mes = String(fecha.getMonth() + 1).padStart(2, "0")
  const dia = String(fecha.getDate()).padStart(2, "0")
  return `${año}-${mes}-${dia}`
}

function PerfilCliente({ email }) {
  const [datos, setDatos] = useState({
    documento: "",
    nombre: "",
    correo: email || "",
    telefono: "",
    direccion: "",
    fechaNacimiento: ""
  })
  const [cargando, setCargando] = useState(true)
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState("")

  const cargarPerfil = useCallback(async () => {
    setCargando(true)
    setError("")

    try {
      const respuesta = await fetch(`${API_URL}/auth/perfil`, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem("tokenCYO")}`
        }
      })
      const resultado = await respuesta.json()

      if (!respuesta.ok) {
        throw new Error(resultado.mensaje || "No se pudo cargar tu perfil")
      }

      const perfil = resultado.perfil
      setDatos({
        documento: perfil.documento || "",
        nombre: perfil.nombre || "",
        correo: perfil.correo || email || "",
        telefono: perfil.telefono || "",
        direccion: perfil.direccion || "",
        fechaNacimiento: perfil.fechaNacimiento || ""
      })
    } catch (errorCarga) {
      setError(errorCarga.message || "No fue posible conectar con el servidor")
    } finally {
      setCargando(false)
    }
  }, [email])

  useEffect(() => {
    cargarPerfil()
  }, [cargarPerfil])

  const manejarCambio = (evento) => {
    const { name, value } = evento.target
    setDatos((actuales) => ({ ...actuales, [name]: value }))
  }

  const guardar = async (evento) => {
    evento.preventDefault()
    setGuardando(true)

    try {
      const respuesta = await fetch(`${API_URL}/auth/perfil`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("tokenCYO")}`
        },
        body: JSON.stringify({
          documento: datos.documento,
          nombre: datos.nombre,
          telefono: datos.telefono,
          direccion: datos.direccion,
          fechaNacimiento: datos.fechaNacimiento
        })
      })
      const resultado = await respuesta.json()

      if (!respuesta.ok) {
        throw new Error(resultado.mensaje || "No se pudieron guardar los datos")
      }

      const perfil = resultado.perfil
      setDatos({
        documento: perfil.documento || "",
        nombre: perfil.nombre || "",
        correo: perfil.correo || email || "",
        telefono: perfil.telefono || "",
        direccion: perfil.direccion || "",
        fechaNacimiento: perfil.fechaNacimiento || ""
      })

      await Swal.fire({
        icon: "success",
        title: "Perfil actualizado",
        text: "Tus datos se guardaron en la base de datos.",
        confirmButtonColor: "#d4af37",
        background: "#1a1a1a",
        color: "#ffffff"
      })
    } catch (errorGuardado) {
      await Swal.fire({
        icon: "error",
        title: "No se pudo guardar",
        text: errorGuardado.message || "No fue posible conectar con el servidor",
        confirmButtonColor: "#d4af37",
        background: "#1a1a1a",
        color: "#ffffff"
      })
    } finally {
      setGuardando(false)
    }
  }

  return (
    <div>
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <h2 className="mb-0 text-warning">Mi Perfil</h2>
        <button
          type="button"
          className="btn btn-outline-warning btn-sm"
          onClick={cargarPerfil}
          disabled={cargando || guardando}
        >
          {cargando ? "Consultando..." : "Actualizar datos"}
        </button>
      </div>

      {error && (
        <div className="alert alert-danger" role="alert">
          {error}
        </div>
      )}

      {cargando ? (
        <p className="text-light">Consultando la información de tu cuenta...</p>
      ) : (
        <form
          onSubmit={guardar}
          className="p-3 rounded"
          style={{ background: "#222", maxWidth: "620px" }}
        >
          <div className="mb-3">
            <label htmlFor="perfil-correo" className="form-label">Correo electrónico (registrado)</label>
            <input
              id="perfil-correo"
              type="email"
              className="form-control bg-dark text-white"
              value={datos.correo}
              readOnly
            />
            <small className="text-secondary">El correo identifica tu cuenta y no se modifica desde este formulario.</small>
          </div>

          <div className="mb-3">
            <label htmlFor="perfil-documento" className="form-label">Documento</label>
            <input
              id="perfil-documento"
              name="documento"
              type="text"
              className="form-control bg-dark text-white"
              value={datos.documento}
              onChange={manejarCambio}
              maxLength={20}
              required
            />
          </div>

          <div className="mb-3">
            <label htmlFor="perfil-nombre" className="form-label">Nombre completo</label>
            <input
              id="perfil-nombre"
              name="nombre"
              type="text"
              className="form-control bg-dark text-white"
              value={datos.nombre}
              onChange={manejarCambio}
              maxLength={100}
              required
            />
          </div>

          <div className="mb-3">
            <label htmlFor="perfil-telefono" className="form-label">Teléfono</label>
            <input
              id="perfil-telefono"
              name="telefono"
              type="tel"
              className="form-control bg-dark text-white"
              value={datos.telefono}
              onChange={manejarCambio}
              maxLength={20}
              required
            />
          </div>

          <div className="mb-3">
            <label htmlFor="perfil-direccion" className="form-label">Dirección de entrega</label>
            <input
              id="perfil-direccion"
              name="direccion"
              type="text"
              className="form-control bg-dark text-white"
              value={datos.direccion}
              onChange={manejarCambio}
              maxLength={150}
              required
            />
          </div>

          <div className="mb-3">
            <label htmlFor="perfil-fecha-nacimiento" className="form-label">Fecha de nacimiento</label>
            <input
              id="perfil-fecha-nacimiento"
              name="fechaNacimiento"
              type="date"
              className="form-control bg-dark text-white"
              value={datos.fechaNacimiento}
              onChange={manejarCambio}
              max={fechaMaximaPermitida()}
              required
            />
            <small className="text-secondary">La fecha debe acreditar que tienes al menos 18 años.</small>
          </div>

          <button type="submit" className="btn btn-warning fw-bold w-100" disabled={guardando}>
            {guardando ? "Guardando..." : "Guardar datos"}
          </button>
        </form>
      )}
    </div>
  )
}

export default PerfilCliente
