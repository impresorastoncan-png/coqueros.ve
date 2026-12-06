'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import type { Ingrediente, Proveedor } from '@/lib/types'
import { upsertIngrediente } from '@/lib/actions/productos'

interface Props {
  ingredientes: (Ingrediente & { proveedor: { id: string; nombre: string } | null })[]
  proveedores: Proveedor[]
}

const CATEGORIAS = ['materia-prima', 'empaque', 'etiqueta', 'otro']

export default function IngredientesTable({ ingredientes, proveedores }: Props) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const [editing, setEditing] = useState<string | null>(null)
  const [showNew, setShowNew] = useState(false)

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    startTransition(async () => {
      await upsertIngrediente(fd)
      setEditing(null)
      setShowNew(false)
      router.refresh()
    })
  }

  return (
    <div>
      <div className="mb-4 flex justify-end">
        <button
          onClick={() => { setShowNew(v => !v); setEditing(null) }}
          className="bg-crm-action hover:bg-crm-action-hover text-white text-xs font-semibold uppercase tracking-wider px-4 py-2 rounded transition-colors"
        >
          {showNew ? 'Cancelar' : '+ Nuevo ingrediente'}
        </button>
      </div>

      {showNew && (
        <div className="mb-4 bg-crm-panel border border-crm-accent/40 rounded-lg p-4">
          <IngredienteForm proveedores={proveedores} onSubmit={handleSubmit} pending={pending} />
        </div>
      )}

      <div className="bg-crm-panel border border-crm-line rounded-lg overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-crm-line bg-crm-soft">
              <th className="text-left px-4 py-2 text-[10px] font-bold text-crm-muted uppercase tracking-widest">Nombre</th>
              <th className="text-left px-4 py-2 text-[10px] font-bold text-crm-muted uppercase tracking-widest">Categoría</th>
              <th className="text-left px-4 py-2 text-[10px] font-bold text-crm-muted uppercase tracking-widest">Unidad</th>
              <th className="text-right px-4 py-2 text-[10px] font-bold text-crm-muted uppercase tracking-widest">Costo</th>
              <th className="text-left px-4 py-2 text-[10px] font-bold text-crm-muted uppercase tracking-widest">Proveedor</th>
              <th className="px-4 py-2"></th>
            </tr>
          </thead>
          <tbody>
            {ingredientes.length === 0 && (
              <tr><td colSpan={6} className="px-4 py-8 text-center text-crm-muted italic">Sin ingredientes registrados aún.</td></tr>
            )}
            {ingredientes.map(ing => (
              editing === ing.id ? (
                <tr key={ing.id}>
                  <td colSpan={6} className="p-4 bg-crm-soft">
                    <IngredienteForm ingrediente={ing} proveedores={proveedores} onSubmit={handleSubmit} pending={pending} onCancel={() => setEditing(null)} />
                  </td>
                </tr>
              ) : (
                <tr key={ing.id} className="border-b border-crm-line hover:bg-crm-accent/5 group">
                  <td className="px-4 py-2.5 font-semibold text-crm-ink">{ing.nombre}</td>
                  <td className="px-4 py-2.5 text-crm-muted capitalize">{ing.categoria ?? '—'}</td>
                  <td className="px-4 py-2.5 text-crm-muted">{ing.unidad ?? '—'}</td>
                  <td className="px-4 py-2.5 text-right text-crm-muted">{ing.costo_unitario != null ? `$${ing.costo_unitario}` : '—'}</td>
                  <td className="px-4 py-2.5 text-crm-muted">{ing.proveedor?.nombre ?? '—'}</td>
                  <td className="px-4 py-2.5 text-right">
                    <button onClick={() => setEditing(ing.id)} className="text-xs text-crm-accent hover:underline">Editar</button>
                  </td>
                </tr>
              )
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

function IngredienteForm({
  ingrediente, proveedores, onSubmit, pending, onCancel,
}: {
  ingrediente?: Ingrediente
  proveedores: Proveedor[]
  onSubmit: (e: React.FormEvent<HTMLFormElement>) => void
  pending: boolean
  onCancel?: () => void
}) {
  return (
    <form onSubmit={onSubmit} className="space-y-3">
      {ingrediente && <input type="hidden" name="id" value={ingrediente.id} />}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
        <input name="nombre" defaultValue={ingrediente?.nombre} required placeholder="Nombre" className="col-span-2 bg-crm-panel border border-crm-line rounded px-3 py-2 text-sm text-crm-ink" />
        <select name="categoria" defaultValue={ingrediente?.categoria ?? ''} className="bg-crm-panel border border-crm-line rounded px-3 py-2 text-sm text-crm-ink">
          <option value="">Categoría</option>
          {CATEGORIAS.map(c => <option key={c} value={c} className="capitalize">{c}</option>)}
        </select>
        <input name="unidad" defaultValue={ingrediente?.unidad ?? ''} placeholder="Unidad (kg, L...)" className="bg-crm-panel border border-crm-line rounded px-3 py-2 text-sm text-crm-ink" />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <input name="costo_unitario" type="number" step="0.0001" defaultValue={ingrediente?.costo_unitario ?? ''} placeholder="Costo por unidad" className="bg-crm-panel border border-crm-line rounded px-3 py-2 text-sm text-crm-ink" />
        <select name="proveedor_id" defaultValue={ingrediente?.proveedor_id ?? ''} className="col-span-2 bg-crm-panel border border-crm-line rounded px-3 py-2 text-sm text-crm-ink">
          <option value="">Sin proveedor</option>
          {proveedores.map(p => <option key={p.id} value={p.id}>{p.nombre}</option>)}
        </select>
      </div>
      <textarea name="notas" defaultValue={ingrediente?.notas ?? ''} rows={2} placeholder="Notas" className="w-full bg-crm-panel border border-crm-line rounded px-3 py-2 text-sm text-crm-ink" />
      <div className="flex gap-2">
        <button type="submit" disabled={pending} className="bg-crm-action hover:bg-crm-action-hover text-white text-xs font-semibold uppercase tracking-wider px-4 py-2 rounded disabled:opacity-60">
          {pending ? 'Guardando...' : 'Guardar'}
        </button>
        {onCancel && <button type="button" onClick={onCancel} className="text-xs text-crm-muted px-4 py-2">Cancelar</button>}
      </div>
    </form>
  )
}
