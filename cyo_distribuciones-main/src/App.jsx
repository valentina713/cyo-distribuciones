
import { useState } from "react"
import { Routes, Route, useNavigate } from "react-router-dom"
import Home from "./Pages/Home"
import Dashboard from "./Pages/Admin/Dashboard"
import ClienteDashboard from "./Pages/Cliente/ClienteDashboard"
import ProtectedRoute from "./Components/ProtectedRoute"
import RestablecerContrasena from "./Pages/RestablecerContrasena"

function App() {
  const [usuario, setUsuario] = useState(() => localStorage.getItem("usuarioCYO"))
  const navigate = useNavigate()

  const iniciarSesion = (rol, email) => {
    setUsuario(rol)
    localStorage.setItem("usuarioCYO", rol)
    localStorage.setItem("emailCYO", email)

    navigate(rol === "admin" ? "/admin" : "/cliente")
  }

  const cerrarSesion = () => {
    setUsuario(null)

    localStorage.removeItem("usuarioCYO")
    localStorage.removeItem("emailCYO")
    localStorage.removeItem("tokenCYO")

    navigate("/")
  }

  return (
    <Routes>
      <Route path="/" element={<Home onLogin={iniciarSesion} />} />
      <Route
        path="/restablecer-contrasena"
        element={<RestablecerContrasena />}
      />
      <Route
        path="/productos"
        element={<Home onLogin={iniciarSesion} productosOnly />}
      />
      <Route
        path="/contacto"
        element={<Home onLogin={iniciarSesion} contactoOnly />}
      />
      <Route
        path="/nosotros"
        element={<Home onLogin={iniciarSesion} nosotrosOnly />}
      />

      <Route
        path="/admin"
        element={
          <ProtectedRoute usuario={usuario} rolPermitido="admin">
            <Dashboard onLogout={cerrarSesion} />
          </ProtectedRoute>
        }
      />

      <Route
        path="/cliente"
        element={
          <ProtectedRoute usuario={usuario} rolPermitido="cliente">
            <ClienteDashboard onLogout={cerrarSesion} />
          </ProtectedRoute>
        }
      />
    </Routes>
  )
}

export default App
