// Importaciones sin la letra "ñ" para evitar errores en Vite
import aguila from "../assets/aguila.png"
import poker from "../assets/poker.jpg"
import amarillo from "../assets/amarillo.png"
import antioqueno from "../assets/antioqueno.png"
import bigcola from "../assets/bigcola.png"
import cifrut from "../assets/cifrut.png"
import clubcolombia from "../assets/clubcolombia.png"
import costena from "../assets/costena.png"
import gatorade from "../assets/gatorade.jpeg"
import loko from "../assets/loko.jpeg"
import luckystrike from "../assets/luckystrike.jpeg"
import nectar from "../assets/nectar.png"
import rothmans from "../assets/rothmans.jpeg"
import todorico from "../assets/todorico.jpeg"

export const categoriasIniciales = [
  {
    id: "cervezas",
    titulo: "🍺 Cervezas Colombianas",
    subtitulo: "Nacionales",
    productos: [
      { id: 1, nombre: "Cerveza Poker", precio: 3500, stock: 100, imagen: poker },
      { id: 2, nombre: "Cerveza Águila", precio: 2800, stock: 80, imagen: aguila },
      { id: 3, nombre: "Club Colombia", precio: 4000, stock: 50, imagen: clubcolombia },
      { id: 4, nombre: "Cerveza Costeña", precio: 3000, stock: 60, imagen: costena },
    ],
  },
  {
    id: "licores",
    titulo: "🥃 Aguardientes y Licores",
    subtitulo: "Tradición Colombiana",
    productos: [
      { id: 5, nombre: "Aguardiente Amarillo", precio: 56000, stock: 20, imagen: amarillo },
      { id: 6, nombre: "Aguardiente Antioqueño", precio: 52000, stock: 15, imagen: antioqueno },
      { id: 7, nombre: "Aguardiente Néctar", precio: 48000, stock: 25, imagen: nectar },
      { id: 8, nombre: "Four Loko", precio: 15000, stock: 40, imagen: loko },
    ],
  },
  {
    id: "cigarrillos",
    titulo: "🚬 Cigarrillos",
    subtitulo: "Producto Nacional",
    productos: [
      { id: 9, nombre: "Cigarrillos Rothmans", precio: 8000, stock: 200, imagen: rothmans },
      { id: 10, nombre: "Cigarrillos Lucky Strike", precio: 9500, stock: 150, imagen: luckystrike },
    ],
  },
  {
    id: "bebidas",
    titulo: "🧃 Bebidas No Alcohólicas",
    subtitulo: "Refresca tu día",
    productos: [
      { id: 11, nombre: "Jugo Cifrut", precio: 5500, stock: 60, imagen: cifrut },
      { id: 12, nombre: "Gaseosa Big Cola", precio: 4500, stock: 80, imagen: bigcola },
      { id: 13, nombre: "Gatorade", precio: 3500, stock: 100, imagen: gatorade },
    ],
  },
  {
    id: "snacks",
    titulo: "🍟 Snacks y Papas",
    subtitulo: "Para acompañar",
    productos: [
      { id: 14, nombre: "Todo Rico", precio: 4500, stock: 80, imagen: todorico },
    ],
  },
]

// Imágenes disponibles para las fichas del catálogo.
const imagenesPorProducto = [
  { clave: "poker", imagen: poker },
  { clave: "aguila", imagen: aguila },
  { clave: "club colombia", imagen: clubcolombia },
  { clave: "costena", imagen: costena },
  { clave: "aguardiente amarillo", imagen: amarillo },
  { clave: "amarillo", imagen: amarillo },
  { clave: "aguardiente antioqueno", imagen: antioqueno },
  { clave: "antioqueno", imagen: antioqueno },
  { clave: "aguardiente nectar", imagen: nectar },
  { clave: "nectar", imagen: nectar },
  { clave: "four loko", imagen: loko },
  { clave: "loko", imagen: loko },
  { clave: "rothmans", imagen: rothmans },
  { clave: "lucky strike", imagen: luckystrike },
  { clave: "luckystrike", imagen: luckystrike },
  { clave: "cifrut", imagen: cifrut },
  { clave: "big cola", imagen: bigcola },
  { clave: "bigcola", imagen: bigcola },
  { clave: "gatorade", imagen: gatorade },
  { clave: "todo rico", imagen: todorico },
  { clave: "todorico", imagen: todorico },
]

const normalizarNombre = (texto) =>
  String(texto || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim()

export const obtenerImagenProducto = (nombre) => {
  const nombreNormalizado = normalizarNombre(nombre)
  const coincidencia = imagenesPorProducto.find(({ clave }) =>
    nombreNormalizado.includes(clave)
  )
  return coincidencia?.imagen || null
}
