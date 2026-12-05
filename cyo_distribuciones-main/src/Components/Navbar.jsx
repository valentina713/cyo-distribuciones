import { Link } from "react-router-dom"

function Navbar({ abrirLogin, tema, cambiarTema }) {
  return (
    <header>
      <nav>
        <h1>🍺 C.Y.O DISTRIBUCIONES</h1>
        <ul>
          <li><Link to="/">Inicio</Link></li>
          <li><Link to="/productos">Productos</Link></li>
          <li><Link to="/nosotros">Nosotros</Link></li>
          <li><Link to="/contacto">Contacto</Link></li>
          
          <li>
            <button onClick={abrirLogin}>Login</button>
          </li>
          
          <li>
            <button className="tema-btn" onClick={cambiarTema}>
              {tema === "oscuro" ? "☀️ Modo Claro" : "🌙 Modo Oscuro"}
            </button>
          </li>
        </ul>
      </nav>
    </header>
  )
}

export default Navbar