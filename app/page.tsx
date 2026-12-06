import Image from 'next/image'
import { aliadosPublicados } from './aliados-landing'
import styles from './landing.module.css'

export const metadata = {
  title: 'Coqueros | Urbanizar la frescura del coco',
  description: 'Agua de coco embotellada, cocos frescos y Barriles Coqueros de exhibición para negocios de Caracas.',
}

const correo = 'coqueros.ve@gmail.com'
const whatsapp = 'https://wa.me/584123966330?text=' + encodeURIComponent('Hola, Coqueros. Quiero llevar sus productos a mi negocio.')
const whatsappBarriles = 'https://wa.me/584123966330?text=' + encodeURIComponent('Hola, Coqueros. Quiero conocer las opciones de Barriles Coqueros para mi negocio.')
const tipos = ['Cafeterías', 'Gimnasios', 'Restaurantes', 'Tiendas gourmet', 'Hoteles', 'Eventos']
const productos = [
  { nombre: 'Agua de coco', formato: '500 ml', foto: '/productos/agua-500.webp', descripcion: 'Para llevar o servir fría, lista para tu vitrina.', color: 'verde' },
  { nombre: 'Agua de coco', formato: '1 L', foto: '/productos/agua-1l.webp', descripcion: 'Un formato para compartir o servir por vaso.', color: 'amarillo' },
  { nombre: 'Coco fresco', formato: 'Entero', foto: '/productos/cocos-frescos.webp', descripcion: 'Sírvelo en su propia cáscara. Consulta por el sello personalizado para tu negocio.', color: 'arena' },
] as const

export default function LandingPage() {
  const conAliados = aliadosPublicados.length > 0
  const franja = conAliados ? aliadosPublicados : tipos.map(nombre => ({ nombre, logo: undefined }))
  return (
    <div className={styles.landing}>
      <header className={styles.header}>
        <nav className={styles.contenedor} aria-label="Navegación principal">
          <a className={styles.marca} href="#" aria-label="Coqueros, inicio">
            <Image src="/coquito.jpeg" alt="" width={46} height={46} />
            COQUEROS
          </a>
          <div className={styles.navLinks}>
            <a href="#productos">Productos</a>
            <a href="#barriles" className={styles.navBarriles}>Barriles</a>
            <a href="#alianzas" className={styles.navCta}>Para negocios ↗</a>
          </div>
        </nav>
      </header>
      <main>
        <section className={styles.hero} aria-labelledby="inicio">
          <div className={styles.contenedor}>
            <div className={styles.heroGrid}>
              <div className={styles.heroTexto}>
                <p className={styles.etiqueta}>HECHO PARA CARACAS</p>
                <h1 id="inicio">Urbanizar la <em>frescura</em> del coco.</h1>
                <p>Agua de coco embotellada y cocos frescos para los negocios que le dan vida a la ciudad.</p>
                <div className={styles.acciones}>
                  <a className={styles.boton} href={whatsapp} target="_blank" rel="noopener noreferrer">Quiero vender Coqueros ↗</a>
                  <a className={styles.enlaceClaro} href="#productos">Ver productos ↓</a>
                </div>
              </div>
              <div className={styles.heroVisual}>
                <div className={styles.heroFoto}>
                  <Image src="/productos/agua-hero.webp" alt="Botella Coqueros de agua de coco de 250 ml" fill priority sizes="(max-width: 720px) 290px, 370px" />
                </div>
                <div className={styles.sello}>AGUA<br />DE COCO</div>
              </div>
            </div>
          </div>
        </section>

        <section className={styles.franja} aria-label={conAliados ? 'Aliados de Coqueros' : 'Negocios a los que atendemos'}>
          <div className={styles.contenedor}>
            <div className={styles.franjaTitulo}>
              <h2>{conAliados ? 'Negocios aliados' : 'El coco también es de ciudad'}</h2>
              <a href="#alianzas">Suma tu negocio ↗</a>
            </div>
            <div className={styles.marquesina}>
              <input id="pausa-franja" className={styles.pausa} type="checkbox" />
              <label htmlFor="pausa-franja">Pausar animación</label>
              <div className={styles.ventana}>
                <div className={styles.pista}>
                  {[false, true].map(copia => (
                    <ul key={String(copia)} aria-hidden={copia || undefined}>
                      {franja.map(({ nombre, logo }) => (
                        <li key={nombre}>{logo ? <Image src={logo} alt={nombre} width={144} height={60} /> : nombre}</li>
                      ))}
                    </ul>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="productos" className={styles.productos}>
          <div className={styles.contenedor}>
            <h2>Encuentra tu formato.</h2>
            <div className={styles.catalogo}>
              {productos.map(producto => (
                <article key={producto.formato} className={styles.tarjeta}>
                  <div className={`${styles.fotoProducto} ${styles[producto.color]}`}>
                    <span>{producto.formato}</span>
                    <Image src={producto.foto} alt={`${producto.nombre} Coqueros, ${producto.formato}`} fill sizes="(max-width: 720px) 90vw, 33vw" />
                  </div>
                  <h3>{producto.nombre}</h3>
                  <p>{producto.descripcion}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section id="barriles" className={styles.barriles} aria-labelledby="titulo-barriles">
          <div className={`${styles.contenedor} ${styles.barrilesGrid}`}>
            <div className={styles.barrilesTexto}>
              <h2 id="titulo-barriles">Barriles Coqueros</h2>
              <p className={styles.barrilesGancho}>Dale al coco un lugar propio.</p>
              <p>Convierte un rincón de tu café, tienda o evento en un punto de exhibición. Pon el agua de coco y los cocos frescos a la vista, con los colores de Coqueros.</p>
              <a className={styles.boton} href={whatsappBarriles} target="_blank" rel="noopener noreferrer">Consultar por los barriles ↗</a>
            </div>
            <div className={styles.barrilesModelos}>
              <figure className={styles.barrilCoquito}>
                <div><Image src="/productos/barril-coquito.webp" alt="Barril Coquero multicolor con Coquito, sobre una base de madera" fill sizes="(max-width: 720px) 44vw, 300px" /></div>
                <figcaption>Diseño Coquito</figcaption>
              </figure>
              <figure className={styles.barrilMarca}>
                <div><Image src="/productos/barril-coqueros.webp" alt="Barril blanco y verde con el nombre Coqueros, sobre una base de madera" fill sizes="(max-width: 720px) 44vw, 300px" /></div>
                <figcaption>Diseño Coqueros</figcaption>
              </figure>
            </div>
          </div>
          <figure className={`${styles.contenedor} ${styles.barrilesComparacion}`}>
            <figcaption>
              <h3>Antes y después en una cafetería</h3>
              <a href="/productos/barril-antes-despues.webp" target="_blank" rel="noopener noreferrer">Ampliar imagen ↗</a>
            </figcaption>
            <Image src="/productos/barril-antes-despues.webp"
              alt="Comparación ilustrativa de una cafetería antes y después de colocar un Barril Coquero multicolor junto al mostrador"
              width={1500} height={1000} sizes="(max-width: 720px) calc(100vw - 2rem), (max-width: 1100px) calc(100vw - 3rem), 960px" />
          </figure>
        </section>

        <section id="alianzas" className={styles.alianzas}>
          <div className={styles.contenedor}>
            <div className={styles.contacto}>
              <div>
                <h2>Lleva Coqueros a tu negocio.</h2>
                <p>Cuéntanos dónde estás y qué formato te interesa. Conversamos sobre pedidos, barriles de exhibición y opciones de consignación en Caracas.</p>
                <a className={styles.boton} href={whatsapp} target="_blank" rel="noopener noreferrer">Conversar por WhatsApp ↗</a>
              </div>
              <form action={`https://formsubmit.co/${correo}`} method="POST" className={styles.formulario}>
                <input type="hidden" name="_subject" value="[Coqueros B2B] Nueva consulta de negocios" />
                <input type="hidden" name="_captcha" value="false" />
                <input type="hidden" name="_template" value="table" />
                <label>Nombre<input name="nombre" autoComplete="name" required /></label>
                <label>Negocio<input name="empresa" autoComplete="organization" required /></label>
                <label>Correo<input type="email" name="email" autoComplete="email" required /></label>
                <label>WhatsApp<input type="tel" name="telefono" autoComplete="tel" /></label>
                <label>Tipo de negocio<select name="tipo_negocio" required defaultValue="">
                  <option value="" disabled>Selecciona una opción</option>
                  {[...tipos, 'Otro'].map(tipo => <option key={tipo}>{tipo}</option>)}
                </select></label>
                <label className={styles.ancho}>¿Qué te interesa?<textarea name="mensaje" rows={3} /></label>
                <button className={`${styles.boton} ${styles.ancho}`} type="submit">Enviar consulta ↗</button>
              </form>
            </div>
          </div>
        </section>
      </main>
      <footer className={styles.footer}>
        <div className={styles.contenedor}>
          <strong>COQUEROS · Caracas, Venezuela</strong>
          <a href={`mailto:${correo}`}>{correo}</a>
          <a href="https://www.instagram.com/coqueros.ve/" target="_blank" rel="noopener noreferrer">@coqueros.ve</a>
        </div>
      </footer>
    </div>
  )
}
