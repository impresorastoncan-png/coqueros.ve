import type { EstadoPagoVenta, Producto, TipoNotaEntrega, Venta } from './types'

export const tiposNota: Record<TipoNotaEntrega, string> = {
  consignacion: 'Consignación', liquidacion: 'Liquidación', 'venta-directa': 'Venta directa',
}
export const estadosPago: Record<EstadoPagoVenta, string> = {
  pendiente: 'Pendiente', parcial: 'Parcial', pagada: 'Pagada',
}
export const metodosPago = {
  'efectivo-usd': 'Efectivo USD', 'efectivo-bs': 'Efectivo en bolívares', transferencia: 'Transferencia',
  'pago-movil': 'Pago móvil', zelle: 'Zelle', binance: 'Binance', otro: 'Otro',
} as const

export const dinero = (valor: number) => `$${Number(valor).toFixed(2)}`
export const numeroNota = (numero: number) => String(numero).padStart(6, '0')
export const fechaLocal = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Caracas', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date())
export const mesLocal = (fecha: Date) => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Caracas', year: 'numeric', month: '2-digit' }).format(fecha)
export const fechaDocumento = (fecha: string) => fecha.slice(0, 10).split('-').reverse().join('/')
export const nombreProducto = (p: Producto) => [p.nombre, p.presentacion].filter(Boolean).join(' · ')
export const precioB2B = (p?: Producto) => p?.precio_aliado ?? p?.precio_mayor ?? p?.precio_final ?? p?.precio_detal ?? 0
export const saldoVenta = (v: Pick<Venta, 'monto_total' | 'monto_pagado'>) =>
  Math.max(0, Math.round((Number(v.monto_total) - Number(v.monto_pagado ?? 0)) * 100) / 100)

export function enlaceWhatsApp(telefono: string | null | undefined, mensaje: string) {
  let numero = telefono?.replace(/\D/g, '') ?? ''
  if (numero.startsWith('00')) numero = numero.slice(2)
  if (numero.length === 11 && numero.startsWith('0')) numero = '58' + numero.slice(1)
  if (numero.length === 10) numero = '58' + numero
  return /^\d{11,15}$/.test(numero) ? `https://wa.me/${numero}?text=${encodeURIComponent(mensaje)}` : undefined
}
