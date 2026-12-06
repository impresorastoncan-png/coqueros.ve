'use client'

import { useRef, useState, type FormEvent, type ReactNode } from 'react'
import { registrarCobroVenta } from '@/lib/actions/consignaciones'
import { dinero, fechaLocal, metodosPago, saldoVenta } from '@/lib/consignaciones'
import type { MetodoPago, Venta } from '@/lib/types'

export const boton = 'inline-flex min-h-11 items-center justify-center rounded-lg bg-crm-action px-4 py-2 text-sm font-semibold text-white hover:bg-crm-action-hover disabled:opacity-50'
export const secundario = 'inline-flex min-h-11 items-center justify-center rounded-lg border border-crm-line bg-crm-panel px-3 py-2 text-sm font-semibold text-crm-muted hover:bg-crm-canvas disabled:opacity-50'
export const campo = 'mt-1 min-h-11 w-full rounded-lg border border-crm-line bg-crm-panel px-3 py-2 text-base text-crm-ink'

export function ModalOperacion({ titulo, cerrar, children }: { titulo: string; cerrar: () => void; children: ReactNode }) {
  const dialogo = useRef<HTMLDialogElement>(null)
  return (
    <dialog ref={elemento => { dialogo.current = elemento; if (elemento && !elemento.open) elemento.showModal() }}
      onCancel={e => { e.preventDefault(); cerrar() }} aria-label={titulo}
      className="m-auto max-h-[90dvh] w-[calc(100%-1.5rem)] max-w-2xl overflow-y-auto rounded-2xl bg-crm-canvas p-4 text-crm-ink shadow-xl backdrop:bg-black/50 sm:p-6 print:hidden">
      <div className="mb-4 flex items-center justify-between gap-2">
        <h2 className="text-xl font-bold">{titulo}</h2>
        <button type="button" className={secundario} onClick={cerrar}>Cerrar</button>
      </div>
      {children}
    </dialog>
  )
}

export function SelectorMetodo() {
  return (
    <label className="block text-sm font-semibold">Método de pago
      <select className={campo} name="metodo" required defaultValue="">
        <option value="" disabled>Selecciona el método</option>
        {Object.entries(metodosPago).map(([id, nombre]) => <option key={id} value={id}>{nombre}</option>)}
      </select>
    </label>
  )
}

export function ModalCobro({ venta, cerrar }: {
  venta: Pick<Venta, 'id' | 'monto_total' | 'monto_pagado'>; cerrar: () => void
}) {
  const [ocupado, setOcupado] = useState(false)
  const [error, setError] = useState('')
  const solicitud = useRef<string | null>(null)
  const saldo = saldoVenta(venta)

  async function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    const form = new FormData(evento.currentTarget)
    setOcupado(true)
    setError('')
    try {
      solicitud.current ??= crypto.randomUUID()
      const resultado = await registrarCobroVenta({
        ventaId: venta.id, monto: Number(form.get('monto')), metodo: form.get('metodo') as MetodoPago,
        referencia: String(form.get('referencia') ?? ''), fecha: String(form.get('fecha')), solicitud: solicitud.current,
      })
      if (resultado.error) throw new Error(resultado.error)
      cerrar()
    } catch (error) {
      setError(error instanceof Error ? error.message : 'No se pudo registrar el cobro.')
    } finally {
      setOcupado(false)
    }
  }

  return (
    <ModalOperacion titulo="Registrar cobro" cerrar={() => { if (!ocupado) cerrar() }}>
      <form onSubmit={enviar} className="space-y-4">
        <p>Saldo pendiente <strong>{dinero(saldo)}</strong></p>
        <fieldset disabled={ocupado} className="grid gap-3 sm:grid-cols-2">
          <label className="text-sm font-semibold">Monto (USD)
            <input className={campo} name="monto" type="number" min="0.01" max={saldo} step="0.01" defaultValue={saldo.toFixed(2)} required />
          </label>
          <SelectorMetodo />
          <label className="text-sm font-semibold">Fecha del cobro
            <input className={campo} name="fecha" type="date" defaultValue={fechaLocal()} required />
          </label>
          <label className="text-sm font-semibold">Referencia
            <input className={campo} name="referencia" maxLength={160} />
          </label>
        </fieldset>
        {error && <p role="alert" className="text-crm-danger">{error}</p>}
        <button className={boton} disabled={ocupado}>{ocupado ? 'Registrando…' : 'Guardar cobro'}</button>
      </form>
    </ModalOperacion>
  )
}
