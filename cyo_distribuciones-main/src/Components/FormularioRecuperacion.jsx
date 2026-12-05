import { useEffect, useState } from "react"

const API_AUTH = "http://localhost:3000/api/auth"

function FormularioRecuperacion({ onVolver }) {
  const [correo, setCorreo] = useState("")
  const [codigo, setCodigo] = useState("")
  const [contrasena, setContrasena] = useState("")
  const [confirmacion, setConfirmacion] = useState("")
  const [mensaje, setMensaje] = useState("")
  const [error, setError] = useState("")
  const [cargando, setCargando] = useState(false)
  const [pasoCodigo, setPasoCodigo] = useState(false)
  const [completado, setCompletado] = useState(false)
  const [segundosReenvio, setSegundosReenvio] = useState(0)

  useEffect(() => {
    if (segundosReenvio <= 0) return undefined
    const intervalo = window.setInterval(() => {
      setSegundosReenvio((actual) => Math.max(0, actual - 1))
    }, 1000)
    return () => window.clearInterval(intervalo)
  }, [segundosReenvio])

  const solicitarCodigo = async (event) => {
    event?.preventDefault()
    setMensaje("")
    setError("")
    setCargando(true)

    try {
      const respuesta = await fetch(`${API_AUTH}/solicitar-recuperacion`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ correo: correo.trim() }),
      })
      const datos = await respuesta.json()
      if (!respuesta.ok) throw new Error(datos.mensaje || "No se pudo enviar el código")

      setPasoCodigo(true)
      setCodigo("")
      setSegundosReenvio(60)
      setMensaje("Si el correo está registrado y activo, recibirás un código. Revisa también spam o correo no deseado e ingrésalo aquí.")
    } catch (errorSolicitud) {
      setError(errorSolicitud.message || "No fue posible conectar con el servidor")
    } finally {
      setCargando(false)
    }
  }

  const cambiarContrasena = async (event) => {
    event.preventDefault()
    setMensaje("")
    setError("")

    if (!/^\d{6}$/.test(codigo)) {
      setError("El código debe tener exactamente seis dígitos.")
      return
    }
    if (contrasena !== confirmacion) {
      setError("Las contraseñas no coinciden.")
      return
    }
    if (contrasena.length < 8) {
      setError("La contraseña debe tener al menos 8 caracteres.")
      return
    }

    setCargando(true)
    try {
      const respuesta = await fetch(`${API_AUTH}/verificar-codigo`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ correo: correo.trim(), codigo, contrasena }),
      })
      const datos = await respuesta.json()
      if (!respuesta.ok) throw new Error(datos.mensaje || "No se pudo actualizar la contraseña")

      setMensaje(datos.mensaje)
      setCompletado(true)
    } catch (errorCambio) {
      setError(errorCambio.message || "No fue posible conectar con el servidor")
    } finally {
      setCargando(false)
    }
  }

  return (
    <>
      {!pasoCodigo ? (
        <form onSubmit={solicitarCodigo}>
          <div className="mb-4">
            <label htmlFor="recuperacion-correo" className="form-label">
              Correo electrónico registrado
            </label>
            <input
              id="recuperacion-correo"
              type="email"
              autoComplete="email"
              className="form-control"
              placeholder="correo@ejemplo.com"
              value={correo}
              onChange={(event) => setCorreo(event.target.value)}
              maxLength={100}
              required
              disabled={cargando || completado}
            />
          </div>
          <button type="submit" className="btn w-100 fw-bold" disabled={cargando || completado}>
            {cargando ? "Enviando código..." : "Enviar código a mi correo"}
          </button>
        </form>
      ) : (
        <form onSubmit={cambiarContrasena}>
          <div className="mb-3">
            <label htmlFor="recuperacion-codigo" className="form-label">
              Código de seis dígitos
            </label>
            <input
              id="recuperacion-codigo"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              className="form-control"
              placeholder="000000"
              value={codigo}
              onChange={(event) => setCodigo(event.target.value.replace(/\D/g, "").slice(0, 6))}
              pattern="[0-9]{6}"
              maxLength={6}
              required
              disabled={cargando || completado}
            />
            <small className="auth-help-text">El código vence en 10 minutos y solo se puede usar una vez.</small>
          </div>
          <div className="mb-3">
            <label htmlFor="nueva-contrasena" className="form-label">Nueva contraseña</label>
            <input
              id="nueva-contrasena"
              type="password"
              autoComplete="new-password"
              className="form-control"
              value={contrasena}
              onChange={(event) => setContrasena(event.target.value)}
              minLength={8}
              maxLength={128}
              required
              disabled={cargando || completado}
            />
            <small className="auth-help-text">Usa entre 8 y 128 caracteres.</small>
          </div>
          <div className="mb-4">
            <label htmlFor="confirmar-contrasena" className="form-label">Confirmar contraseña</label>
            <input
              id="confirmar-contrasena"
              type="password"
              autoComplete="new-password"
              className="form-control"
              value={confirmacion}
              onChange={(event) => setConfirmacion(event.target.value)}
              minLength={8}
              maxLength={128}
              required
              disabled={cargando || completado}
            />
          </div>
          {!completado && (
            <button type="submit" className="btn w-100 fw-bold" disabled={cargando}>
              {cargando ? "Verificando..." : "Verificar código y cambiar contraseña"}
            </button>
          )}
          {!completado && (
            <button
              type="button"
              className="auth-return-link auth-return-link--button"
              onClick={solicitarCodigo}
              disabled={cargando || segundosReenvio > 0}
            >
              {segundosReenvio > 0
                ? `Reenviar código (${segundosReenvio}s)`
                : "Reenviar código"}
            </button>
          )}
        </form>
      )}

      {mensaje && <p className="auth-feedback auth-feedback--success" role="status">{mensaje}</p>}
      {error && <p className="auth-feedback auth-feedback--error" role="alert">{error}</p>}

      {completado && (
        <button type="button" className="auth-return-link auth-return-link--button" onClick={onVolver || (() => { window.location.href = "/" })}>
          Volver al inicio de sesión
        </button>
      )}
      {!completado && onVolver && (
        <button type="button" className="auth-return-link auth-return-link--button" onClick={onVolver}>
          Volver al inicio de sesión
        </button>
      )}
    </>
  )
}

export default FormularioRecuperacion
