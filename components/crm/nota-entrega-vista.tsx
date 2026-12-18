'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useRef, useState, type FormEvent, type PointerEvent } from 'react'
import { anularNotaEntrega, guardarFirmaRecepcion } from '@/lib/actions/consignaciones'
import { dinero, enlaceWhatsApp, estadosPago, fechaDocumento, numeroNota, saldoVenta, tiposNota } from '@/lib/consignaciones'
import type { NotaEntrega, NotaEntregaItem, Venta } from '@/lib/types'
import { boton, campo, ModalCobro, ModalOperacion, secundario } from './consignacion-controles'

type VentaNota = Pick<Venta, 'id' | 'monto_total' | 'monto_pagado' | 'estado_pago'>

export default function NotaEntregaVista({ nota, items, venta }: {
  nota: NotaEntrega; items: NotaEntregaItem[]; venta: VentaNota | null
}) {
  const [modal, setModal] = useState<'firma' | 'cobro' | 'anular'>()
  const [ocupado, setOcupado] = useState(false)
  const [error, setError] = useState('')
  const numero = numeroNota(nota.numero)
  const fecha = fechaDocumento(nota.fecha)
  const consignacion = nota.tipo === 'consignacion'
  const cobro = venta ? estadosPago[venta.estado_pago] : consignacion ? 'Mercancía en consignación' : 'Sin venta asociada'
  const whatsapp = enlaceWhatsApp(nota.cliente_telefono, [
    `Coqueros · Nota de Entrega #${numero} · ${fecha}`,
    `${tiposNota[nota.tipo]} · ${nota.cliente_nombre}`,
    ...items.map(i => `${i.cantidad} × ${i.descripcion} · ${dinero(i.subtotal)}${i.conteo_actual == null ? '' :
      ` · conteo ${i.conteo_actual}, merma ${i.merma ?? 0}, reposición ${i.reposicion ?? 0}`}`),
    consignacion ? `Valor en consignación ${dinero(nota.total)} · $0.00 a pagar hoy` : `Total ${dinero(nota.total)}`,
    ...(Number(nota.monto_iva) > 0 ? [`IVA (16 %) ${dinero(nota.monto_iva)}`] : []),
    `Estado de pago — ${cobro}`,
    ...(venta && saldoVenta(venta) > 0 && venta.estado_pago !== 'pagada' ? [`Saldo pendiente ${dinero(saldoVenta(venta))}`] : []),
  ].join('\n'))

  async function anular() {
    setOcupado(true)
    setError('')
    try {
      const resultado = await anularNotaEntrega(nota.id)
      if (resultado.error) throw new Error(resultado.error)
      setModal(undefined)
    } catch (error) {
      setError(error instanceof Error ? error.message : 'No se pudo anular la nota.')
    } finally {
      setOcupado(false)
    }
  }

  return (
    <div className="mx-auto max-w-[230mm] p-3 text-crm-ink sm:p-6 print:max-w-none print:p-0">
      <div className="mb-5 flex flex-wrap gap-2 print:hidden">
        <Link href="/crm/consignaciones" className={secundario}>← Volver</Link>
        <button type="button" className={boton} onClick={() => window.print()}>Imprimir / Guardar PDF</button>
        {whatsapp && nota.estado === 'emitida' && <a className={secundario} href={whatsapp} target="_blank" rel="noopener noreferrer">Enviar por WhatsApp</a>}
        {!nota.firmado_at && nota.estado === 'emitida' && <button className={secundario} onClick={() => setModal('firma')}>Capturar recepción / firma</button>}
        {venta && venta.estado_pago !== 'pagada' && saldoVenta(venta) > 0 && <button className={secundario} onClick={() => setModal('cobro')}>Registrar cobro</button>}
        {nota.estado !== 'anulada' && <button className={secundario} onClick={() => { setError(''); setModal('anular') }}>Anular nota</button>}
      </div>

      <article className="nota-oficial mx-auto max-w-[210mm] break-words rounded-lg border border-[#dfd6c7] bg-white p-4 text-sm text-black shadow-sm sm:p-8 print:max-w-none print:rounded-none print:border-0 print:p-0 print:shadow-none">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-[#2d7a2d] pb-4 print:break-inside-avoid">
          <Image src="/coquito.jpeg" alt="Coqueros" width={144} height={144}
            className="h-20 w-20 shrink-0 object-contain sm:h-36 sm:w-36 print:h-32 print:w-32" />
          <div className="min-w-0 flex-1 text-right">
            <h1 className="text-lg font-bold leading-tight sm:text-xl">{nota.tipo === 'liquidacion' ? 'ACTA DE LIQUIDACIÓN — NOTA DE ENTREGA' : 'NOTA DE ENTREGA'}</h1>
            <dl className="mt-1 text-xs font-semibold">
              <div><dt className="inline">FECHA DE EXPEDICIÓN </dt><dd className="inline">{fecha}</dd></div>
              <div><dt className="inline">N.º DE CONTROL </dt><dd className="inline">{numero}</dd></div>
            </dl>
            <p className="mt-1 text-xs font-semibold text-[#2d6427]">{tiposNota[nota.tipo]}{nota.estado === 'anulada' ? ' · ANULADA' : nota.estado === 'borrador' ? ' · BORRADOR' : ''}</p>
          </div>
        </header>

        <div className="my-4 space-y-3">
          <Bloque titulo="DATOS DEL EMISOR">
            <Dato etiqueta="Nombre y apellido" valor="Juan Ignacio Goncalves Madiedo" />
            <Dato etiqueta="RIF" valor="V-301420346" />
            <Dato etiqueta="Domicilio fiscal" valor="CALLE LOS MEDANOS EDIF RESIDENCIAS MACARACUAY CLASSIC TORRE GH PISO 3 APT 3-G URB ALTOS DE TEQUETEQUE CARACAS (PETARE) MIRANDA ZONA POSTAL 1073" />
            <Dato etiqueta="Teléfono" valor="0412-3966330" />
            <Dato etiqueta="Correo" valor="coqueros.ve@gmail.com" />
          </Bloque>
          <Bloque titulo="DATOS DEL CLIENTE">
            <Dato etiqueta="Nombre / Razón social" valor={nota.cliente_nombre} />
            <Dato etiqueta="C.I. / RIF" valor={nota.cliente_rif} />
            <Dato etiqueta="Dirección" valor={nota.cliente_direccion} />
            <Dato etiqueta="Teléfono" valor={nota.cliente_telefono} />
            <Dato etiqueta="Correo" valor={nota.cliente_correo} />
          </Bloque>
        </div>

        <h2 className="mb-2 border-t border-[#2d7a2d] pt-2 font-bold text-[#2d7a2d]">DETALLE</h2>
        <table className="w-full table-fixed border-collapse text-xs sm:text-sm">
          <thead className="bg-[#2d7a2d] text-white print:table-header-group">
            <tr>
              <th scope="col" className="w-[12%] p-1 text-center sm:p-2">Cant.</th>
              <th scope="col" className="w-[44%] p-1 text-left sm:p-2">Descripción</th>
              <th scope="col" className="w-[22%] p-1 text-right sm:p-2">Precio unitario</th>
              <th scope="col" className="w-[22%] p-1 text-right sm:p-2">Total</th>
            </tr>
          </thead>
          <tbody>
            {items.map(item => <tr key={item.id} className="border-b border-[#dfd6c7] align-top print:break-inside-avoid">
              <td className="p-1 text-center sm:p-2">{item.cantidad}</td>
              <td className="p-1 sm:p-2">{item.descripcion}
                {item.conteo_actual != null && <p className="mt-1 text-[10px] leading-tight text-[#442917]">
                  Stock previo {item.stock_anterior} · Conteo físico {item.conteo_actual} · Vendidas {item.cantidad} · Merma {item.merma ?? 0} · Reposición {item.reposicion ?? 0} · Quedan {Math.round((Number(item.conteo_actual) + Number(item.reposicion ?? 0)) * 100) / 100}
                </p>}
              </td>
              <td className="p-1 text-right tabular-nums sm:p-2">{dinero(item.precio_unit)}</td>
              <td className="p-1 text-right tabular-nums sm:p-2">{dinero(item.subtotal)}</td>
            </tr>)}
          </tbody>
        </table>
        {nota.notas && <p className="my-3 whitespace-pre-wrap text-xs"><strong>Observaciones</strong> {nota.notas}</p>}

        <div className="mt-4 grid gap-3 border-t border-[#2d7a2d] pt-2 sm:grid-cols-2 print:break-inside-avoid print:grid-cols-2">
          <Bloque titulo="RECEPCIÓN">
            <Dato etiqueta="Recibido por" valor={nota.recibido_por || '___________________'} />
            <Dato etiqueta="C.I." valor={nota.recibido_ci || '___________________'} />
            <div>
              <dt className="font-semibold">Firma</dt>
              <dd className="min-h-12 border-b border-[#b6a895]">
                {nota.firma_data_url?.startsWith('data:image/png;base64,iVBORw0KGgo') &&
                  <Image unoptimized src={nota.firma_data_url} width={220} height={72} alt="Firma de recepción" className="h-[72px] w-full max-w-[220px] object-contain object-left" />}
              </dd>
            </div>
          </Bloque>
          <Bloque titulo="TOTALES" className="sm:order-first print:order-first">
            <Dato etiqueta="Subtotal" valor={dinero(nota.subtotal)} />
            {Number(nota.monto_iva) > 0 && <Dato etiqueta="IVA (16 %)" valor={dinero(nota.monto_iva)} />}
            <Dato etiqueta={consignacion ? 'Valor total en consignación' : 'Total a pagar'} valor={dinero(nota.total)} />
            {consignacion ? <p className="mt-2 font-bold">$0.00 a pagar hoy — mercancía en consignación</p> :
              <Dato etiqueta="Estado de pago" valor={cobro} />}
            {venta && venta.estado_pago !== 'pagada' && <Dato etiqueta="Saldo pendiente" valor={dinero(saldoVenta(venta))} />}
          </Bloque>
        </div>
        <footer className="mt-5 border-t border-[#dfd6c7] pt-3 text-center text-xs italic print:break-inside-avoid">
          Este documento es una nota de entrega y no constituye una factura fiscal.
        </footer>
      </article>

      {modal === 'firma' && <Firma notaId={nota.id} cerrar={() => setModal(undefined)} />}
      {modal === 'cobro' && venta && <ModalCobro venta={venta} cerrar={() => setModal(undefined)} />}
      {modal === 'anular' && <ModalOperacion titulo="Anular nota de entrega" cerrar={() => { if (!ocupado) setModal(undefined) }}>
        <p className="mb-4">Se marcará la nota #{numero} como anulada. Esta acción solo cambia el estado del documento.</p>
        {error && <p role="alert" className="mb-3 text-crm-danger">{error}</p>}
        <button className={boton} onClick={anular} disabled={ocupado}>{ocupado ? 'Anulando…' : 'Confirmar anulación'}</button>
      </ModalOperacion>}
    </div>
  )
}

function Bloque({ titulo, children, className = '' }: { titulo: string; children: React.ReactNode; className?: string }) {
  return <section className={`border-b border-[#2d7a2d]/30 pb-2 text-xs print:break-inside-avoid ${className}`}>
    <h2 className="mb-2 font-bold text-[#2d6427]">{titulo}</h2>
    <dl className="space-y-1">{children}</dl>
  </section>
}

function Dato({ etiqueta, valor }: { etiqueta: string; valor: string | null }) {
  return <div><dt className="inline font-semibold">{etiqueta} </dt><dd className="inline">{valor || '—'}</dd></div>
}

function Firma({ notaId, cerrar }: { notaId: string; cerrar: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const puntero = useRef<number | null>(null)
  const firmado = useRef(false)
  const [ocupado, setOcupado] = useState(false)
  const [error, setError] = useState('')

  function dibujar(e: PointerEvent<HTMLCanvasElement>, inicio: boolean) {
    if (ocupado || (inicio ? puntero.current !== null : puntero.current !== e.pointerId)) return
    const elemento = e.currentTarget
    const contexto = elemento.getContext('2d')
    if (!contexto) return
    const rect = elemento.getBoundingClientRect()
    const x = (e.clientX - rect.left) * elemento.width / rect.width
    const y = (e.clientY - rect.top) * elemento.height / rect.height
    if (inicio) {
      elemento.setPointerCapture(e.pointerId)
      puntero.current = e.pointerId
      contexto.beginPath()
      contexto.moveTo(x, y)
      contexto.lineTo(x + 0.1, y)
    } else {
      contexto.lineTo(x, y)
    }
    contexto.lineWidth = 3
    contexto.lineCap = 'round'
    contexto.lineJoin = 'round'
    contexto.strokeStyle = '#332416'
    contexto.stroke()
    contexto.beginPath()
    contexto.moveTo(x, y)
    firmado.current = true
  }

  async function guardar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    const datos = new FormData(evento.currentTarget)
    setOcupado(true)
    setError('')
    try {
      const resultado = await guardarFirmaRecepcion({
        notaId, recibidoPor: String(datos.get('nombre')), recibidoCi: String(datos.get('ci') ?? ''),
        firmaDataUrl: firmado.current ? canvas.current?.toDataURL('image/png') : undefined,
      })
      if (resultado.error) throw new Error(resultado.error)
      cerrar()
    } catch (error) {
      setError(error instanceof Error ? error.message : 'No se pudo guardar la recepción.')
    } finally {
      setOcupado(false)
    }
  }

  return <ModalOperacion titulo="Capturar recepción" cerrar={() => { if (!ocupado) cerrar() }}>
    <form onSubmit={guardar} className="space-y-4">
      <fieldset disabled={ocupado} className="space-y-3">
        <label className="block text-sm font-semibold">Recibido por
          <input name="nombre" className={campo} maxLength={160} required />
        </label>
        <label className="block text-sm font-semibold">C.I.
          <input name="ci" className={campo} maxLength={40} />
        </label>
        <p className="text-sm font-semibold">Firma en pantalla (opcional)</p>
        <canvas ref={canvas} width={480} height={160} aria-label="Área para dibujar la firma" onPointerDown={e => dibujar(e, true)}
          onPointerMove={e => dibujar(e, false)} onLostPointerCapture={() => { puntero.current = null }}
          className="aspect-[3/1] w-full touch-none rounded-lg border border-[#d8c6af] bg-white" />
        <button type="button" className={secundario} onClick={() => {
          const area = canvas.current
          if (area) area.getContext('2d')?.clearRect(0, 0, area.width, area.height)
          firmado.current = false
        }}>Limpiar firma</button>
      </fieldset>
      {error && <p role="alert" className="text-crm-danger">{error}</p>}
      <button className={boton} disabled={ocupado}>{ocupado ? 'Guardando…' : 'Guardar recepción'}</button>
    </form>
  </ModalOperacion>
}
