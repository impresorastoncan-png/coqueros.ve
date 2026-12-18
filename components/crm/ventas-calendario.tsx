'use client'

import { colorIndicador } from '@/lib/crm-colores'
import { useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import type { Venta, Producto } from '@/lib/types'
import VentaFormModal from './venta-form-modal'
import { deleteVenta } from '@/lib/actions/ventas'
import { emitirNotaDesdeVenta } from '@/lib/actions/consignaciones'
import { estadosPago } from '@/lib/consignaciones'

const MESES = ['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre']
const DIAS  = ['Dom','Lun','Mar','Mié','Jue','Vie','Sáb']

interface Props {
  anio: number
  mes: number  // 1-12
  ventas: Venta[]
  productos: Producto[]
  aliados: { id: string; nombre: string }[]
}

export default function VentasCalendario({ anio, mes, ventas, productos, aliados }: Props) {
  const router = useRouter()
  const [diaSeleccionado, setDiaSeleccionado] = useState<string | null>(null)
  const [showForm, setShowForm] = useState(false)
  const [fechaForm, setFechaForm] = useState<string>('')

  // Agrupar ventas por día (YYYY-MM-DD)
  const ventasPorDia = useMemo(() => {
    const map = new Map<string, Venta[]>()
    ventas.forEach(v => {
      const key = v.fecha.slice(0, 10)
      const arr = map.get(key) ?? []
      arr.push(v)
      map.set(key, arr)
    })
    return map
  }, [ventas])

  // Totales del mes
  const totales = useMemo(() => {
    let monto = 0, iva = 0, costo = 0, cantidad = 0
    ventas.forEach(v => {
      monto += Number(v.monto_total ?? 0)
      iva += Number(v.monto_iva ?? 0)
      costo += Number(v.costo_total ?? 0)
      cantidad++
    })
    return { monto, costo, ganancia: monto - iva - costo, cantidad, ticket: cantidad ? monto / cantidad : 0 }
  }, [ventas])

  const grid = useMemo(() => buildMonthGrid(anio, mes), [anio, mes])
  const ventasDelDia = diaSeleccionado ? (ventasPorDia.get(diaSeleccionado) ?? []) : []

  function abrirNuevaVenta(fecha: string) {
    setFechaForm(fecha)
    setShowForm(true)
  }

  function navegarMes(delta: number) {
    let m = mes + delta, y = anio
    if (m > 12) { m = 1; y++ }
    if (m < 1)  { m = 12; y-- }
    router.push(`/crm/ventas?anio=${y}&mes=${m}`)
  }

  const hoyIso = new Date().toISOString().slice(0, 10)

  return (
    <div className="grid grid-cols-1 lg:grid-cols-4 gap-4 sm:gap-6">
      {/* Calendario */}
      <div className="lg:col-span-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div>
            <h1 className="font-bebas text-2xl sm:text-3xl tracking-widest text-crm-ink">
              VENTAS · {MESES[mes - 1].toUpperCase()} {anio}
            </h1>
            <p className="text-crm-muted text-sm mt-0.5">Registra cada venta del mes con producto, cantidad y costo.</p>
          </div>
          <div className="flex items-center gap-1">
            <button onClick={() => navegarMes(-1)} aria-label="Mes anterior" className="w-10 h-10 rounded border border-crm-line text-crm-muted hover:bg-crm-soft transition-colors">←</button>
            <Link href="/crm/ventas" className="text-xs uppercase tracking-wider px-3 py-2.5 rounded text-crm-muted hover:bg-crm-soft">Hoy</Link>
            <button onClick={() => navegarMes(1)} aria-label="Mes siguiente" className="w-10 h-10 rounded border border-crm-line text-crm-muted hover:bg-crm-soft transition-colors">→</button>
          </div>
        </div>

        <div className="card-glass overflow-hidden">
          {/* Header días */}
          <div className="grid grid-cols-7 border-b border-crm-line bg-crm-panel">
            {DIAS.map(d => (
              <div key={d} className="text-center text-[10px] font-bold text-crm-muted uppercase tracking-widest py-2">
                {d}
              </div>
            ))}
          </div>
          {/* Grid */}
          <div className="grid grid-cols-7">
            {grid.map((cell, idx) => {
              if (!cell) return <div key={idx} className="min-h-[72px] sm:min-h-[92px] border-r border-b border-crm-line bg-crm-panel" />
              const fechaIso = `${anio}-${String(mes).padStart(2, '0')}-${String(cell).padStart(2, '0')}`
              const ventasDia = ventasPorDia.get(fechaIso) ?? []
              const montoDia = ventasDia.reduce((a, v) => a + Number(v.monto_total ?? 0), 0)
              const esHoy = fechaIso === hoyIso
              const activo = fechaIso === diaSeleccionado

              return (
                <button
                  key={idx}
                  onClick={() => setDiaSeleccionado(fechaIso)}
                  className={`min-h-[72px] sm:min-h-[92px] border-r border-b border-crm-line p-2 text-left transition-colors relative group ${
                    activo ? 'bg-crm-accent/20 ring-1 ring-inset ring-crm-accent/50' : 'hover:bg-crm-accent/10'
                  }`}
                >
                  <div className="flex items-start justify-between mb-1">
                    <span className={`text-xs font-bold ${esHoy ? 'text-crm-warning' : 'text-crm-muted'}`}>{cell}</span>
                    {ventasDia.length > 0 && (
                      <span className="text-[9px] bg-crm-accent/25 text-crm-accent px-1.5 py-0.5 rounded-full font-bold">
                        {ventasDia.length}
                      </span>
                    )}
                  </div>
                  {montoDia > 0 && (
                    <div className="text-[11px] text-crm-accent font-bold">${montoDia.toFixed(0)}</div>
                  )}
                </button>
              )
            })}
          </div>
        </div>
      </div>

      {/* Panel lateral */}
      <div className="lg:col-span-1 space-y-4">
        {/* Totales del mes */}
        <div className="card-glass p-5">
          <h3 className="font-bebas text-lg tracking-widest text-crm-ink mb-4">TOTALES DEL MES</h3>
          <div className="space-y-3">
            <Kpi label="Ventas" value={`$${totales.monto.toFixed(2)}`} color="#6FB04A" />
            <Kpi label="Costo"  value={`$${totales.costo.toFixed(2)}`} color="#FDC829" />
            <div className="border-t border-crm-line pt-3 mt-2">
              <Kpi label="Ganancia" value={`$${totales.ganancia.toFixed(2)}`} color="#6FB04A" big />
            </div>
            <div className="grid grid-cols-2 gap-3 pt-2 border-t border-crm-line">
              <div>
                <div className="text-[10px] font-bold text-crm-muted uppercase tracking-wider">Transacciones</div>
                <div className="text-lg font-bold text-crm-muted">{totales.cantidad}</div>
              </div>
              <div>
                <div className="text-[10px] font-bold text-crm-muted uppercase tracking-wider">Ticket prom.</div>
                <div className="text-lg font-bold text-crm-muted">${totales.ticket.toFixed(2)}</div>
              </div>
            </div>
          </div>
        </div>

        {/* Día seleccionado */}
        <div className="card-glass p-5">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-bebas text-lg tracking-widest text-crm-ink">
              {diaSeleccionado ? formatoFecha(diaSeleccionado) : 'Elige un día'}
            </h3>
            {diaSeleccionado && (
              <button
                onClick={() => abrirNuevaVenta(diaSeleccionado)}
                className="text-xs font-semibold uppercase tracking-wider px-3 py-1.5 rounded bg-crm-action hover:bg-crm-action-hover text-white transition-colors"
              >
                + Venta
              </button>
            )}
          </div>
          {!diaSeleccionado && <p className="text-sm text-crm-muted italic">Click en un día del calendario para ver o registrar ventas.</p>}
          {diaSeleccionado && ventasDelDia.length === 0 && <p className="text-sm text-crm-muted italic">Sin ventas en este día.</p>}
          {diaSeleccionado && ventasDelDia.length > 0 && (
            <div className="space-y-2">
              {ventasDelDia.map(v => (
                <div key={v.id} className="bg-crm-canvas border border-crm-line rounded p-3 group">
                  <div className="flex items-start justify-between mb-1">
                    <span className="text-sm font-semibold text-crm-ink">
                      {v.aliado?.nombre ?? <span className="text-crm-muted italic">Venta directa</span>}
                      {v.estado_pago && v.estado_pago !== 'pagada' && <span className="ml-2 rounded bg-crm-warning/15 px-2 py-1 text-xs text-crm-warning">{estadosPago[v.estado_pago]}</span>}
                    </span>
                    <span className="text-sm font-bold text-crm-accent">${Number(v.monto_total ?? 0).toFixed(2)}</span>
                  </div>
                  {Number(v.monto_iva ?? 0) > 0 && <p className="mb-1 text-xs text-crm-muted">
                    Subtotal ${(Number(v.monto_total) - Number(v.monto_iva)).toFixed(2)} · IVA ({v.tasa_iva} %) ${Number(v.monto_iva).toFixed(2)}
                  </p>}
                  <AccesoNota ventaId={v.id} />
                  <div className="space-y-0.5">
                    {(v.items ?? []).map(it => (
                      <div key={it.id} className="text-xs text-crm-muted flex justify-between gap-2">
                        <span className="truncate">
                          {it.cantidad} × {it.producto ? `${it.producto.nombre} ${it.producto.presentacion}` : (it.descripcion ?? '—')}
                        </span>
                        <span className="text-crm-muted shrink-0">${Number(it.subtotal ?? 0).toFixed(2)}</span>
                      </div>
                    ))}
                  </div>
                  <div className="flex items-center justify-between mt-2 pt-2 border-t border-crm-line">
                    <span className="text-[10px] text-crm-muted uppercase tracking-wider">
                      {v.metodo_pago ?? '—'} · costo ${Number(v.costo_total ?? 0).toFixed(2)}
                    </span>
                    <button
                      onClick={async () => {
                        if (!confirm('¿Eliminar esta venta?')) return
                        await deleteVenta(v.id)
                        router.refresh()
                      }}
                      className="text-crm-danger hover:text-crm-danger opacity-0 group-hover:opacity-100 transition-opacity text-xs"
                    >
                      Eliminar
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {showForm && (
        <VentaFormModal
          fecha={fechaForm}
          productos={productos}
          aliados={aliados}
          onClose={() => setShowForm(false)}
          onSaved={() => { setShowForm(false); router.refresh() }}
        />
      )}
    </div>
  )
}

function AccesoNota({ ventaId }: { ventaId: string }) {
  const router = useRouter()
  const [ocupado, setOcupado] = useState(false)
  const [error, setError] = useState('')

  async function abrir() {
    setOcupado(true)
    setError('')
    try {
      const resultado = await emitirNotaDesdeVenta(ventaId)
      if (!resultado.id) throw new Error(resultado.error)
      router.push(`/crm/notas/${resultado.id}`)
    } catch (error) {
      setError(error instanceof Error ? error.message : 'No se pudo abrir la nota.')
    } finally {
      setOcupado(false)
    }
  }

  return <div className="mb-2">
    <button type="button" onClick={abrir} disabled={ocupado}
      className="min-h-10 rounded border border-crm-line bg-crm-panel px-2 text-xs font-semibold text-crm-muted disabled:opacity-50">
      {ocupado ? 'Abriendo…' : '🧾 Nota de entrega'}
    </button>
    {error && <p role="alert" className="text-xs text-crm-danger">{error}</p>}
  </div>
}

function Kpi({ label, value, color, big }: { label: string; value: string; color: string; big?: boolean }) {
  return (
    <div>
      <div className="text-[10px] font-bold text-crm-muted uppercase tracking-wider mb-0.5">{label}</div>
      <div className={`${big ? 'text-2xl' : 'text-lg'} font-bold`} style={{ color: colorIndicador(color) }}>{value}</div>
    </div>
  )
}

function formatoFecha(iso: string) {
  const d = new Date(iso + 'T00:00:00')
  return d.toLocaleDateString('es-VE', { weekday: 'long', day: 'numeric', month: 'short' })
}

function buildMonthGrid(anio: number, mes: number): (number | null)[] {
  const primerDia = new Date(anio, mes - 1, 1).getDay()  // 0=Dom
  const diasEnMes = new Date(anio, mes, 0).getDate()
  const cells: (number | null)[] = []
  for (let i = 0; i < primerDia; i++) cells.push(null)
  for (let d = 1; d <= diasEnMes; d++) cells.push(d)
  while (cells.length % 7 !== 0) cells.push(null)
  return cells
}
