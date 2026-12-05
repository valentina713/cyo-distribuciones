import { useEffect, useState } from "react"
import { Link } from "react-router-dom"
import { categoriasIniciales } from "../data/productos"

const productosCarrusel = categoriasIniciales.flatMap((categoria) =>
  categoria.productos.map((producto) => ({
    ...producto,
    categoria: categoria.titulo.replace(/^[^ ]+ /, ""),
    categoriaId: categoria.id,
  }))
)

function Hero() {
  const [indiceActual, setIndiceActual] = useState(0)
  const [pausado, setPausado] = useState(false)
  const productoActual = productosCarrusel[indiceActual]

  useEffect(() => {
    if (pausado || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return undefined
    }

    const intervalo = window.setInterval(() => {
      setIndiceActual((indice) => (indice + 1) % productosCarrusel.length)
    }, 4800)

    return () => window.clearInterval(intervalo)
  }, [pausado])

  const mostrarAnterior = () => {
    setIndiceActual((indice) =>
      (indice - 1 + productosCarrusel.length) % productosCarrusel.length
    )
  }

  const mostrarSiguiente = () => {
    setIndiceActual((indice) => (indice + 1) % productosCarrusel.length)
  }

  return (
    <section className="banner inicio-hero" aria-labelledby="inicio-titulo">
      <div className="contenido-banner inicio-hero__content">
        <p className="inicio-hero__eyebrow">C.Y.O DISTRIBUCIONES</p>
        <h2 id="inicio-titulo">C.Y.O Distribuciones</h2>
        <p className="inicio-hero__description">
          Mayorista de cervezas, licores, cigarrillos y snacks colombianos
        </p>
        <div className="inicio-hero__actions">
          <a href="#categorias" className="btn">
            Ver categorías <span aria-hidden="true">↓</span>
          </a>
          <Link to="/productos" className="inicio-hero__catalog-link">
            Ver catálogo completo <span aria-hidden="true">→</span>
          </Link>
        </div>
      </div>

      <div
        className="inicio-hero__carousel"
        role="region"
        aria-label="Carrusel de productos"
        onMouseEnter={() => setPausado(true)}
        onMouseLeave={() => setPausado(false)}
        onFocusCapture={() => setPausado(true)}
        onBlurCapture={(evento) => {
          if (!evento.currentTarget.contains(evento.relatedTarget)) {
            setPausado(false)
          }
        }}
      >
        <div className="inicio-hero__carousel-stage">
          <span className="inicio-hero__carousel-category">
            {productoActual.categoria}
          </span>
          <img
            key={productoActual.id}
            className="inicio-hero__carousel-image"
            src={productoActual.imagen}
            alt={productoActual.nombre}
          />
          <span className="inicio-hero__carousel-index" aria-hidden="true">
            {String(indiceActual + 1).padStart(2, "0")} /{" "}
            {String(productosCarrusel.length).padStart(2, "0")}
          </span>
        </div>

        <div className="inicio-hero__carousel-info" aria-live="off">
          <div>
            <p>{productoActual.categoria}</p>
            <h3>{productoActual.nombre}</h3>
          </div>
          <strong>${productoActual.precio.toLocaleString("es-CO")}</strong>
        </div>

        <div className="inicio-hero__carousel-controls">
          <div className="inicio-hero__carousel-dots" aria-label="Seleccionar producto">
            {productosCarrusel.map((producto, indice) => (
              <button
                key={producto.id}
                type="button"
                className={indice === indiceActual ? "active" : ""}
                aria-label={`Ver ${producto.nombre}`}
                aria-current={indice === indiceActual ? "true" : undefined}
                onClick={() => setIndiceActual(indice)}
              />
            ))}
          </div>
          <div className="inicio-hero__carousel-arrows">
            <button
              type="button"
              aria-label="Producto anterior"
              onClick={mostrarAnterior}
            >
              ←
            </button>
            <button
              type="button"
              aria-label="Producto siguiente"
              onClick={mostrarSiguiente}
            >
              →
            </button>
          </div>
        </div>

        <Link
          className="inicio-hero__carousel-link"
          to={`/productos#${productoActual.categoriaId}`}
        >
          Ver categoría <span aria-hidden="true">↗</span>
        </Link>
      </div>
    </section>
  )
}

export default Hero