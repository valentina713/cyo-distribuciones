function ProductCard({ producto, imagen, onVerDetalles }) {
  const agotado = Number(producto.stock) <= 0
  const precio = Number(producto.precio || 0)

  return (
    <article className="producto-card">
      <div className="producto-imagen">
        {imagen ? (
          <img src={imagen} alt={producto.nombre} loading="lazy" />
        ) : (
          <span className="producto-imagen__fallback" aria-hidden="true">📦</span>
        )}
      </div>

      <h3>
        {producto.nombre}
        {agotado && <span className="badge-agotado">Agotado</span>}
      </h3>

      <span className="producto-card__precio">
        ${precio.toLocaleString("es-CO")}
      </span>

      <button
        type="button"
        className="agregar-carrito"
        onClick={() => onVerDetalles?.(producto)}
        aria-label={`Ver detalles de ${producto.nombre}`}
      >
        Ver detalles
      </button>
    </article>
  )
}

export default ProductCard
