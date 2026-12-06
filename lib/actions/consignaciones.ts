'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import type { MetodoPago, TipoNotaEntrega } from '@/lib/types'

type Linea = { producto_id: string; cantidad: number; precio_unit?: number }
type LineaDirecta = Omit<Linea, 'producto_id'> & { producto_id?: string; descripcion?: string }
type Corte = Omit<Linea, 'cantidad'> & {
  stock_anterior: number; conteo_actual: number; merma?: number; reposicion?: number
}
type Operacion = { solicitud: string; aliadoId?: string; fecha?: string; notas?: string }

async function clienteAutenticado() {
  const cliente = await createClient()
  const { data: { user } } = await cliente.auth.getUser()
  if (!user) throw new Error('Inicia sesión para continuar.')
  return cliente
}

function actualizar(notaId?: string | null, aliadoId?: string | null) {
  for (const ruta of ['consignaciones', 'inventario', 'ventas', 'caja', 'dashboard']) revalidatePath(`/crm/${ruta}`)
  if (notaId) revalidatePath(`/crm/notas/${notaId}`)
  if (aliadoId) revalidatePath(`/crm/aliados/${aliadoId}`)
}

async function operar(input: ({ tipo: TipoNotaEntrega } & Partial<Operacion>) & {
  items?: (LineaDirecta | Corte)[]; ventaId?: string; estadoPago?: string; metodo?: MetodoPago
  clienteNombre?: string; clienteRif?: string; clienteDireccion?: string; clienteTelefono?: string; clienteCorreo?: string
}) {
  const cliente = await clienteAutenticado()
  const { data, error } = await cliente.rpc('fase3_operacion', { p: input })
  if (error || !data) return { error: error?.code === 'P0001' ? error.message : 'No se pudo emitir la nota. Revisa los datos e inténtalo de nuevo.' }
  const { data: nota } = await cliente.from('notas_entrega').select('aliado_id').eq('id', data).single()
  actualizar(data, nota?.aliado_id)
  return { id: data as string }
}

export async function crearEntregaConsignacion(input: Operacion & { aliadoId: string; items: Linea[] }) {
  return operar({ ...input, tipo: 'consignacion' })
}

export async function liquidarNeveraAliado(input: Operacion & {
  aliadoId: string; items: Corte[]; estadoPago: 'pendiente' | 'pagada'; metodo?: MetodoPago
}) {
  return operar({ ...input, tipo: 'liquidacion' })
}

export async function emitirNotaDesdeVenta(ventaId: string) {
  return operar({ tipo: 'venta-directa', ventaId })
}

export async function crearNotaVentaDirecta(input: Operacion & {
  items: LineaDirecta[]
  clienteNombre?: string; clienteRif?: string; clienteDireccion?: string; clienteTelefono?: string; clienteCorreo?: string
}) {
  return operar({ ...input, tipo: 'venta-directa' })
}

export async function registrarCobroVenta(input: {
  ventaId: string; monto: number; metodo: MetodoPago; referencia?: string; fecha: string; solicitud: string
}) {
  const cliente = await clienteAutenticado()
  const { data, error } = await cliente.rpc('fase3_registrar_cobro', {
    p_venta: input.ventaId, p_monto: input.monto, p_metodo: input.metodo,
    p_referencia: input.referencia ?? null, p_fecha: input.fecha, p_solicitud: input.solicitud,
  })
  if (error) return { error: error.code === 'P0001' ? error.message : 'No se pudo registrar el cobro.' }
  const { data: venta } = await cliente.from('ventas').select('aliado_id').eq('id', input.ventaId).single()
  actualizar(data, venta?.aliado_id)
  return { ok: true }
}

export async function guardarFirmaRecepcion(input: {
  notaId: string; recibidoPor: string; recibidoCi?: string; firmaDataUrl?: string
}) {
  const nombre = input.recibidoPor.trim()
  const firma = input.firmaDataUrl
  if (!nombre || nombre.length > 160 || (input.recibidoCi?.length ?? 0) > 40 ||
      (firma && (firma.length > 250_000 || !/^data:image\/png;base64,iVBORw0KGgo[A-Za-z0-9+/=]+$/.test(firma)))) {
    return { error: 'Revisa los datos de recepción y la firma.' }
  }
  const cliente = await clienteAutenticado()
  const { data, error } = await cliente.from('notas_entrega').update({
    recibido_por: nombre, recibido_ci: input.recibidoCi?.trim() || null,
    firma_data_url: firma || null, firmado_at: new Date().toISOString(),
  }).eq('id', input.notaId).eq('estado', 'emitida').is('firmado_at', null).select('aliado_id').maybeSingle()
  if (error || !data) return { error: 'La recepción ya está registrada o la nota no está disponible.' }
  actualizar(input.notaId, data.aliado_id)
  return { ok: true }
}

export async function anularNotaEntrega(notaId: string) {
  const cliente = await clienteAutenticado()
  const { data, error } = await cliente.from('notas_entrega').update({ estado: 'anulada' })
    .eq('id', notaId).neq('estado', 'anulada').select('aliado_id').maybeSingle()
  if (error) return { error: 'No se pudo anular la nota.' }
  actualizar(notaId, data?.aliado_id)
  return { ok: true }
}
