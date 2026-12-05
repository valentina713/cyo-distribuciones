import { Navigate } from "react-router-dom"

// El flujo actual se completa desde «¿Olvidaste tu contraseña?» en el login.
// Esta ruta permanece por compatibilidad con enlaces antiguos.
function RestablecerContrasena() {
  return <Navigate to="/" replace />
}

export default RestablecerContrasena
