'use client'

import { useEffect, useRef, useState } from 'react'
import BibliotecaContenido from './biblioteca'
import { formatoMontaje, montarVideo } from './montaje'

const campo = 'mt-1 w-full rounded-lg border border-crm-line bg-crm-soft p-3 text-crm-ink'
const intereses = ['Stop-motion', 'Tropical', 'Punto de venta', 'Primer plano', 'Humor', 'Enérgico']
type Trabajo = { id: string; firma: string }
type Avance = { imagen?: Blob; audio?: Blob; trabajo?: Trabajo; video?: Blob }

async function solicitud(accion: string, campos: Record<string, string | Blob>, referencias: File[] = []) {
  const datos = new FormData()
  datos.set('accion', accion)
  for (const [nombre, valor] of Object.entries(campos)) datos.set(nombre, valor)
  for (const foto of referencias) datos.append('referencia', foto)
  const res = await fetch('/api/contenido', { method: 'POST', body: datos })
  if (!res.ok) {
    const error = await res.json().catch(() => null)
    throw new Error(error?.error ?? 'No se pudo completar la generación.')
  }
  return res
}

export default function EstudioContenido() {
  const [idea, setIdea] = useState('El Coquito del mostrador parpadea, cobra vida y señala las botellas de agua de coco. Termina con un primer plano en movimiento.')
  const [guion, setGuion] = useState('¡Coquito cobró vida! Pide tu agua de coco.')
  const [llamada, setLlamada] = useState('Pide tu agua de coco')
  const [guias, setGuias] = useState<string[]>([])
  const [extra, setExtra] = useState('')
  const [fotos, setFotos] = useState<File[]>([])
  const [ocupado, setOcupado] = useState(false)
  const [avance, setAvance] = useState('')
  const [error, setError] = useState('')
  const [resultado, setResultado] = useState<{ url: string; nombre: string }>()
  const sesion = useRef<{ firma: string; fotos: File[]; piezas: Avance } | undefined>(undefined)

  useEffect(() => {
    return () => { if (resultado) URL.revokeObjectURL(resultado.url) }
  }, [resultado])

  async function generar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError('')
    if (fotos.length > 3 || fotos.reduce((total, foto) => total + foto.size, 0) > 3_000_000) {
      setError('Usa hasta tres imágenes con un tamaño total de 3 MB.')
      return
    }
    const formato = formatoMontaje()
    if (!formato || typeof AudioContext === 'undefined') {
      setError('Este navegador no admite el montaje. Abre el Estudio en un navegador compatible con grabación de video.')
      return
    }
    const contexto = new AudioContext()
    setOcupado(true)
    setResultado(undefined)
    try {
      await contexto.resume()
      const firma = JSON.stringify({ idea, guion, llamada, guias, extra })
      const anterior = sesion.current
      if (!anterior || anterior.firma !== firma || anterior.fotos !== fotos) {
        sesion.current = { firma, fotos, piezas: {} }
      }
      const piezas = sesion.current!.piezas
      const direccion = [idea.trim(), ...guias, extra.trim()].filter(Boolean).join('. ')
      if (!piezas.audio) {
        setAvance('Generando la locución…')
        piezas.audio = await (await solicitud('voz', { guion })).blob()
      }
      if (!piezas.trabajo && !piezas.video) {
        if (!piezas.imagen && fotos.length !== 1) {
          setAvance('Preparando la imagen inicial…')
          piezas.imagen = await (await solicitud('imagen', {
            prompt: 'Crea el fotograma inicial vertical de un reel de Coqueros. Conserva mascotas, envases y etiquetas de las fotos. La primera imagen define la escena y las demás complementan el producto. Sin texto añadido. ' + direccion,
          }, fotos)).blob()
        }
        setAvance('Enviando la animación…')
        piezas.trabajo = await (await solicitud('video', { prompt: direccion, referencia: piezas.imagen ?? fotos[0] })).json()
      }
      if (!piezas.video && piezas.trabajo) {
        setAvance('Animando el reel…')
        const trabajo = piezas.trabajo
        for (let intento = 0; intento < 60; intento++) {
          const { estado } = await (await solicitud('estado', trabajo)).json()
          if (estado === 'completed') {
            piezas.video = await (await solicitud('archivo-video', trabajo)).blob()
            break
          }
          if (['failed', 'nsfw', 'canceled', 'cancelled'].includes(estado)) {
            piezas.trabajo = undefined
            throw new Error('La animación se detuvo. Puedes reintentar con la misma locución.')
          }
          await new Promise(resolve => setTimeout(resolve, 4500))
        }
      }
      if (!piezas.video) throw new Error('La animación sigue en proceso. Pulsa Generar reel para retomar el trabajo.')
      setAvance('Montando el reel de 8 segundos. Mantén esta pestaña activa…')
      const archivo = await montarVideo(piezas.video, piezas.audio, contexto, formato, llamada.trim())
      setResultado({ url: URL.createObjectURL(archivo), nombre: archivo.type === 'video/mp4' ? 'coqueros-reel.mp4' : 'coqueros-reel.webm' })
      setAvance('Reel listo para revisar.')
    } catch (err) {
      setAvance('')
      setError(err instanceof Error ? err.message : 'No se pudo completar el reel.')
    } finally {
      void contexto.close().catch(() => undefined)
      setOcupado(false)
    }
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-8">
      <h1 className="text-3xl font-bold">Estudio de contenido</h1>
      <form onSubmit={generar} className="space-y-5 rounded-xl border border-crm-line bg-crm-panel p-5">
        <fieldset disabled={ocupado} className="space-y-5">
          <label className="block font-semibold">¿Qué quieres mostrar?
            <textarea required rows={4} maxLength={1500} className={campo} value={idea} onChange={e => setIdea(e.target.value)} />
          </label>
          <div>
            <p className="mb-2 font-semibold">Palabras guía</p>
            <div className="flex flex-wrap gap-2">
              {intereses.map(interes => (
                <button key={interes} type="button" className="crm-control" aria-pressed={guias.includes(interes)}
                  onClick={() => setGuias(prev => prev.includes(interes) ? prev.filter(x => x !== interes) : [...prev, interes])}>{interes}</button>
              ))}
            </div>
            <label className="mt-3 block text-sm">Agrega tus propias palabras
              <input value={extra} onChange={e => setExtra(e.target.value)} maxLength={200} className={campo} placeholder="Ej. cafetería, luz cálida, ritmo rápido" />
            </label>
          </div>
          <label className="block font-semibold">Imágenes de referencia
            <input className={campo} type="file" multiple accept="image/jpeg,image/png,image/webp"
              onChange={e => setFotos(Array.from(e.target.files ?? []))} />
            <span className="block text-sm font-normal text-crm-muted">Hasta tres imágenes, 3 MB en total. La primera define la escena. Con una sola foto, el Estudio la anima directamente.</span>
          </label>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block font-semibold">Locución en español
              <textarea className={campo} rows={2} required maxLength={100} value={guion} onChange={e => setGuion(e.target.value)} />
            </label>
            <label className="block font-semibold">Llamado a la acción
              <input className={campo} maxLength={50} value={llamada} onChange={e => setLlamada(e.target.value)} />
            </label>
          </div>
        </fieldset>
        <button disabled={ocupado} className="rounded-lg bg-crm-action px-4 py-2 font-semibold text-white disabled:opacity-50">
          {ocupado ? 'Generando reel…' : 'Generar reel'}
        </button>
        {avance && <p role="status" className="text-crm-accent">{avance}</p>}
        {error && <p role="alert" className="text-crm-danger">{error}</p>}
      </form>
      {resultado && <section aria-label="Reel generado" className="space-y-3 rounded-xl border border-crm-line bg-crm-panel p-5">
        <video src={resultado.url} controls playsInline className="max-h-[36rem] max-w-full rounded-lg" />
        <a className="crm-control" href={resultado.url} download={resultado.nombre}>Descargar reel</a>
      </section>}
      <BibliotecaContenido />
    </div>
  )
}
