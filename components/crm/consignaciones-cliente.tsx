'use client'

import { useState } from 'react'
import Link from 'next/link'
import { dinero, enlaceWhatsApp, estadosPago, fechaDocumento, fechaLocal, mesLocal, nombreProducto, numeroNota, precioB2B, saldoVenta, tiposNota } from '@/lib/consignaciones'
import type { Aliado, EstadoPagoVenta, NotaEntrega, Producto, StockAliado, Venta } from '@/lib/types'
import { boton, campo, ModalCobro, secundario } from './consignacion-controles'
import FormularioNota from './formulario-nota'

type NotaHistorial = Pick<NotaEntrega, 'id' | 'numero' | 'tipo' | 'estado' | 'fecha' | 'created_at' | 'aliado_id' | 'venta_id' | 'cliente_nombre' | 'total'> & {
  venta: { estado_pago: EstadoPagoVenta } | null
}
type VentaPendiente = Pick<Venta, 'id' | 'aliado_id' | 'fecha' | 'monto_total' | 'monto_pagado' | 'estado_pago'>
export type AliadoNevera = Pick<Aliado, 'id' | 'nombre' | 'razon_social' | 'zona' | 'tiene_nevera' | 'activo'>
type Props = {
  aliados: AliadoNevera[]; productos: Producto[]; stock: StockAliado[];
  bodega: { producto_id: string; stock_actual: number }[]; ventas: VentaPendiente[];
  notas: NotaHistorial[]; contactos: { aliado_id: string; telefono: string }[]; aliadoInicial?: string
}
const pestanas = ['Neveras por Aliado', 'Cuentas por Cobrar', 'Notas de Entrega'] as const
const tarjeta = 'card-glass rounded-xl p-4'

export default function ConsignacionesCliente({ aliados, productos, stock, bodega, ventas, notas, contactos, aliadoInicial }: Props) {
  const [pestana, setPestana] = useState<(typeof pestanas)[number]>(pestanas[0])
  const [aliadoFiltro, setAliadoFiltro] = useState(aliadoInicial ?? '')
  const [tipo, setTipo] = useState('')
  const [pago, setPago] = useState('')
  const [control, setControl] = useState('')
  const [cobro, setCobro] = useState<VentaPendiente>()
  const [operacion, setOperacion] = useState<{ tipo: NotaEntrega['tipo']; aliado?: string }>()
  const [errorExcel, setErrorExcel] = useState('')
  const catalogo = new Map(productos.map(p => [p.id, p]))
  const inventarios = new Map<string, StockAliado[]>()
  for (const fila of stock) {
    const lista = inventarios.get(fila.aliado_id) ?? []
    lista.push(fila)
    inventarios.set(fila.aliado_id, lista)
  }
  const activas = aliados.filter(a => a.tiene_nevera || inventarios.has(a.id))
  const tarjetas = aliados.filter(a => aliadoFiltro ? a.id === aliadoFiltro : a.tiene_nevera || inventarios.has(a.id))
  const hoy = fechaLocal()
  const pendientes = ventas.filter(v => saldoVenta(v) > 0)
  const historial = notas.filter(n => (!aliadoFiltro || n.aliado_id === aliadoFiltro) &&
    (!tipo || n.tipo === tipo) && (!pago || (n.venta?.estado_pago ?? 'sin-venta') === pago) &&
    (!control.trim() || numeroNota(n.numero).includes(control.trim().replace(/^#/, ''))))

  async function exportar() {
    setErrorExcel('')
    try {
      const xlsx = await import('xlsx')
      const libro = xlsx.utils.book_new()
      xlsx.utils.book_append_sheet(libro, xlsx.utils.json_to_sheet(historial.map(n => ({
        'N.º de control': numeroNota(n.numero), Fecha: fechaDocumento(n.fecha), Tipo: tiposNota[n.tipo],
        Cliente: n.cliente_nombre, 'Total (USD)': Number(n.total), Estado: n.estado,
        'Estado de cobro': n.venta ? estadosPago[n.venta.estado_pago] : 'Sin venta asociada',
      }))), 'Notas de entrega')
      xlsx.writeFile(libro, 'notas-de-entrega.xlsx')
    } catch {
      setErrorExcel('No se pudo exportar el historial.')
    }
  }

  const indicadores = [
    ['Unidades en neveras', stock.reduce((total, fila) => total + Number(fila.cantidad), 0),
      `${dinero(stock.reduce((total, fila) => total + Number(fila.cantidad) * precioB2B(catalogo.get(fila.producto_id)), 0))} en mercancía`],
    ['Neveras activas', activas.length],
    ['Por cobrar (USD)', dinero(pendientes.reduce((total, venta) => total + saldoVenta(venta), 0))],
    ['Notas emitidas (mes)', notas.filter(n => n.estado === 'emitida' && n.created_at &&
      mesLocal(new Date(n.created_at)) === hoy.slice(0, 7)).length],
  ]

  return (
    <div className="mx-auto max-w-7xl space-y-6 p-4 text-[#442917] sm:p-7">
      <h1 className="font-bebas text-4xl tracking-wide text-[#6E3F22]">Consignación</h1>
      <dl className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {indicadores.map(([titulo, valor, detalle]) => <div key={titulo} className={tarjeta}>
          <dt className="text-sm font-semibold">{titulo}</dt>
          <dd className="mt-1 text-2xl font-bold text-[#2d6427]">{valor}</dd>
          {detalle && <dd className="text-xs">{detalle}</dd>}
        </div>)}
      </dl>
      <nav aria-label="Vistas de consignación" className="flex flex-wrap gap-2 border-b border-[#ddcbb5] pb-3">
        {pestanas.map(p => <button key={p} type="button" aria-pressed={pestana === p} onClick={() => setPestana(p)}
          className={pestana === p ? boton : secundario}>{p}</button>)}
      </nav>
      <label className="block max-w-sm text-sm font-semibold">Filtrar por aliado
        <select className={campo} value={aliadoFiltro} onChange={e => setAliadoFiltro(e.target.value)}>
          <option value="">Todos los aliados</option>
          {aliados.map(a => <option key={a.id} value={a.id}>{a.nombre}</option>)}
        </select>
      </label>

      {pestana === 'Neveras por Aliado' && <section aria-label={pestana} className="space-y-4">
        <button className={boton} onClick={() => setOperacion({ tipo: 'consignacion', aliado: aliadoFiltro })}>+ Reponer nevera</button>
        {!tarjetas.length && <p>No hay neveras activas para esta selección.</p>}
        <div className="grid gap-4 xl:grid-cols-2">
          {tarjetas.map(a => {
            const filas = inventarios.get(a.id) ?? []
            const ultima = notas.find(n => n.aliado_id === a.id && n.tipo !== 'venta-directa')
            const ultimaFecha = ultima?.fecha ?? filas.map(f => f.updated_at).sort().at(-1)
            return <article key={a.id} className={tarjeta}>
              <h2 className="text-lg font-bold">{a.nombre}</h2>
              {a.zona && <p className="text-sm">{a.zona}</p>}
              <p className="mt-2 text-sm">Última reposición o corte {ultimaFecha ? fechaDocumento(ultimaFecha) : 'sin registro'}</p>
              <ul className="my-3 divide-y divide-[#e9dbca]">
                {filas.map(f => {
                  const producto = catalogo.get(f.producto_id)
                  return <li key={f.id} className="flex justify-between gap-3 py-2 text-sm">
                    <span>{producto ? nombreProducto(producto) : 'Producto'}</span><strong>{f.cantidad} uds.</strong>
                  </li>
                })}
                {!filas.length && <li className="py-2 text-sm">Sin unidades en nevera.</li>}
              </ul>
              <div className="flex flex-wrap gap-2">
                <button className={secundario} onClick={() => setOperacion({ tipo: 'consignacion', aliado: a.id })}>+ Reponer nevera</button>
                <button className={boton} disabled={!filas.length} onClick={() => setOperacion({ tipo: 'liquidacion', aliado: a.id })}>✓ Hacer corte / Liquidar</button>
              </div>
            </article>
          })}
        </div>
      </section>}

      {pestana === 'Cuentas por Cobrar' && <section aria-label={pestana} className="space-y-3">
        {!pendientes.some(v => !aliadoFiltro || v.aliado_id === aliadoFiltro) && <p>No hay saldos pendientes para esta selección.</p>}
        {pendientes.filter(v => !aliadoFiltro || v.aliado_id === aliadoFiltro).map(v => {
          const aliado = aliados.find(a => a.id === v.aliado_id)
          const nota = notas.find(n => n.estado !== 'anulada' && n.venta_id === v.id)
          const nombre = aliado?.nombre ?? 'Venta directa'
          const whatsapp = contactos.filter(c => c.aliado_id === v.aliado_id).map(c => enlaceWhatsApp(c.telefono,
            `Hola, ${nombre}. Te escribimos de Coqueros por el saldo pendiente de ${dinero(saldoVenta(v))} de la venta del ${fechaDocumento(v.fecha)}. Gracias.`)).find(Boolean)
          const dias = Math.max(0, Math.floor((Date.parse(hoy) - Date.parse(v.fecha)) / 86400000))
          return <article key={v.id} className={`${tarjeta} flex flex-wrap items-center justify-between gap-3`}>
            <div>
              <h2 className="font-bold">{nombre} · {dinero(saldoVenta(v))}</h2>
              <p className="text-sm">{estadosPago[v.estado_pago]} · {fechaDocumento(v.fecha)} · {dias} días</p>
              {nota && <Link className="text-sm underline" href={`/crm/notas/${nota.id}`}>Nota {numeroNota(nota.numero)}</Link>}
            </div>
            <div className="flex flex-wrap gap-2">
              {whatsapp && <a className={secundario} href={whatsapp} target="_blank" rel="noopener noreferrer">WhatsApp recordatorio</a>}
              <button className={boton} onClick={() => setCobro(v)}>Registrar cobro</button>
            </div>
          </article>
        })}
      </section>}

      {pestana === 'Notas de Entrega' && <section aria-label={pestana} className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-3">
          <label className="text-sm font-semibold">Tipo
            <select className={campo} value={tipo} onChange={e => setTipo(e.target.value)}>
              <option value="">Todos los tipos</option>
              {Object.entries(tiposNota).map(([id, nombre]) => <option value={id} key={id}>{nombre}</option>)}
            </select>
          </label>
          <label className="text-sm font-semibold">Estado de cobro
            <select className={campo} value={pago} onChange={e => setPago(e.target.value)}>
              <option value="">Todos los estados</option><option value="sin-venta">Sin venta asociada</option>
              {Object.entries(estadosPago).map(([id, nombre]) => <option value={id} key={id}>{nombre}</option>)}
            </select>
          </label>
          <label className="text-sm font-semibold">N.º de control
            <input className={campo} value={control} onChange={e => setControl(e.target.value)} inputMode="numeric" placeholder="000001" />
          </label>
        </div>
        <div className="flex flex-wrap gap-2">
          <button className={boton} onClick={() => setOperacion({ tipo: 'venta-directa', aliado: aliadoFiltro })}>+ Nueva nota (venta directa)</button>
          <button className={secundario} disabled={!historial.length} onClick={exportar}>Exportar Excel (.xlsx)</button>
        </div>
        {errorExcel && <p role="alert">{errorExcel}</p>}
        {!historial.length && <p>No hay notas para estos filtros.</p>}
        <ul className="space-y-2">
          {historial.map(n => <li key={n.id} className={tarjeta}>
            <Link href={`/crm/notas/${n.id}`} className="flex flex-wrap items-center justify-between gap-2">
              <span><strong>#{numeroNota(n.numero)} · {n.cliente_nombre}</strong>
                <span className="block text-sm">{tiposNota[n.tipo]} · {fechaDocumento(n.fecha)}{n.estado === 'anulada' ? ' · Anulada' : ''}{n.venta && ` · ${estadosPago[n.venta.estado_pago]}`}</span>
              </span>
              <strong className="text-[#2d6427]">{dinero(n.total)}</strong>
            </Link>
          </li>)}
        </ul>
      </section>}
      {cobro && <ModalCobro venta={cobro} cerrar={() => setCobro(undefined)} />}
      {operacion && <FormularioNota tipo={operacion.tipo} aliadoInicial={operacion.aliado} aliados={aliados} productos={productos}
        stock={stock} bodega={bodega} cerrar={() => setOperacion(undefined)} />}
    </div>
  )
}
