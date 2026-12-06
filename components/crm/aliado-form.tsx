'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { crearAliado, actualizarAliado } from '@/lib/actions/aliados'
import { MODELOS_NEGOCIO, type Aliado, type ModeloNegocio, type PipelineStage, type Producto } from '@/lib/types'

const TIPOS = ['cafetería', 'restaurante', 'gimnasio', 'pilates-yoga', 'market', 'otro'] as const
const ZONAS = ['Chacao', 'Altamira', 'La Castellana', 'Los Palos Grandes', 'Las Mercedes', 'Otra']

export default function AliadoForm({
  aliado,
  stages,
  productos = [],
  onGuardado,
  onCancelar,
}: {
  aliado?: Aliado
  stages: PipelineStage[]
  productos?: Pick<Producto, 'id' | 'nombre' | 'presentacion' | 'activo'>[]
  onGuardado?: () => void
  onCancelar?: () => void
}) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)

  const [form, setForm] = useState({
    nombre: aliado?.nombre ?? '',
    modelo_negocio: (aliado?.modelo_negocio ?? '') as ModeloNegocio | '',
    tipo: aliado?.tipo ?? 'cafetería',
    zona: aliado?.zona ?? '',
    direccion: aliado?.direccion ?? '',
    pipeline_stage_id: aliado ? aliado.pipeline_stage_id ?? '' : stages[0]?.id ?? '',
    producto_principal_id: aliado?.producto_principal_id ?? '',
    producto_interes_id: aliado?.producto_interes_id ?? '',
    rif: aliado?.rif ?? '',
    razon_social: aliado?.razon_social ?? '',
    tiene_nevera: aliado?.tiene_nevera ?? false,
    notas: aliado?.notas ?? '',
    lat: aliado?.lat?.toString() ?? '',
    lng: aliado?.lng?.toString() ?? '',
  })

  const stageActual = stages.find(s => s.id === form.pipeline_stage_id)
  const esActivo = stageActual?.nombre === 'Activo'

  function set(field: string, value: unknown) {
    setForm(f => ({ ...f, [field]: value }))
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    startTransition(async () => {
      try {
        const etapa = form.pipeline_stage_id || null
        const mismaEtapa = aliado?.pipeline_stage_id === etapa
        const payload = {
          ...form,
          modelo_negocio: form.modelo_negocio || null,
          pipeline_stage_id: etapa,
          lat: form.lat ? parseFloat(form.lat) : null,
          lng: form.lng ? parseFloat(form.lng) : null,
          producto_principal_id: esActivo || mismaEtapa ? form.producto_principal_id || null : null,
          producto_interes_id: !esActivo || mismaEtapa ? form.producto_interes_id || null : null,
        }
        if (aliado) {
          await actualizarAliado(aliado.id, payload)
          if (onGuardado) onGuardado()
          else router.refresh()
        } else {
          await crearAliado(payload as Parameters<typeof crearAliado>[0])
          router.push('/crm/aliados')
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Error al guardar')
      }
    })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5 max-w-2xl">
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="grid gap-1 text-xs font-semibold text-crm-muted">RIF
          <input value={form.rif} onChange={e => set('rif', e.target.value)} placeholder="J-12345678-9" className="w-full rounded border border-crm-line bg-crm-soft px-3 py-2 text-sm text-crm-ink" />
        </label>
        <label className="grid gap-1 text-xs font-semibold text-crm-muted">Razón social
          <input value={form.razon_social} onChange={e => set('razon_social', e.target.value)} className="w-full rounded border border-crm-line bg-crm-soft px-3 py-2 text-sm text-crm-ink" />
        </label>
        <label className="grid gap-1 text-xs font-semibold text-crm-muted">Modelo de negocio
          <select value={form.modelo_negocio} onChange={e => set('modelo_negocio', e.target.value as ModeloNegocio | '')}
            className="w-full rounded border border-crm-line bg-crm-soft px-3 py-2 text-sm text-crm-ink">
            <option value="">Sin definir</option>
            {Object.entries(MODELOS_NEGOCIO).map(([valor, etiqueta]) => <option key={valor} value={valor}>{etiqueta}</option>)}
          </select>
        </label>
      </div>
      {/* Nombre */}
      <div>
        <label className="block text-xs font-semibold text-crm-muted uppercase tracking-wider mb-1.5">Nombre del local *</label>
        <input
          required
          value={form.nombre}
          onChange={e => set('nombre', e.target.value)}
          placeholder="Ej. Café Altamira"
          className="w-full bg-crm-soft border border-crm-line rounded-md px-3 py-2.5 text-crm-ink text-sm placeholder-crm-muted focus:outline-none focus:border-crm-accent transition-colors"
        />
      </div>

      {/* Tipo + Zona */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-semibold text-crm-muted uppercase tracking-wider mb-1.5">Tipo *</label>
          <select
            required
            value={form.tipo}
            onChange={e => set('tipo', e.target.value)}
            className="w-full bg-crm-soft border border-crm-line rounded-md px-3 py-2.5 text-crm-ink text-sm focus:outline-none focus:border-crm-accent transition-colors"
          >
            {TIPOS.map(t => <option key={t} value={t} className="capitalize">{t}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-xs font-semibold text-crm-muted uppercase tracking-wider mb-1.5">Zona *</label>
          <select
            value={form.zona}
            onChange={e => set('zona', e.target.value)}
            className="w-full bg-crm-soft border border-crm-line rounded-md px-3 py-2.5 text-crm-ink text-sm focus:outline-none focus:border-crm-accent transition-colors"
          >
            <option value="">Seleccionar zona</option>
            {aliado?.zona && !ZONAS.includes(aliado.zona) && <option value={aliado.zona}>{aliado.zona}</option>}
            {ZONAS.map(z => <option key={z} value={z}>{z}</option>)}
          </select>
        </div>
      </div>

      {/* Dirección */}
      <div>
        <label className="block text-xs font-semibold text-crm-muted uppercase tracking-wider mb-1.5">Dirección</label>
        <input
          value={form.direccion}
          onChange={e => set('direccion', e.target.value)}
          placeholder="Ej. Av. Altamira Sur, CC Líder, Local 12"
          className="w-full bg-crm-soft border border-crm-line rounded-md px-3 py-2.5 text-crm-ink text-sm placeholder-crm-muted focus:outline-none focus:border-crm-accent transition-colors"
        />
      </div>

      {/* Coordenadas para el mapa */}
      <div>
        <label className="block text-xs font-semibold text-crm-muted uppercase tracking-wider mb-1.5">
          Coordenadas GPS <span className="text-crm-muted normal-case font-normal">(para el mapa de ruta)</span>
        </label>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <input
            value={form.lat}
            onChange={e => set('lat', e.target.value)}
            placeholder="Latitud  ej. 10.4917"
            className="w-full bg-crm-soft border border-crm-line rounded-md px-3 py-2.5 text-crm-ink text-sm placeholder-crm-muted focus:outline-none focus:border-crm-accent transition-colors font-mono"
          />
          <input
            value={form.lng}
            onChange={e => set('lng', e.target.value)}
            placeholder="Longitud ej. -66.8513"
            className="w-full bg-crm-soft border border-crm-line rounded-md px-3 py-2.5 text-crm-ink text-sm placeholder-crm-muted focus:outline-none focus:border-crm-accent transition-colors font-mono"
          />
        </div>
        <p className="text-[10px] text-crm-muted mt-1">
          Abre Google Maps, haz clic derecho sobre el local y copia las coordenadas.
        </p>
      </div>

      {/* Stage + Nevera */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-semibold text-crm-muted uppercase tracking-wider mb-1.5">Etapa del pipeline</label>
          <select
            value={form.pipeline_stage_id}
            onChange={e => set('pipeline_stage_id', e.target.value)}
            className="w-full bg-crm-soft border border-crm-line rounded-md px-3 py-2.5 text-crm-ink text-sm focus:outline-none focus:border-crm-accent transition-colors"
          >
            <option value="">Sin etapa</option>
            {stages.map(s => <option key={s.id} value={s.id}>{s.nombre}</option>)}
          </select>
        </div>
        <div className="flex items-end pb-1">
          <label className="flex items-center gap-3 cursor-pointer">
            <div
              onClick={() => set('tiene_nevera', !form.tiene_nevera)}
              className={`w-10 h-6 rounded-full transition-colors flex items-center ${form.tiene_nevera ? 'bg-crm-action' : 'bg-[#6E3F22]/60'}`}
            >
              <div className={`w-4 h-4 bg-white rounded-full shadow transition-transform mx-1 ${form.tiene_nevera ? 'translate-x-4' : 'translate-x-0'}`} />
            </div>
            <span className="text-sm text-crm-muted">Nevera colocada</span>
          </label>
        </div>
      </div>

      {/* Producto principal — solo si el aliado está en etapa Activo */}
      {esActivo && (
        <div className="bg-crm-accent/5 border border-crm-accent/30 rounded-md p-3">
          <label className="block text-xs font-semibold text-crm-accent uppercase tracking-wider mb-1.5">
            Producto principal de la alianza
            <span className="text-crm-muted normal-case font-normal ml-1">(SKU insignia del aliado activo)</span>
          </label>
          <select
            value={form.producto_principal_id}
            onChange={e => set('producto_principal_id', e.target.value)}
            className="w-full bg-crm-soft border border-crm-line rounded-md px-3 py-2.5 text-crm-ink text-sm focus:outline-none focus:border-crm-accent transition-colors"
          >
            <option value="">— Sin definir —</option>
            {productos.filter(p => p.activo || p.id === aliado?.producto_principal_id).map(p => (
              <option key={p.id} value={p.id}>
                {p.nombre} · {p.presentacion}
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Producto de interés — solo si el aliado NO está en etapa Activo */}
      {!esActivo && (
        <div className="bg-crm-warning/5 border border-crm-warning/30 rounded-md p-3">
          <label className="block text-xs font-semibold text-crm-warning uppercase tracking-wider mb-1.5">
            Producto de interés
            <span className="text-crm-muted normal-case font-normal ml-1">(SKU que el prospecto quiere probar / vender)</span>
          </label>
          <select
            value={form.producto_interes_id}
            onChange={e => set('producto_interes_id', e.target.value)}
            className="w-full bg-crm-soft border border-crm-line rounded-md px-3 py-2.5 text-crm-ink text-sm focus:outline-none focus:border-crm-accent transition-colors"
          >
            <option value="">— Sin definir —</option>
            {productos.filter(p => p.activo || p.id === aliado?.producto_interes_id).map(p => (
              <option key={p.id} value={p.id}>
                {p.nombre} · {p.presentacion}
              </option>
            ))}
          </select>
          <p className="text-[10px] text-crm-muted mt-1">
            Al pasar a etapa Activo, define el producto principal manualmente.
          </p>
        </div>
      )}

      {/* Notas */}
      <div>
        <label className="block text-xs font-semibold text-crm-muted uppercase tracking-wider mb-1.5">Notas internas</label>
        <textarea
          value={form.notas}
          onChange={e => set('notas', e.target.value)}
          rows={3}
          placeholder="Horarios de entrega, persona de contacto preferida, observaciones..."
          className="w-full bg-crm-soft border border-crm-line rounded-md px-3 py-2.5 text-crm-ink text-sm placeholder-crm-muted focus:outline-none focus:border-crm-accent transition-colors resize-none"
        />
      </div>

      {error && (
        <p role="alert" className="text-crm-danger text-sm bg-red-400/10 border border-crm-danger/20 rounded-md px-3 py-2">{error}</p>
      )}

      <div className="flex flex-wrap gap-3 pt-2">
        <button
          type="submit"
          disabled={pending}
          className="bg-crm-action hover:bg-crm-action-hover disabled:opacity-60 text-white font-semibold text-sm tracking-wider uppercase px-6 py-2.5 rounded-md transition-colors"
        >
          {pending ? 'Guardando...' : aliado ? 'Guardar cambios' : 'Crear aliado'}
        </button>
        <button
          type="button"
          onClick={onCancelar ?? (() => router.back())}
          disabled={pending}
          className="text-crm-muted hover:text-crm-ink border border-crm-line hover:border-crm-line text-sm font-medium px-6 py-2.5 rounded-md transition-colors"
        >
          Cancelar
        </button>
      </div>
    </form>
  )
}
