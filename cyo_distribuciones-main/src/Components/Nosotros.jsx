import { Link } from "react-router-dom"
import "./Nosotros.css"

function Nosotros() {
  return (
    <main className="nosotros-section" id="nosotros">
      <div className="nosotros-container">
        <header className="nosotros-heading">
          <p className="nosotros-eyebrow">C.Y.O DISTRIBUCIONES</p>
          <h1>Sobre nosotros</h1>
          <span className="nosotros-heading__rule" aria-hidden="true" />
        </header>

        <div className="nosotros-card">
          <div className="nosotros-visual" aria-label="C.Y.O Distribuciones">
            <div className="nosotros-visual__rings" aria-hidden="true" />
            <div className="nosotros-visual__monogram">
              <span>C.Y.O</span>
              <small>DISTRIBUCIONES</small>
            </div>
            <p className="nosotros-visual__caption">Colombia</p>
          </div>

          <article className="nosotros-content">
            <p className="nosotros-eyebrow">Nuestra historia</p>
            <h2>Pasión por lo que hacemos.</h2>
            <p className="nosotros-content__description">
              Somos una distribuidora apasionada por la cerveza artesanal.
              Llevamos más de <strong>10 años</strong> conectando a los mejores
              maestros cerveceros del país con bares, restaurantes y amantes
              de la buena cerveza.
            </p>

            <ul className="nosotros-values">
              <li>
                <span aria-hidden="true">✓</span>
                Productos 100% artesanales
              </li>
              <li>
                <span aria-hidden="true">✓</span>
                Envíos a todo el país
              </li>
              <li>
                <span aria-hidden="true">✓</span>
                Precios para mayoristas y minoristas
              </li>
            </ul>

            <Link className="nosotros-cta" to="/contacto">
              Contáctanos <span aria-hidden="true">→</span>
            </Link>
          </article>
        </div>

        <section className="nosotros-proposito" aria-labelledby="nosotros-proposito-titulo">
          <header className="nosotros-proposito__header">
            <p className="nosotros-eyebrow">Nuestro propósito</p>
            <h2 id="nosotros-proposito-titulo">Misión y Visión</h2>
          </header>

          <div className="nosotros-proposito__grid">
            <article className="nosotros-proposito__card">
              <div className="nosotros-proposito__icon" aria-hidden="true">
                <svg viewBox="0 0 48 48" fill="none">
                  <circle cx="24" cy="24" r="17" />
                  <circle cx="24" cy="24" r="9" />
                  <circle cx="24" cy="24" r="2" />
                  <path d="m24 24 12-12M31 12h5v5" />
                </svg>
              </div>
              <h3>Misión</h3>
              <p>
                En C.Y.O Distribuciones tenemos como misión ofrecer productos
                de calidad mediante una comercialización y distribución
                eficiente, brindando una atención cercana y responsable a
                nuestros clientes. Nos comprometemos con la satisfacción de
                nuestros consumidores, la confianza y el crecimiento continuo
                de nuestra empresa.
              </p>
            </article>

            <article className="nosotros-proposito__card">
              <div className="nosotros-proposito__icon" aria-hidden="true">
                <svg viewBox="0 0 48 48" fill="none">
                  <path d="M5 24s6.5-11 19-11 19 11 19 11-6.5 11-19 11S5 24 5 24Z" />
                  <circle cx="24" cy="24" r="5" />
                  <path d="M37 8v6M34 11h6" />
                </svg>
              </div>
              <h3>Visión</h3>
              <p>
                Ser una empresa reconocida en el sector de comercialización y
                distribución de bebidas, destacándonos por la calidad de
                nuestros productos, la excelencia en el servicio al cliente y
                el compromiso con nuestros colaboradores y consumidores.
                Buscamos crecer continuamente y consolidarnos como una empresa
                confiable y competitiva en el mercado.
              </p>
            </article>
          </div>
        </section>
      </div>
    </main>
  )
}

export default Nosotros
