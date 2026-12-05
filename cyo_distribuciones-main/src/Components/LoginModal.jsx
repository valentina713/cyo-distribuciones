import { useState } from "react"
import FormularioLogin from "./FormularioLogin"
import FormularioRegistro from "./FormularioRegistro"
import FormularioRecuperacion from "./FormularioRecuperacion"
import "./LoginModal.css"

function LoginModal({ mostrar, cerrar, onLogin }) {
  const [esRegistro, setEsRegistro] = useState(false)
  const [esRecuperacion, setEsRecuperacion] = useState(false)

  if (!mostrar) return null

  return (
    <div className="auth-overlay">
      <div
        className={`auth-modal${esRegistro ? " auth-modal--register" : ""}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="auth-modal-title"
      >
        <aside className="auth-showcase">
          <div className="auth-showcase__brand">
            <span className="auth-showcase__monogram">C.Y.O</span>
            <span>DISTRIBUCIONES</span>
          </div>
          <div className="auth-showcase__message">
            <p>{esRegistro ? "ÚNETE A NOSOTROS" : "PORTAL DE CLIENTES"}</p>
            <h2>
              {esRegistro
                ? "Tu cuenta empieza aquí."
                : esRecuperacion
                  ? "Recupera tu acceso."
                  : "Tu espacio en C.Y.O."}
            </h2>
            <span>
              {esRegistro
                ? "Crea tu cuenta para continuar."
                : esRecuperacion
                  ? "Te enviaremos un código de seis dígitos a tu correo."
                  : "Ingresa para continuar con tu cuenta."}
            </span>
          </div>
          <div className="auth-showcase__ornament" aria-hidden="true">
            <span />
            <span />
            <span />
          </div>
        </aside>

        <div className="auth-content">
          <button
            type="button"
            className="auth-close"
            onClick={cerrar}
            aria-label="Cerrar"
          >
            <span aria-hidden="true">×</span>
          </button>

          <p className="auth-content__eyebrow">
            {esRegistro ? "ÚNETE A NOSOTROS" : "PORTAL DE CLIENTES"}
          </p>
          <h3 id="auth-modal-title">
            {esRegistro
              ? "Crear cuenta"
              : esRecuperacion
                ? "Recuperar contraseña"
                : "Bienvenido"}
          </h3>
          <p className="auth-content__subtitle">
            {esRegistro
              ? "Completa tus datos para registrarte."
              : esRecuperacion
                ? "Ingresa el correo asociado a tu cuenta para recibir un código de recuperación."
                : "Inicia sesión para continuar."}
          </p>

          {esRecuperacion ? (
            <FormularioRecuperacion
              onVolver={() => setEsRecuperacion(false)}
            />
          ) : esRegistro ? (
            <FormularioRegistro
              alRegistrarseExitosamente={() => setEsRegistro(false)}
            />
          ) : (
            <FormularioLogin
              onLogin={onLogin}
              onLoginExitoso={cerrar}
              onOlvidoContrasena={() => setEsRecuperacion(true)}
            />
          )}

          {!esRecuperacion && (
            <div className="auth-switch">
              <span>
                {esRegistro ? "¿Ya tienes cuenta?" : "¿No tienes cuenta?"}
              </span>
              <button
                type="button"
                onClick={() => setEsRegistro(!esRegistro)}
              >
                {esRegistro ? "Inicia sesión" : "Regístrate aquí"}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default LoginModal