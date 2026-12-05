import { useCallback, useEffect, useMemo, useState } from "react"
import { Link } from "react-router-dom"
import CategoriaProductos from "../Components/CategoriaProductos"
import CatalogoCliente from "../Components/CatalogoCliente"
import ProductoDetalleModal from "../Components/ProductoDetalleModal"
import "./Productos.css"

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3000/api"

const formatoCategoriaId = (categoria) =>
  String(categoria || "categoria")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")

const leerRespuestaJson = async (respuesta) => {
  const tipoContenido = respuesta.headers.get("content-type") || ""
  if (!tipoContenido.includes("application/json")) {
    throw new Error("El servidor no respondió en formato JSON. Comprueba que el backend esté activo.")
  }
  return respuesta.json()
}

function ProductosInicio() {
  const [productos, setProductos] = useState([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState("")
  const [productoSeleccionado, setProductoSeleccionado] = useState(null)

  const cargarProductos = useCallback(async () => {
    setCargando(true)
    setError("")

    try {
      const respuesta = await fetch(`${API_URL}/productos`)
      const datos = await leerRespuestaJson(respuesta)

      if (!respuesta.ok) {
        throw new Error(datos.mensaje || "No fue posible cargar los productos.")
      }
      if (!Array.isArray(datos.productos)) {
        throw new Error("La respuesta del catálogo no tiene el formato esperado.")
      }

      setProductos(datos.productos.map((producto) => ({
        ...producto,
        id: Number(producto.id),
        precio: Number(producto.precio),
        stock: Number(producto.stock),
        contenidoMl: Number(producto.contenidoMl || 0),
      })))
    } catch (errorCarga) {
      setError(errorCarga.message || "No fue posible conectar con el backend.")
    } finally {
      setCargando(false)
    }
  }, [])

  useEffect(() => {
    cargarProductos()
  }, [cargarProductos])

  const categorias = useMemo(() => {
    const grupos = new Map()
    productos.forEach((producto) => {
      const nombre = producto.categoria || "Otros"
      if (!grupos.has(nombre)) grupos.set(nombre, [])
      grupos.get(nombre).push(producto)
    })

    return [...grupos.entries()].map(([nombre, productosCategoria]) => ({
      id: formatoCategoriaId(nombre),
      titulo: nombre,
      subtitulo: "Productos disponibles",
      productos: productosCategoria,
    }))
  }, [productos])

  return (
    <div className="productos-home" id="categorias">
      <div className="productos-home__link-wrap">
        <Link className="productos-home__link" to="/productos">
          Ver catálogo completo <span aria-hidden="true">→</span>
        </Link>
      </div>

      {cargando && (
        <p className="productos-home__estado" role="status">
          Cargando productos del catálogo...
        </p>
      )}

      {!cargando && error && (
        <div className="productos-home__error" role="alert">
          <p>{error}</p>
          <button type="button" onClick={cargarProductos}>Volver a intentar</button>
        </div>
      )}

      {!cargando && !error && productos.length === 0 && (
        <p className="productos-home__estado">
          En este momento no hay productos disponibles para mostrar.
        </p>
      )}

      {!cargando && !error && categorias.map((categoria) => (
        <CategoriaProductos
          key={categoria.id}
          titulo={categoria.titulo}
          subtitulo={categoria.subtitulo}
          productos={categoria.productos}
          onVerDetalles={setProductoSeleccionado}
        />
      ))}

      <ProductoDetalleModal
        producto={productoSeleccionado}
        onClose={() => setProductoSeleccionado(null)}
      />
    </div>
  )
}

function Productos({ standalone = false, onRequestLogin }) {
  if (standalone) {
    return <CatalogoCliente standalone onRequestLogin={onRequestLogin} />
  }

  return <ProductosInicio />
}

export default Productos
