'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'

type Pieza = { name: string; id: string | null }

export default function BibliotecaContenido() {
  const [cliente] = useState(createClient)
  const [piezas, setPiezas] = useState<Pieza[]>([])
  const [archivo, setArchivo] = useState<File>()
  const [ocupado, setOcupado] = useState(false)
  const [mensaje, setMensaje] = useState('')
  const [error, setError] = useState('')
  const [enlace, setEnlace] = useState<{ nombre: string; url: string }>()

  useEffect(() => {
    let vigente = true
    cliente.storage.from('contenido-crm').list('', { limit: 50, sortBy: { column: 'created_at', order: 'desc' } })
      .then(({ data, error }) => {
        if (!vigente) return
        if (error) setError('No se pudo cargar la biblioteca.')
        else setPiezas(data)
      })
    return () => { vigente = false }
  }, [cliente])

  async function subir(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!archivo) return
    const form = e.currentTarget
    setError('')
    setMensaje('')
    if (archivo.size > 50 * 1024 * 1024) { setError('El tamaño máximo es de 50 MB.'); return }
    setOcupado(true)
    try {
      const { data: { user } } = await cliente.auth.getUser()
      if (!user) throw new Error()
      const nombre = archivo.name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-zA-Z0-9._-]/g, '_').slice(-120)
      const ruta = `${user.id}--${crypto.randomUUID()}--${nombre}`
      const { data, error } = await cliente.storage.from('contenido-crm').upload(ruta, archivo)
      if (error) throw error
      setPiezas(prev => [{ id: data.path, name: data.path }, ...prev].slice(0, 50))
      setArchivo(undefined)
      form.reset()
      setMensaje('Versión guardada para revisión del equipo.')
    } catch {
      setError('No se pudo guardar la pieza. Comprueba el formato e inténtalo de nuevo.')
    } finally { setOcupado(false) }
  }

  async function prepararEnlace(pieza: Pieza) {
    setError('')
    setEnlace(undefined)
    const { data, error } = await cliente.storage.from('contenido-crm').createSignedUrl(pieza.name, 300)
    if (error) setError('No se pudo abrir la pieza.')
    else setEnlace({ nombre: pieza.name, url: data.signedUrl })
  }

  return (
    <section className="space-y-4 rounded-xl border border-crm-line bg-crm-panel p-5">
      <h2 className="text-lg font-bold">Biblioteca del equipo</h2>
      <p className="text-sm text-crm-muted">Guarda una versión para que el equipo pueda verla en el CRM. MP4, WebM, JPG, PNG, MP3 o WAV, hasta 50 MB.</p>
      <form onSubmit={subir} className="flex flex-wrap items-end gap-3">
        <label className="grid gap-1 text-sm font-semibold">Archivo para revisión
          <input type="file" accept="video/mp4,video/webm,image/jpeg,image/png,image/webp,audio/mpeg,audio/wav"
            onChange={e => setArchivo(e.target.files?.[0])} />
        </label>
        <button className="crm-control" disabled={ocupado || !archivo}>{ocupado ? 'Guardando…' : 'Guardar versión'}</button>
      </form>
      {mensaje && <p role="status" className="text-sm text-crm-accent">{mensaje}</p>}
      {error && <p role="alert" className="text-sm text-crm-danger">{error}</p>}
      <ul className="divide-y divide-crm-line">
        {piezas.filter(p => p.id).map(p => (
          <li key={p.name} className="flex flex-wrap items-center justify-between gap-2 py-2">
            <span className="break-all text-sm">{p.name.split('--').slice(2).join('--')}</span>
            {enlace?.nombre === p.name
              ? <a className="crm-control" href={enlace.url} target="_blank" rel="noreferrer">Abrir archivo ↗</a>
              : <button className="crm-control" type="button" onClick={() => prepararEnlace(p)}>Preparar vista</button>}
          </li>
        ))}
      </ul>
    </section>
  )
}
