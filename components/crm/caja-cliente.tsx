'use client'

import { colorIndicador } from '@/lib/crm-colores'
import { useMemo, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { createMovimiento, deleteMovimiento } from '@/lib/actions/caja'
import {
  CATEGORIAS_INGRESO,
  CATEGORIAS_EGRESO,
  LABEL_CATEGORIA_CAJA,
  type CajaMovimiento,
  type CajaTipo,
  type MetodoPago,
} from '@/lib/types'

const MESES = ['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre']

const METODOS_PAGO: { value: MetodoPago; label: string }[] = [
  { value: 'efectivo-usd',   label: 'Efectivo USD' },
  { value: 'efectivo-bs',    label: 'Efectivo Bs' },
  { value: 'transferencia',  label: 'Transferencia' },
  { value: 'pago-movil',     label: 'Pago móvil' },
  { value: 'zelle',          label: 'Zelle' },
  { value: 'binance',        label: 'Binance' },
  { value: 'otro',           label: 'Otro' },
]

interface Props {
  anio: number
  mes: number
  movimientos: CajaMovimiento[]
  saldoTotal: number
  ingresosMes: number
  egresosMes: number
  netoMes: number
}

type Filtro = 'todos' | 'ingresos' | 'egresos'

export default function CajaCliente({ anio, mes, movimientos, saldoTotal, ingresosMes, egresosMes, netoMes }: Props) {
  const router = useRouter()
  const [showForm, setShowForm] = useState(false)
  const [filtro, setFiltro] = useState<Filtro>('todos')
  const [categoriaFiltro, setCategoriaFiltro] = useState<string>('')

  const filtradas = useMemo(() => {
    return movimientos.filter(m => {
      if (filtro === 'ingresos' && m.tipo !== 'ingreso') return false
      if (filtro === 'egresos' && m.tipo !== 'egreso') return false
      if (categoriaFiltro && m.categoria !== categoriaFiltro) return false
      return true
    })
  }, [movimientos, filtro, categoriaFiltro])

  const categoriasEnUso = useMemo(() => {
    return Array.from(new Set(movimientos.map(m => m.categoria))).sort()
  }, [movimientos])

  function navegarMes(delta: number) {
    let m = mes + delta, y = anio
    if (m > 12) { m = 1; y++ }
    if (m < 1)  { m = 12; y-- }
    router.push(`/crm/caja?anio=${y}&mes=${m}`)
  }

  return (
    <>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="font-bebas text-2xl sm:text-3xl tracking-widest text-crm-ink">
            CAJA · {MESES[mes - 1].toUpperCase()} {anio}
          </h1>
          <p className="text-crm-muted text-sm mt-0.5">Ingresos, egresos y saldo neto. Las ventas se registran automáticamente.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button onClick={() => navegarMes(-1)} aria-label="Mes anterior" className="w-10 h-10 rounded border border-crm-line text-crm-muted hover:bg-crm-soft transition-colors">←</button>
          <Link href="/crm/caja" className="text-xs uppercase tracking-wider px-3 py-2.5 rounded text-crm-muted hover:bg-crm-soft">Hoy</Link>
          <button onClick={() => navegarMes(1)} aria-label="Mes siguiente" className="w-10 h-10 rounded border border-crm-line text-crm-muted hover:bg-crm-soft transition-colors">→</button>
          <button
            onClick={() => setShowForm(true)}
            className="ml-auto sm:ml-2 bg-crm-action hover:bg-crm-action-hover text-white text-xs font-semibold uppercase tracking-wider px-4 py-2.5 rounded transition-colors shadow-sm"
          >
            <span className="sm:hidden">+ Nuevo</span>
            <span className="hidden sm:inline">+ Nuevo movimiento</span>
          </button>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <Kpi title="SALDO ACTUAL" subtitle="histórico neto" value={saldoTotal} color={saldoTotal >= 0 ? '#6FB04A' : '#ef4444'} icon="💰" />
        <Kpi title="INGRESOS MES" subtitle="ventas + aportes" value={ingresosMes} color="#6FB04A" icon="⬆" />
        <Kpi title="EGRESOS MES" subtitle="restock + gastos" value={egresosMes} color="#ef4444" icon="⬇" />
        <Kpi title="GANANCIA NETA MES" subtitle="ingresos − egresos" value={netoMes} color={netoMes >= 0 ? '#FDC829' : '#ef4444'} icon="🎯" />
      </div>

      {/* Filtros */}
      <div className="flex flex-wrap items-center gap-2 mb-4">
        <FiltroBtn label="Todos"    active={filtro === 'todos'}    onClick={() => setFiltro('todos')} />
        <FiltroBtn label="Ingresos" active={filtro === 'ingresos'} onClick={() => setFiltro('ingresos')} tone="verde" />
        <FiltroBtn label="Egresos"  active={filtro === 'egresos'}  onClick={() => setFiltro('egresos')} tone="rojo" />
        {categoriasEnUso.length > 0 && (
          <select
            value={categoriaFiltro}
            onChange={e => setCategoriaFiltro(e.target.value)}
            className="text-xs bg-crm-canvas border border-crm-line rounded px-3 py-1.5 text-crm-ink"
          >
            <option value="">Todas las categorías</option>
            {categoriasEnUso.map(c => (
              <option key={c} value={c}>{LABEL_CATEGORIA_CAJA[c as keyof typeof LABEL_CATEGORIA_CAJA] ?? c}</option>
            ))}
          </select>
        )}
        <div className="ml-auto text-xs text-crm-muted">{filtradas.length} movimientos</div>
      </div>

      {/* Tabla */}
      {filtradas.length === 0 ? (
        <div className="card-glass p-12 text-center">
          <div className="text-4xl mb-3">💸</div>
          <p className="text-crm-muted text-sm">Sin movimientos en este mes.</p>
        </div>
      ) : (
        <div className="card-glass overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-crm-panel text-[10px] uppercase tracking-widest text-crm-muted">
                <tr>
                  <th className="text-left px-4 py-3">Fecha</th>
                  <th className="text-left px-4 py-3">Tipo</th>
                  <th className="text-left px-4 py-3">Categoría</th>
                  <th className="text-right px-4 py-3">Monto</th>
                  <th className="text-left px-4 py-3">Método</th>
                  <th className="text-left px-4 py-3">Descripción</th>
                  <th className="text-right px-4 py-3">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-crm-line">
                {filtradas.map(m => <MovimientoRow key={m.id} m={m} />)}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {showForm && <NuevoMovimientoModal onClose={() => setShowForm(false)} />}
    </>
  )
}

// ─── Componentes internos ─────────────────────────────────────────────────────

function Kpi({ title, subtitle, value, color, icon }: { title: string; subtitle: string; value: number; color: string; icon: string }) {
  return (
    <div className="card-glass p-5">
      <div className="flex items-center justify-between mb-3">
        <span className="text-xs font-semibold text-crm-muted uppercase tracking-wider">{title}</span>
        <span className="text-xl">{icon}</span>
      </div>
      <div className="text-3xl font-bold" style={{ color: colorIndicador(color) }}>${value.toFixed(2)}</div>
      <div className="text-xs text-crm-muted mt-1.5">{subtitle}</div>
    </div>
  )
}

function FiltroBtn({ label, active, onClick, tone = 'neutral' }: { label: string; active: boolean; onClick: () => void; tone?: 'neutral' | 'verde' | 'rojo' }) {
  const activeColors = tone === 'verde'
    ? 'border-crm-accent/60 bg-crm-accent/15 text-crm-accent'
    : tone === 'rojo'
      ? 'border-crm-danger/60 bg-crm-danger/15 text-crm-danger'
      : 'border-crm-line bg-crm-canvas text-crm-ink'
  return (
    <button
      onClick={onClick}
      className={`text-xs px-3 py-1.5 rounded-md border transition-colors ${
        active ? activeColors : 'border-crm-line text-crm-muted hover:border-crm-line'
      }`}
    >
      {label}
    </button>
  )
}

function MovimientoRow({ m }: { m: CajaMovimiento }) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const esIngreso = m.tipo === 'ingreso'
  const esAuto = m.origen === 'venta-auto'
  const categoriaLabel = LABEL_CATEGORIA_CAJA[m.categoria as keyof typeof LABEL_CATEGORIA_CAJA] ?? m.categoria

  function onDelete() {
    if (!confirm('¿Borrar este movimiento?')) return
    startTransition(async () => {
      try {
        await deleteMovimiento(m.id)
        router.refresh()
      } catch (e) {
        alert(e instanceof Error ? e.message : 'Error al borrar')
      }
    })
  }

  return (
    <tr>
      <td className="px-4 py-2.5 text-crm-muted text-xs whitespace-nowrap">
        {new Date(m.fecha + 'T00:00:00').toLocaleDateString('es-VE', { day: '2-digit', month: 'short' })}
      </td>
      <td className="px-4 py-2.5">
        <span className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase tracking-wider ${
          esIngreso
            ? 'bg-crm-accent/15 text-crm-accent border border-crm-accent/30'
            : 'bg-crm-danger/15 text-crm-danger border border-crm-danger/30'
        }`}>
          {esIngreso ? '↑ Ingreso' : '↓ Egreso'}
        </span>
      </td>
      <td className="px-4 py-2.5 text-crm-ink text-sm">{categoriaLabel}</td>
      <td className={`px-4 py-2.5 text-right font-bold ${esIngreso ? 'text-crm-accent' : 'text-crm-danger'}`}>
        {esIngreso ? '+' : '−'}${Number(m.monto).toFixed(2)}
      </td>
      <td className="px-4 py-2.5 text-crm-muted text-xs capitalize">{m.metodo_pago?.replace('-', ' ') ?? '—'}</td>
      <td className="px-4 py-2.5 text-crm-muted text-xs">
        <div className="flex items-center gap-2">
          {esAuto && (
            <span className="text-[9px] font-bold bg-crm-info/15 text-crm-info border border-crm-info/30 px-1.5 py-0.5 rounded uppercase tracking-wider">auto</span>
          )}
          <span>{m.descripcion ?? '—'}</span>
        </div>
      </td>
      <td className="px-4 py-2.5 text-right">
        {esAuto ? (
          <span className="text-[10px] text-crm-muted">venta</span>
        ) : (
          <button
            onClick={onDelete}
            disabled={pending}
            className="text-xs text-crm-danger hover:underline disabled:opacity-50"
          >
            Borrar
          </button>
        )}
      </td>
    </tr>
  )
}

function NuevoMovimientoModal({ onClose }: { onClose: () => void }) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const [tipo, setTipo] = useState<CajaTipo>('egreso')
  const [categoria, setCategoria] = useState<string>('combustible')
  const [monto, setMonto] = useState('')
  const [fecha, setFecha] = useState(() => new Date().toISOString().slice(0, 10))
  const [metodoPago, setMetodoPago] = useState<MetodoPago>('efectivo-usd')
  const [descripcion, setDescripcion] = useState('')

  const categoriasDisponibles = tipo === 'ingreso' ? CATEGORIAS_INGRESO : CATEGORIAS_EGRESO

  function cambiarTipo(nuevoTipo: CajaTipo) {
    setTipo(nuevoTipo)
    // Ajusta categoría por defecto al primer valor válido del nuevo tipo
    const primeraCategoria = nuevoTipo === 'ingreso' ? CATEGORIAS_INGRESO[1] : CATEGORIAS_EGRESO[1]
    setCategoria(primeraCategoria)
  }

  function submit() {
    if (!monto || Number(monto) <= 0) return
    startTransition(async () => {
      try {
        await createMovimiento({
          fecha,
          tipo,
          categoria,
          monto: Number(monto),
          metodo_pago: metodoPago,
          descripcion: descripcion || null,
        })
        router.refresh()
        onClose()
      } catch (e) {
        alert(e instanceof Error ? e.message : 'Error al guardar')
      }
    })
  }

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm" onClick={onClose}>
      <div className="card-glass max-w-lg w-full max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between px-5 py-4 border-b border-crm-line">
          <h2 className="font-bebas text-lg tracking-widest text-crm-ink">Nuevo movimiento</h2>
          <button onClick={onClose} aria-label="Cerrar" className="text-crm-muted hover:text-crm-ink text-2xl leading-none w-8 h-8">×</button>
        </div>

        <div className="p-5 space-y-4">
          {/* Selector Ingreso/Egreso */}
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => cambiarTipo('ingreso')}
              className={`px-3 py-3 rounded border text-sm font-semibold transition-colors ${
                tipo === 'ingreso'
                  ? 'border-crm-accent/60 bg-crm-accent/20 text-crm-accent'
                  : 'border-crm-line text-crm-muted hover:border-crm-line'
              }`}
            >
              ↑ Ingreso
            </button>
            <button
              onClick={() => cambiarTipo('egreso')}
              className={`px-3 py-3 rounded border text-sm font-semibold transition-colors ${
                tipo === 'egreso'
                  ? 'border-crm-danger/60 bg-crm-danger/20 text-crm-danger'
                  : 'border-crm-line text-crm-muted hover:border-crm-line'
              }`}
            >
              ↓ Egreso
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Field label="Fecha">
              <input
                type="date" value={fecha}
                onChange={e => setFecha(e.target.value)}
                className="w-full bg-crm-canvas border border-crm-line rounded px-3 py-2 text-crm-ink text-sm"
              />
            </Field>
            <Field label="Monto (USD)">
              <input
                type="number" step="0.01" min="0.01" value={monto}
                onChange={e => setMonto(e.target.value)}
                className="w-full bg-crm-canvas border border-crm-line rounded px-3 py-2 text-crm-ink text-sm"
                placeholder="0.00"
                autoFocus
              />
            </Field>
          </div>

          <Field label="Categoría">
            <select
              value={categoria}
              onChange={e => setCategoria(e.target.value)}
              className="w-full bg-crm-canvas border border-crm-line rounded px-3 py-2 text-crm-ink text-sm"
            >
              {categoriasDisponibles.map(c => (
                <option key={c} value={c}>{LABEL_CATEGORIA_CAJA[c]}</option>
              ))}
            </select>
          </Field>

          <Field label="Método de pago">
            <select
              value={metodoPago}
              onChange={e => setMetodoPago(e.target.value as MetodoPago)}
              className="w-full bg-crm-canvas border border-crm-line rounded px-3 py-2 text-crm-ink text-sm"
            >
              {METODOS_PAGO.map(mp => (
                <option key={mp.value} value={mp.value}>{mp.label}</option>
              ))}
            </select>
          </Field>

          <Field label="Descripción (opcional)">
            <input
              type="text" value={descripcion}
              onChange={e => setDescripcion(e.target.value)}
              className="w-full bg-crm-canvas border border-crm-line rounded px-3 py-2 text-crm-ink text-sm"
              placeholder="Ej: Gasolina ruta jueves"
            />
          </Field>

          <div className="flex gap-2 justify-end pt-2">
            <button onClick={onClose} className="px-4 py-2 text-sm text-crm-muted hover:text-crm-ink">Cancelar</button>
            <button
              onClick={submit}
              disabled={pending || !monto || Number(monto) <= 0}
              className="px-4 py-2 bg-crm-action hover:bg-crm-action-hover text-white rounded text-sm font-semibold disabled:opacity-50"
            >
              {pending ? 'Guardando...' : 'Guardar'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="text-[10px] uppercase tracking-widest text-crm-muted mb-1 block">{label}</span>
      {children}
    </label>
  )
}
