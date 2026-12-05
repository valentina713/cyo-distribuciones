import ProductCard from "./ProductCard"
import { obtenerImagenProducto } from "../data/productos"

function CategoriaProductos({ titulo, subtitulo, productos, onVerDetalles }) {
  return (
    <section className="categoria-seccion">
      <h2 className="categoria-titulo">
        {titulo} <span>{subtitulo}</span>
      </h2>

      <div className="contenedor-productos">
        {productos.map((producto) => (
          <ProductCard
            key={producto.id}
            producto={producto}
            imagen={obtenerImagenProducto(producto.nombre)}
            onVerDetalles={onVerDetalles}
          />
        ))}
      </div>
    </section>
  )
}

export default CategoriaProductos
