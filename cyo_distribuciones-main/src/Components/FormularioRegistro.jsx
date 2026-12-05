import { useState } from "react"
import Swal from "sweetalert2"

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3000/api"

const obtenerFechaMaximaNacimiento = () => {
  const hoy = new Date()
  const fecha = new Date(hoy.getFullYear() - 18, hoy.getMonth(), hoy.getDate())
  const año = fecha.getFullYear()
  const mes = String(fecha.getMonth() + 1).padStart(2, "0")
  const dia = String(fecha.getDate()).padStart(2, "0")
  return `${año}-${mes}-${dia}`
}

const esMayorDeEdad = (fechaNacimiento) => {
  if (!fechaNacimiento) return false
  const [año, mes, dia] = fechaNacimiento.split("-").map(Number)
  const nacimiento = new Date(año, mes - 1, dia)
  if (
    Number.isNaN(nacimiento.getTime()) ||
    nacimiento.getFullYear() !== año ||
    nacimiento.getMonth() !== mes - 1 ||
    nacimiento.getDate() !== dia
  ) return false

  const hoy = new Date()
  const fechaLimite = new Date(hoy.getFullYear() - 18, hoy.getMonth(), hoy.getDate())
  return nacimiento <= fechaLimite
}

function FormularioRegistro({ alRegistrarseExitosamente }) {
  const [documento, setDocumento] = useState("")
  const [nombre, setNombre] = useState("")
  const [correo, setCorreo] = useState("")
  const [telefono, setTelefono] = useState("")
  const [direccion, setDireccion] = useState("")
  const [fechaNacimiento, setFechaNacimiento] = useState("")
  const [password, setPassword] = useState("")
  const [buscandoUbicacion, setBuscandoUbicacion] = useState(false)

  const usarUbicacionActual = () => {
    if (!navigator.geolocation) {
      Swal.fire("Ubicación no disponible", "Este navegador no permite consultar la ubicación actual.", "warning")
      return
    }

    setBuscandoUbicacion(true)
    navigator.geolocation.getCurrentPosition(
      async ({ coords }) => {
        const { latitude, longitude } = coords
        const coordenadas = `Coordenadas: ${latitude.toFixed(6)}, ${longitude.toFixed(6)}`

        try {
          const consulta = new URL("https://nominatim.openstreetmap.org/reverse")
          consulta.searchParams.set("format", "jsonv2")
          consulta.searchParams.set("lat", String(latitude))
          consulta.searchParams.set("lon", String(longitude))
          consulta.searchParams.set("zoom", "18")
          consulta.searchParams.set("addressdetails", "1")

          const respuesta = await fetch(consulta, {
            headers: { "Accept-Language": "es" }
          })
          if (!respuesta.ok) throw new Error("No se pudo convertir la ubicación en una dirección")

          const resultado = await respuesta.json()
          const partes = resultado.address || {}
          const via = [partes.road, partes.house_number].filter(Boolean).join(" ")
          const barrio = partes.neighbourhood || partes.suburb || partes.quarter
          const ciudad = partes.city || partes.town || partes.village || partes.municipality
          const ubicacion = [via, barrio, ciudad, partes.state].filter(Boolean).join(", ")
          setDireccion((ubicacion || resultado.display_name || coordenadas).slice(0, 150))

          await Swal.fire({
            icon: "success",
            title: "Ubicación agregada",
            text: "Revisa la dirección y complétala si hace falta antes de registrarte.",
            confirmButtonColor: "#d4af37",
            background: "#1a1a1a",
            color: "#ffffff"
          })
        } catch {
          setDireccion(coordenadas)
          await Swal.fire({
            icon: "info",
            title: "Ubicación obtenida",
            text: "No se pudo convertir a una dirección. Se agregaron las coordenadas; puedes escribir tu dirección de entrega en el campo.",
            confirmButtonColor: "#d4af37",
            background: "#1a1a1a",
            color: "#ffffff"
          })
        } finally {
          setBuscandoUbicacion(false)
        }
      },
      (error) => {
        setBuscandoUbicacion(false)
        const mensaje = error.code === 1
          ? "Debes permitir el acceso a la ubicación en tu navegador. También puedes escribir la dirección manualmente."
          : "No fue posible obtener tu ubicación. Puedes escribir la dirección manualmente."
        Swal.fire("No se pudo obtener la ubicación", mensaje, "warning")
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 }
    )
  }

  const registrar = async (evento) => {
    evento.preventDefault()

    if (!esMayorDeEdad(fechaNacimiento)) {
      Swal.fire(
        "Verificación de edad",
        "La fecha de nacimiento debe confirmar que tienes al menos 18 años.",
        "warning"
      )
      return
    }

    if (password.length < 8) {
      Swal.fire("Contraseña incompleta", "La contraseña debe tener al menos 8 caracteres.", "warning")
      return
    }

    try {
      const respuesta = await fetch(`${API_URL}/auth/registro`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          documento: documento.trim(),
          nombre: nombre.trim(),
          correo: correo.trim(),
          direccion: direccion.trim(),
          fechaNacimiento,
          telefono: telefono.trim(),
          contrasena: password
        })
      })

      const resultado = await respuesta.json()

      if (!respuesta.ok) {
        Swal.fire(
          "Error",
          resultado.mensaje || resultado.message || "No se pudo completar el registro.",
          "error"
        )
        return
      }

      Swal.fire({
        icon: "success",
        title: "¡Registro exitoso!",
        text: "Ahora puedes iniciar sesión con tu cuenta.",
        confirmButtonColor: "#d4af37",
        background: "#1a1a1a",
        color: "#ffffff"
      }).then(() => {
        alRegistrarseExitosamente()
      })
    } catch (error) {
      console.error("Error al registrar usuario:", error)
      Swal.fire("Error", "No fue posible conectar con el servidor.", "error")
    }
  }

  return (
    <form onSubmit={registrar}>
      <div className="mb-3">
        <label htmlFor="registro-documento" className="form-label">Documento</label>
        <input
          id="registro-documento"
          type="text"
          className="form-control bg-dark text-white border-secondary"
          placeholder="Número de documento"
          value={documento}
          onChange={(evento) => setDocumento(evento.target.value)}
          maxLength={20}
          autoComplete="off"
          required
        />
      </div>

      <div className="mb-3">
        <label htmlFor="registro-nombre" className="form-label">Nombre completo</label>
        <input
          id="registro-nombre"
          type="text"
          className="form-control bg-dark text-white border-secondary"
          placeholder="Tu nombre completo"
          value={nombre}
          onChange={(evento) => setNombre(evento.target.value)}
          maxLength={100}
          autoComplete="name"
          required
        />
      </div>

      <div className="mb-3">
        <label htmlFor="registro-correo" className="form-label">Correo electrónico</label>
        <input
          id="registro-correo"
          type="email"
          className="form-control bg-dark text-white border-secondary"
          placeholder="correo@ejemplo.com"
          value={correo}
          onChange={(evento) => setCorreo(evento.target.value)}
          maxLength={100}
          autoComplete="email"
          required
        />
      </div>

      <div className="mb-3">
        <label htmlFor="registro-telefono" className="form-label">Teléfono</label>
        <input
          id="registro-telefono"
          type="tel"
          className="form-control bg-dark text-white border-secondary"
          placeholder="Número de teléfono"
          value={telefono}
          onChange={(evento) => setTelefono(evento.target.value)}
          maxLength={20}
          autoComplete="tel"
          required
        />
      </div>

      <div className="mb-3">
        <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-1">
          <label htmlFor="registro-direccion" className="form-label mb-0">Dirección de entrega</label>
          <button
            type="button"
            className="btn btn-sm btn-outline-warning"
            onClick={usarUbicacionActual}
            disabled={buscandoUbicacion}
          >
            {buscandoUbicacion ? "Obteniendo ubicación..." : "⌖ Usar mi ubicación"}
          </button>
        </div>
        <input
          id="registro-direccion"
          type="text"
          className="form-control bg-dark text-white border-secondary"
          placeholder="Escribe tu dirección o usa tu ubicación actual"
          value={direccion}
          onChange={(evento) => setDireccion(evento.target.value)}
          maxLength={150}
          autoComplete="street-address"
          required
        />
        <small className="text-secondary">Puedes usar la ubicación automática y editar el texto libremente. La sugerencia de dirección usa OpenStreetMap.</small>
      </div>

      <div className="mb-3">
        <label htmlFor="registro-fecha-nacimiento" className="form-label">Fecha de nacimiento</label>
        <input
          id="registro-fecha-nacimiento"
          type="date"
          className="form-control bg-dark text-white border-secondary"
          value={fechaNacimiento}
          onChange={(evento) => setFechaNacimiento(evento.target.value)}
          max={obtenerFechaMaximaNacimiento()}
          required
        />
        <small className="text-secondary">Se valida automáticamente que la edad sea de 18 años o más.</small>
      </div>

      <div className="mb-3">
        <label htmlFor="registro-password" className="form-label">Contraseña</label>
        <input
          id="registro-password"
          type="password"
          className="form-control bg-dark text-white border-secondary"
          placeholder="Mínimo 8 caracteres"
          value={password}
          onChange={(evento) => setPassword(evento.target.value)}
          minLength={8}
          autoComplete="new-password"
          required
        />
      </div>

      <button
        type="submit"
        className="btn w-100 fw-bold d-flex justify-content-between align-items-center"
        style={{
          backgroundColor: "#d4af37",
          color: "#000",
          padding: "0.8rem 1.5rem",
          borderRadius: "10px"
        }}
      >
        <span>Crear Cuenta</span>
        <span>→</span>
      </button>
    </form>
  )
}

export default FormularioRegistro
