import 'server-only'
import type { createClient } from '@/lib/supabase/server'

export async function obtenerSaldoCaja(cliente: Awaited<ReturnType<typeof createClient>>) {
  const bloque = 500
  let centavos = 0
  for (let desde = 0; ; desde += bloque) {
    const { data, error } = await cliente.from('caja_movimientos').select('tipo,monto')
      .order('id').range(desde, desde + bloque - 1)
    if (error || !data) throw new Error('No se pudo consultar el saldo de Caja.')
    for (const fila of data) {
      const monto = Math.round(Number(fila.monto) * 100)
      centavos += fila.tipo === 'ingreso' ? monto : -monto
    }
    if (data.length < bloque) return centavos / 100
  }
}
