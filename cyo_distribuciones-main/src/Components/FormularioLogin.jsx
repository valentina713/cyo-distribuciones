
import { useState } from "react"
import Swal from "sweetalert2"

function FormularioLogin({ onLogin, onLoginExitoso, onOlvidoContrasena }) {
  const [correo, setCorreo] = useState("")
  const [password, setPassword] = useState("")

  const iniciarSesion = async (e) => {
    e.preventDefault()

    try {
      const respuesta = await fetch("http://localhost:3000/api/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          correo: correo.trim(),
          contrasena: password
        })
      })

      const datos = await respuesta.json()

      if (!respuesta.ok) {
        throw new Error(datos.mensaje || "Correo o contraseña incorrectos")
      }

      // Guardar el token JWT
      localStorage.setItem("tokenCYO", datos.token)

      // Convertir el rol del backend al formato utilizado por React
      const rol = datos.usuario.rol.toLowerCase() === "administrador"
        ? "admin"
        : "cliente"

      Swal.fire({
        icon: "success",
        title: "Bienvenid@",
        text: "Sesión iniciada correctamente",
        confirmButtonColor: "#d4af37",
        background: "#1a1a1a",
        color: "#ffffff"
      }).then(() => {
        onLogin(rol, datos.usuario.correo)
        onLoginExitoso()
      })

    } catch (error) {
      Swal.fire({
        icon: "error",
        title: "Acceso denegado",
        text: error.message || "No fue posible conectar con el servidor",
        confirmButtonColor: "#d4af37",
        background: "#1a1a1a",
        color: "#ffffff"
      })
    }
  }

  return (
    <form onSubmit={iniciarSesion}>
      <div className="mb-3">
        <label htmlFor="login-correo" className="form-label">
          Correo electrónico
        </label>
        <input
          type="email"
          id="login-correo"
          autoComplete="email"
          className="form-control bg-dark text-white border-secondary"
          placeholder="correo@ejemplo.com"
          value={correo}
          onChange={(e) => setCorreo(e.target.value)}
          required
        />
      </div>

      <div className="mb-4">
        <label htmlFor="login-password" className="form-label">
          Contraseña
        </label>
        <input
          type="password"
          id="login-password"
          autoComplete="current-password"
          className="form-control bg-dark text-white border-secondary"
          placeholder="••••••"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
      </div>

      <button
        type="submit"
        className="btn w-100 fw-bold d-flex justify-content-between align-items-center"
        style={{ backgroundColor: "#d4af37", color: "#000", padding: "0.8rem 1.5rem", borderRadius: "10px" }}
      >
        <span>Iniciar Sesión</span>
        <span>→</span>
      </button>
      <button
        type="button"
        className="auth-forgot-link"
        onClick={onOlvidoContrasena}
      >
        ¿Olvidaste tu contraseña?
      </button>
    </form>
  )
}

export default FormularioLogin
