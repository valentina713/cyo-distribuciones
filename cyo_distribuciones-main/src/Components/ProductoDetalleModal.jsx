import { useEffect } from "react"
import { obtenerImagenProducto } from "../data/productos"
import "./ProductoDetalleModal.css"

const formatoDinero = (valor) =>
  `$${Number(valor || 0).toLocaleString("es-CO", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })}`

function ProductoDetalleModal({ producto, onClose }) {
  useEffect(() => {
    if (!producto) return undefined

    const cerrarConEscape = (evento) => {
      if (evento.key === "Escape") onClose()
    }

    document.addEventListener("keydown", cerrarConEscape)
    return () => document.removeEventListener("keydown", cerrarConEscape)
  }, [producto, onClose])

  if (!producto) return null

  const imagen = obtenerImagenProducto(producto.nombre)
  const caracteristicas = producto.caracteristicas
    ? String(producto.caracteristicas)
        .split("|")
        .map((item) => item.trim())
        .filter(Boolean)
    : []

  return (
    <div
      className="producto-detalle-overlay"
      onMouseDown={(evento) => {
        if (evento.target === evento.currentTarget) onClose()
      }}
    >
      <section
        className="producto-detalle-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="producto-detalle-titulo"
      >
        <button
          type="button"
          className="producto-detalle-cerrar"
          onClick={onClose}
          aria-label="Cerrar detalles del producto"
        >
          ×
        </button>

        <div className="producto-detalle-imagen">
          {imagen ? (
            <img src={imagen} alt={producto.nombre} />
          ) : (
            <span aria-hidden="true">📦</span>
          )}
        </div>

        <div className="producto-detalle-contenido">
          <p className="producto-detalle-etiqueta">
            Ficha del producto · Código {producto.id}
          </p>
          <h2 id="producto-detalle-titulo">{producto.nombre}</h2>
          <p className="producto-detalle-precio">{formatoDinero(producto.precio)}</p>

          <div className="producto-detalle-separador" />

          <h3>Descripción</h3>
          <p className="producto-detalle-descripcion">
            {producto.descripcion ||
              "La descripción de este producto está pendiente de actualización."}
          </p>

          {producto.historia && (
            <>
              <h3>Un poco de historia</h3>
              <p className="producto-detalle-descripcion">{producto.historia}</p>
            </>
          )}

          {caracteristicas.length > 0 && (
            <>
              <h3>Características</h3>
              <ul className="producto-detalle-caracteristicas">
                {caracteristicas.map((caracteristica, indice) => (
                  <li key={`${indice}-${caracteristica}`}>{caracteristica}</li>
                ))}
              </ul>
            </>
          )}

          <div className="producto-detalle-datos">
            <div>
              <span>Categoría</span>
              <strong>{producto.categoria || "No especificada"}</strong>
            </div>
            <div>
              <span>Tipo</span>
              <strong>{producto.tipo || "No especificado"}</strong>
            </div>
            {Number(producto.contenidoMl) > 0 && (
              <div>
                <span>Contenido</span>
                <strong>{Number(producto.contenidoMl).toLocaleString("es-CO")} ml</strong>
              </div>
            )}
            <div>
              <span>Disponibilidad</span>
              <strong>{Number(producto.stock) > 0 ? `${producto.stock} unidades` : "Agotado"}</strong>
            </div>
          </div>

          <p className="producto-detalle-nota">
            La disponibilidad y el precio corresponden a la información actual del catálogo.
          </p>
        </div>
      </section>
    </div>
  )
}

export default ProductoDetalleModal
