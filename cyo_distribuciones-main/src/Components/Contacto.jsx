import { useState } from "react"
import Swal from "sweetalert2"
import "./Contacto.css"

function Contacto() {
  const [form, setForm] = useState({
    nombre: "",
    correo: "",
    mensaje: "",
  })

  const cambiar = (e) =>
    setForm({ ...form, [e.target.name]: e.target.value })

  const enviar = (e) => {
    e.preventDefault()
    Swal.fire({
      icon: "success",
      title: "¡Mensaje enviado!",
      text: "Pronto nos pondremos en contacto contigo.",
      confirmButtonColor: "#d4af37",
      background: "#1a1a1a",
      color: "#ffffff"
    })
    setForm({ nombre: "", correo: "", mensaje: "" })
  }

  return (
    <section className="contacto-section" id="contacto">
      <div className="contacto-container">
        <header className="contacto-heading">
          <p className="contacto-eyebrow">C.Y.O DISTRIBUCIONES</p>
          <h2>Contáctanos</h2>
          <p>
            ¿Necesitas una cotización o tienes alguna pregunta? Escríbenos.
          </p>
        </header>

        <div className="contacto-layout">
          <aside className="contacto-info" aria-label="Información de contacto">
            <div className="contacto-info__glow" aria-hidden="true" />
            <p className="contacto-info__eyebrow">Estamos para escucharte</p>
            <h3>Atención cercana.<br /><span>Confianza en cada pedido.</span></h3>
            <p className="contacto-info__copy">
              Comunícate con nosotros por el medio que prefieras.
            </p>

            <div className="contacto-details">
              <a className="contacto-detail" href="mailto:contacto@distribuidoracervecera.com">
                <span className="contacto-detail__icon" aria-hidden="true">@</span>
                <span>
                  <small>Correo electrónico</small>
                  <strong>contacto@distribuidoracervecera.com</strong>
                </span>
              </a>
              <a className="contacto-detail" href="tel:+573000000000">
                <span className="contacto-detail__icon" aria-hidden="true">+</span>
                <span>
                  <small>Teléfono</small>
                  <strong>+57 300 000 0000</strong>
                </span>
              </a>
              <div className="contacto-detail">
                <span className="contacto-detail__icon" aria-hidden="true">CO</span>
                <span>
                  <small>Ubicación</small>
                  <strong>Colombia</strong>
                </span>
              </div>
            </div>
          </aside>

          <div className="contacto-form-card">
            <div className="contacto-form-heading">
              <p className="contacto-eyebrow">Envíanos un mensaje</p>
              <h3>¿En qué podemos ayudarte?</h3>
              <p>Completa el formulario y cuéntanos tu consulta.</p>
            </div>

            <form onSubmit={enviar} className="contacto-form">
              <div className="contacto-field">
                <label htmlFor="contacto-nombre">Nombre completo</label>
                <input
                  type="text"
                  name="nombre"
                  id="contacto-nombre"
                  autoComplete="name"
                  placeholder="Ingresa tu nombre"
                  value={form.nombre}
                  onChange={cambiar}
                  required
                />
              </div>

              <div className="contacto-field">
                <label htmlFor="contacto-correo">Correo electrónico</label>
                <input
                  type="email"
                  name="correo"
                  id="contacto-correo"
                  autoComplete="email"
                  placeholder="Ingresa tu correo"
                  value={form.correo}
                  onChange={cambiar}
                  required
                />
              </div>

              <div className="contacto-field contacto-field--message">
                <label htmlFor="contacto-mensaje">Mensaje</label>
                <textarea
                  name="mensaje"
                  id="contacto-mensaje"
                  rows={5}
                  placeholder="Ingresa tu mensaje"
                  value={form.mensaje}
                  onChange={cambiar}
                  required
                />
              </div>

              <button type="submit" className="contacto-submit">
                Enviar mensaje <span aria-hidden="true">→</span>
              </button>
            </form>
          </div>
        </div>
      </div>
    </section>
  )
}

export default Contacto