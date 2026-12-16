'use client'

import { useEffect, useState } from 'react'
import BibliotecaContenido from './biblioteca'

const prueba = {
  imagen: 'Encuadre vertical 9:16 a ras del mostrador. Si la referencia es del punto de venta, conserva el POPhablador físico, el local, las botellas y sus etiquetas. Deja espacio para que Coquito se mueva y señale el producto. Luz cálida de tienda. Reserva la parte inferior para el texto del montaje.',
  video: 'Toma vertical continua de cinco segundos a partir de la foto real. En el primer segundo el Coquito físico del mostrador parpadea y se presenta. Luego saluda con el guante y gira para señalar las botellas. Termina con un acercamiento suave mientras Coquito sigue moviéndose, listo para enlazar con un primer plano animado. Conserva los rasgos de la figura, las etiquetas y el cartel originales. Cámara estable, movimiento de stop-motion y botellas apoyadas en la mesa. El texto y la voz van en el montaje.',
  guion: '¡Ey! Coquito cobró vida. Si lo ves, ¡pide tu agua de coco!',
}

const revision = [
  '0–1 s · Abre con movimiento de Coquito y muestra el producto desde el inicio.',
  '1–5 s · Coquito saluda y señala las botellas. Conserva el POPhablador físico y las etiquetas del material de referencia.',
  '5–8 s · Cierra con un primer plano en movimiento. Mantén el llamado «Pide tu agua de coco» legible al menos los últimos dos segundos.',
  'Antes de compartir · Escucha la voz femenina en español, revisa textos en móvil y verifica el MP4 vertical de 8 segundos.',
]

const campo = 'mt-1 w-full rounded-lg border border-crm-line bg-crm-soft p-3 text-crm-ink'
const boton = 'rounded-lg bg-crm-action px-4 py-2 font-semibold text-white hover:bg-crm-action-hover disabled:opacity-50'
type Accion = 'imagen' | 'video' | 'estado' | 'voz'
type Trabajo = { id: string; firma: string }

export default function EstudioContenido() {
  const [imagenPrompt, setImagenPrompt] = useState(prueba.imagen)
  const [videoPrompt, setVideoPrompt] = useState(prueba.video)
  const [guion, setGuion] = useState(prueba.guion)
  const [voz, setVoz] = useState('')
  const [referencia, setReferencia] = useState<File>()
  const [imagen, setImagen] = useState<Blob>()
  const [audio, setAudio] = useState<Blob>()
  const [trabajo, setTrabajo] = useState<Trabajo>()
  const [video, setVideo] = useState('')
  const [accion, setAccion] = useState<Accion>()
  const [mensaje, setMensaje] = useState('')
  const [error, setError] = useState('')
  const urlImagen = useUrl(imagen)
  const urlAudio = useUrl(audio)

  async function ejecutar(tipo: Accion) {
    setAccion(tipo)
    setError('')
    setMensaje('')
    const form = new FormData()
    form.set('accion', tipo)
    if (tipo === 'imagen' || tipo === 'video') {
      form.set('prompt', tipo === 'imagen' ? imagenPrompt : videoPrompt)
      const base = tipo === 'video' ? imagen ?? referencia : referencia
      if (base) form.set('referencia', base)
    }
    if (tipo === 'voz') {
      form.set('guion', guion)
      form.set('voz', voz)
    }
    if (tipo === 'estado' && trabajo) {
      form.set('id', trabajo.id)
      form.set('firma', trabajo.firma)
    }
    try {
      const res = await fetch('/api/contenido', { method: 'POST', body: form })
      if (!res.ok) throw new Error((await res.json()).error || 'No se pudo generar el contenido.')
      if (tipo === 'imagen') setImagen(await res.blob())
      if (tipo === 'voz') setAudio(await res.blob())
      if (tipo === 'video') {
        setTrabajo(await res.json())
        setVideo('')
        setMensaje('Animación enviada. Puedes consultar su estado desde aquí.')
      }
      if (tipo === 'estado') {
        const data = await res.json()
        if (data.estado === 'completed') {
          setVideo(data.url)
          setTrabajo(undefined)
          setMensaje('Animación lista.')
        } else if (['failed', 'nsfw', 'canceled', 'cancelled'].includes(data.estado)) {
          setTrabajo(undefined)
          throw new Error('Higgsfield no pudo completar la animación.')
        } else {
          setMensaje('La animación sigue en proceso.')
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo completar la solicitud.')
    } finally {
      setAccion(undefined)
    }
  }

  return (
    <main className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-8">
      <div>
        <h1 className="text-3xl font-bold">Estudio de contenido</h1>
        <p className="mt-2 text-crm-muted">Borrador · Mini Coquitos para el lanzamiento del POPhablador</p>
      </div>
      <p className="rounded-lg border border-crm-line bg-crm-panel p-4 text-sm">
        Puedes preparar la escena de multiplicación con la mascota. Carga la foto del POPhablador cuando esté disponible para preparar la revelación.
      </p>
      <section className="rounded-lg border border-crm-line bg-crm-panel p-4">
        <h2 className="font-bold">Guía de producción · Reel de 8 segundos</h2>
        <ol className="mt-2 list-inside list-decimal space-y-2 text-sm text-crm-muted">
          {revision.map(paso => <li key={paso}>{paso}</li>)}
        </ol>
      </section>
      <div className="grid gap-4 lg:grid-cols-3">
        <section className="space-y-4 rounded-xl border border-crm-line bg-crm-panel p-5">
          <h2 className="text-lg font-bold">Imagen · Gemini</h2>
          <label className="block text-sm">Imagen de referencia opcional
            <input type="file" accept="image/png,image/jpeg,image/webp" className={campo}
              onChange={e => setReferencia(e.target.files?.[0])} />
          </label>
          <label className="block text-sm">Dirección visual
            <textarea rows={7} value={imagenPrompt} onChange={e => setImagenPrompt(e.target.value)} maxLength={2500} className={campo} />
          </label>
          <button className={boton} disabled={!!accion || !imagenPrompt.trim()} onClick={() => ejecutar('imagen')}>
            {accion === 'imagen' ? 'Generando…' : 'Generar imagen'}
          </button>
          {urlImagen && <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={urlImagen} alt="Imagen generada para la pieza de Coquero" className="max-h-80 rounded-lg object-contain" />
            <a className="block text-crm-accent underline" href={urlImagen} download={`coquito.${imagen?.type.split('/')[1] ?? 'png'}`}>Descargar imagen</a>
          </>}
        </section>
        <section className="space-y-4 rounded-xl border border-crm-line bg-crm-panel p-5">
          <h2 className="text-lg font-bold">Animación · Higgsfield</h2>
          <p className="text-sm text-crm-muted">Usa la imagen generada o la referencia cargada en el primer panel.</p>
          <label className="block text-sm">Dirección de movimiento
            <textarea rows={7} value={videoPrompt} onChange={e => setVideoPrompt(e.target.value)} maxLength={2500} className={campo} />
          </label>
          <button className={boton} disabled={!!accion || !!trabajo || (!imagen && !referencia) || !videoPrompt.trim()}
            onClick={() => ejecutar('video')}>{accion === 'video' ? 'Enviando…' : 'Animar imagen'}</button>
          {trabajo && <button className="crm-control ml-2" disabled={!!accion} onClick={() => ejecutar('estado')}>Consultar estado</button>}
          {video && <video src={video} controls playsInline aria-label="Animación generada" className="max-h-80 rounded-lg" />}
          {video && <a href={video} target="_blank" rel="noreferrer" className="block text-crm-accent underline">Abrir video</a>}
        </section>
        <section className="space-y-4 rounded-xl border border-crm-line bg-crm-panel p-5">
          <h2 className="text-lg font-bold">Locución · ElevenLabs</h2>
          <label className="block text-sm">ID de voz en ElevenLabs
          <input value={voz} onChange={e => setVoz(e.target.value)} maxLength={80} className={campo} placeholder="Opcional · voz femenina de Gemini por defecto" />
          </label>
          <label className="block text-sm">Guion
            <textarea rows={4} value={guion} onChange={e => setGuion(e.target.value)} maxLength={600} className={campo} />
          </label>
          <button className={boton} disabled={!!accion || !guion.trim()} onClick={() => ejecutar('voz')}>
            {accion === 'voz' ? 'Generando…' : 'Generar locución'}
          </button>
          {urlAudio && <audio src={urlAudio} controls aria-label="Locución generada" className="w-full" />}
          {urlAudio && <a className="block text-crm-accent underline" href={urlAudio} download={audio?.type === 'audio/wav' ? 'coquito-locucion.wav' : 'coquito-locucion.mp3'}>Descargar locución</a>}
        </section>
      </div>
      {mensaje && <p role="status" className="text-crm-accent">{mensaje}</p>}
      {error && <p role="alert" className="text-crm-danger">{error}</p>}
      <BibliotecaContenido />
    </main>
  )
}

function useUrl(blob?: Blob) {
  const [url, setUrl] = useState('')
  useEffect(() => {
    if (!blob) return
    const resultado = URL.createObjectURL(blob)
    setUrl(resultado)
    return () => URL.revokeObjectURL(resultado)
  }, [blob])
  return url
}
