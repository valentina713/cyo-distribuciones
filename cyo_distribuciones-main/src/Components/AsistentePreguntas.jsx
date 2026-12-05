import { useEffect, useRef, useState } from "react"
import { Link } from "react-router-dom"
import "./AsistentePreguntas.css"

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3000/api"

const aliasCategorias = {
  cervezas: ["cerveza", "cervezas"],
  licores: ["licor", "licores", "aguardiente", "aguardientes"],
  cigarrillos: ["cigarrillo", "cigarrillos"],
  bebidas: ["bebida", "bebidas", "gaseosa", "gaseosas", "jugo", "jugos", "gatorade"],
  snacks: ["snack", "snacks", "papas"],
}

const preguntasRapidas = [
  "¿Qué productos tienen?",
  "Precio de Cerveza Poker",
  "¿Cómo hago un pedido?",
]

const normalizar = (texto) =>
  String(texto || "")
    .toLocaleLowerCase("es")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim()

const formatearPrecio = (precio) =>
  `$${Number(precio || 0).toLocaleString("es-CO")}`

function responderPregunta(pregunta, productosCatalogo) {
  const consulta = normalizar(pregunta)
  const palabrasConsulta = consulta.split(" ")
  const palabrasComunes = new Set([
    "cerveza", "cervezas", "cigarrillo", "cigarrillos", "aguardiente",
    "gaseosa", "jugo", "producto", "productos", "precio", "de",
  ])

  const productosMencionados = productosCatalogo.filter((producto) => {
    const nombre = normalizar(producto.nombre)
    const palabrasClave = nombre
      .split(" ")
      .filter((palabra) => palabra.length > 3 && !palabrasComunes.has(palabra))

    return consulta.includes(nombre) || palabrasClave.some((palabra) => palabrasConsulta.includes(palabra))
  })

  if (productosMencionados.length > 0) {
    return {
      texto: productosMencionados
        .map((producto) => `${producto.nombre}: ${formatearPrecio(producto.precio)}.`)
        .join("\n"),
      enlace: { texto: "Explorar el catálogo", ruta: "/productos" },
    }
  }

  const categorias = [...new Set(productosCatalogo.map((producto) => producto.categoria).filter(Boolean))]
  const categoriasMencionadas = categorias.filter((categoria) => {
    const clave = normalizar(categoria)
    const alias = aliasCategorias[clave] || [clave]
    return alias.some((palabra) => palabrasConsulta.includes(normalizar(palabra)))
  })

  if (categoriasMencionadas.length > 0) {
    return {
      texto: categoriasMencionadas
        .map((categoria) => {
          const lista = productosCatalogo
            .filter((producto) => producto.categoria === categoria)
            .map((producto) => `${producto.nombre} (${formatearPrecio(producto.precio)})`)
            .join(", ")
          return `${categoria}: ${lista}.`
        })
        .join("\n"),
      enlace: { texto: "Ver todos los productos", ruta: "/productos" },
    }
  }

  if (/\b(productos|catalogo|categorias|venden|ofrecen)\b/.test(consulta)) {
    const resumen = categorias.length > 0
      ? categorias.join(", ").toLowerCase()
      : "el catálogo de C.Y.O Distribuciones"
    return {
      texto: `En el catálogo encontrarás: ${resumen}.`,
      enlace: { texto: "Abrir catálogo", ruta: "/productos" },
    }
  }

  if (/\b(comprar|compra|pedido|pedidos|carrito)\b/.test(consulta)) {
    return {
      texto: "Puedes explorar los productos, agregarlos al carrito y confirmar tu pedido desde el catálogo.",
      enlace: { texto: "Ir al catálogo", ruta: "/productos" },
    }
  }

  if (/\b(contacto|contactar|telefono|correo|email|ubicacion|direccion)\b/.test(consulta)) {
    return {
      texto: "Para consultar información adicional, visita nuestra sección de Contacto.",
      enlace: { texto: "Ir a Contacto", ruta: "/contacto" },
    }
  }

  if (/\b(precio|cuesta|cuanto|vale|valor)\b/.test(consulta)) {
    return {
      texto: "No encontré ese producto en el catálogo disponible. Revisa el nombre o consulta todos los productos.",
      enlace: { texto: "Ver catálogo", ruta: "/productos" },
    }
  }

  return {
    texto: "Puedo ayudarte con productos, precios y pedidos usando la información actual del catálogo. Para otras consultas, visita Contacto.",
    enlace: { texto: "Ver Contacto", ruta: "/contacto" },
  }
}

function AsistentePreguntas() {
  const [abierto, setAbierto] = useState(false)
  const [pregunta, setPregunta] = useState("")
  const [productosCatalogo, setProductosCatalogo] = useState([])
  const [catalogoCargado, setCatalogoCargado] = useState(false)
  const [mensajes, setMensajes] = useState([
    {
      id: 0,
      tipo: "asistente",
      texto: "¡Hola! Puedo ayudarte con productos, precios y pedidos.",
    },
  ])
  const idMensaje = useRef(0)
  const listaMensajes = useRef(null)

  useEffect(() => {
    const cargarCatalogo = async () => {
      try {
        const respuesta = await fetch(`${API_URL}/productos`)
        const datos = await respuesta.json()
        if (respuesta.ok && Array.isArray(datos.productos)) {
          setProductosCatalogo(datos.productos)
        }
      } catch (error) {
        console.error("No fue posible cargar el catálogo para el asistente:", error)
      } finally {
        setCatalogoCargado(true)
      }
    }

    cargarCatalogo()
  }, [])

  useEffect(() => {
    if (listaMensajes.current) {
      listaMensajes.current.scrollTop = listaMensajes.current.scrollHeight
    }
  }, [mensajes])

  useEffect(() => {
    if (!abierto) return undefined

    const cerrarConEscape = (evento) => {
      if (evento.key === "Escape") setAbierto(false)
    }
    window.addEventListener("keydown", cerrarConEscape)
    return () => window.removeEventListener("keydown", cerrarConEscape)
  }, [abierto])

  const enviarPregunta = (texto) => {
    const preguntaLimpia = texto.trim()
    if (!preguntaLimpia) return

    const respuesta = catalogoCargado
      ? responderPregunta(preguntaLimpia, productosCatalogo)
      : {
          texto: "Estoy cargando la información del catálogo. Intenta nuevamente en un momento.",
          enlace: null,
        }
    const idUsuario = idMensaje.current + 1
    const idAsistente = idMensaje.current + 2
    idMensaje.current = idAsistente
    setMensajes((actuales) => [
      ...actuales,
      { id: idUsuario, tipo: "usuario", texto: preguntaLimpia },
      {
        id: idAsistente,
        tipo: "asistente",
        texto: respuesta.texto,
        enlace: respuesta.enlace,
      },
    ])
    setPregunta("")
  }

  const manejarEnvio = (evento) => {
    evento.preventDefault()
    enviarPregunta(pregunta)
  }

  return (
    <div className="asistente-rapido">
      {abierto && (
        <section
          id="asistente-rapido-panel"
          className="asistente-rapido__panel"
          role="dialog"
          aria-modal="false"
          aria-labelledby="asistente-rapido-titulo"
        >
          <header className="asistente-rapido__cabecera">
            <div className="asistente-rapido__avatar" aria-hidden="true">✦</div>
            <div>
              <h2 id="asistente-rapido-titulo">Asistente C.Y.O</h2>
              <p>Respuestas rápidas del catálogo</p>
            </div>
            <button
              type="button"
              className="asistente-rapido__cerrar"
              aria-label="Cerrar asistente"
              onClick={() => setAbierto(false)}
            >
              ×
            </button>
          </header>

          <div
            className="asistente-rapido__mensajes"
            aria-live="polite"
            ref={listaMensajes}
          >
            {mensajes.map((mensaje) => (
              <div
                className={`asistente-rapido__mensaje asistente-rapido__mensaje--${mensaje.tipo}`}
                key={mensaje.id}
              >
                <p>{mensaje.texto}</p>
                {mensaje.enlace && (
                  <Link
                    className="asistente-rapido__enlace"
                    to={mensaje.enlace.ruta}
                    onClick={() => setAbierto(false)}
                  >
                    {mensaje.enlace.texto} <span aria-hidden="true">→</span>
                  </Link>
                )}
              </div>
            ))}
          </div>

          {mensajes.length === 1 && (
            <div className="asistente-rapido__sugerencias" aria-label="Preguntas sugeridas">
              {preguntasRapidas.map((texto) => (
                <button
                  type="button"
                  key={texto}
                  onClick={() => enviarPregunta(texto)}
                  disabled={!catalogoCargado}
                >
                  {texto}
                </button>
              ))}
            </div>
          )}

          <form className="asistente-rapido__formulario" onSubmit={manejarEnvio}>
            <input
              aria-label="Escribe tu pregunta"
              autoComplete="off"
              value={pregunta}
              onChange={(evento) => setPregunta(evento.target.value)}
              placeholder="Escribe tu pregunta..."
            />
            <button
              type="submit"
              aria-label="Enviar pregunta"
              disabled={!pregunta.trim() || !catalogoCargado}
            >
              <span aria-hidden="true">↑</span>
            </button>
          </form>
          <p className="asistente-rapido__nota">
            Respuestas basadas en la información publicada en el catálogo.
          </p>
        </section>
      )}

      <button
        type="button"
        className="asistente-rapido__boton"
        aria-haspopup="dialog"
        aria-expanded={abierto}
        aria-controls="asistente-rapido-panel"
        onClick={() => setAbierto((actual) => !actual)}
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M21 11.5a8.4 8.4 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.4 8.4 0 0 1 3.8-.9h.5a8.5 8.5 0 0 1 8 8v.5Z" />
          <path d="M8.5 12h.01M12 12h.01M15.5 12h.01" />
        </svg>
        <span>{abierto ? "Cerrar" : "Preguntas rápidas"}</span>
      </button>
    </div>
  )
}

export default AsistentePreguntas
