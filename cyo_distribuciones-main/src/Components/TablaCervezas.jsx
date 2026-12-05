import { useCallback, useEffect, useState } from "react"
import DataTable from "react-data-table-component"

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3000/api"

const estilosTabla = {
  headRow: {
    style: {
      minHeight: "48px",
      borderBottom: "1px solid #333",
      backgroundColor: "#222",
    },
  },
  headCells: {
    style: {
      color: "#d4af37",
      fontSize: "12px",
      fontWeight: 700,
      letterSpacing: "0.04em",
      textTransform: "uppercase",
    },
  },
  rows: {
    style: {
      minHeight: "58px",
      borderBottom: "1px solid #333",
      backgroundColor: "#1a1a1a",
      color: "#fff",
    },
    highlightOnHoverStyle: {
      backgroundColor: "#25231b",
      transitionDuration: "150ms",
    },
  },
  cells: {
    style: {
      color: "#e6e2d9",
      fontSize: "13px",
    },
  },
  pagination: {
    style: {
      borderTop: "1px solid #333",
      backgroundColor: "#1a1a1a",
      color: "#aaa",
    },
  },
}

const formatoDinero = (valor) => `$${Number(valor || 0).toLocaleString("es-CO")}`

function TablaCervezas() {
  const [productos, setProductos] = useState([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState("")

  const cargarProductos = useCallback(async () => {
    setCargando(true)
    setError("")

    try {
      const respuesta = await fetch(`${API_URL}/productos/admin`, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem("tokenCYO")}`
        }
      })
      const resultado = await respuesta.json()

      if (!respuesta.ok) {
        throw new Error(resultado.mensaje || "No se pudo cargar el inventario")
      }
      if (!Array.isArray(resultado.productos)) {
        throw new Error("La respuesta del inventario no tiene un formato válido")
      }

      setProductos(resultado.productos)
    } catch (errorCarga) {
      setProductos([])
      setError(errorCarga.message || "No fue posible conectar con el servidor")
    } finally {
      setCargando(false)
    }
  }, [])

  useEffect(() => {
    cargarProductos()
  }, [cargarProductos])

  const columnas = [
    { name: "ID", selector: (fila) => fila.id, sortable: true, width: "72px" },
    { name: "Producto", selector: (fila) => fila.nombre, sortable: true, minWidth: "170px" },
    { name: "Marca", selector: (fila) => fila.marca || "—", sortable: true },
    { name: "Categoría", selector: (fila) => fila.categoria || "—", sortable: true },
    { name: "Tipo", selector: (fila) => fila.tipo || "—", sortable: true },
    {
      name: "Contenido",
      selector: (fila) => Number(fila.contenidoMl || 0),
      format: (fila) => Number(fila.contenidoMl) > 0 ? `${fila.contenidoMl} ml` : "—",
      sortable: true
    },
    {
      name: "Precio",
      selector: (fila) => Number(fila.precio || 0),
      format: (fila) => formatoDinero(fila.precio),
      sortable: true
    },
    { name: "Stock", selector: (fila) => Number(fila.stock || 0), sortable: true, right: true },
    { name: "Estado", selector: (fila) => fila.estado || "—", sortable: true },
    { name: "Proveedor", selector: (fila) => fila.proveedor || "—", sortable: true, minWidth: "150px" }
  ]

  return (
    <section className="hp-panel hp-admin-panel">
      <div className="hp-panel-header hp-admin-panel-header">
        <div>
          <p className="hp-eyebrow">INVENTARIO</p>
          <h2>Productos registrados</h2>
          <p>Consulta todos los productos guardados en la base de datos, incluidos los agotados</p>
        </div>
        <button
          type="button"
          className="hp-admin-primary-button"
          onClick={cargarProductos}
          disabled={cargando}
        >
          {cargando ? "Actualizando..." : "Actualizar"}
        </button>
      </div>

      {error && <div className="hp-pedidos-error" role="alert">{error}</div>}
      <div className="hp-admin-datatable">
        <DataTable
          columns={columnas}
          data={productos}
          pagination
          paginationPerPage={15}
          paginationRowsPerPageOptions={[10, 15, 20, 50]}
          highlightOnHover
          theme="dark"
          customStyles={estilosTabla}
          progressPending={cargando && productos.length === 0}
          progressComponent={<div className="py-4 text-light">Cargando productos...</div>}
          noDataComponent={error ? "No se pudieron cargar los productos" : "No hay productos registrados"}
        />
      </div>
      {!cargando && !error && (
        <p className="mt-3 mb-0 text-secondary small">
          {productos.length} {productos.length === 1 ? "producto registrado" : "productos registrados"} en la base de datos.
        </p>
      )}
    </section>
  )
}

export default TablaCervezas
