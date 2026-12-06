import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import ConsignacionesCliente from '@/components/crm/consignaciones-cliente'

export const dynamic = 'force-dynamic'

async function cargar<T>(consulta: (desde: number, hasta: number) => PromiseLike<{
  data: T[] | null; error: unknown
}>) {
  const filas: T[] = []
  const bloque = 500
  for (let desde = 0; ; desde += bloque) {
    const { data, error } = await consulta(desde, desde + bloque - 1)
    if (error || !data) throw new Error('No se pudieron cargar los datos de consignación.')
    filas.push(...data)
    if (data.length < bloque) return filas
  }
}

export default async function ConsignacionesPage({ searchParams }: { searchParams: Promise<{ aliado?: string }> }) {
  const cliente = await createClient()
  const { data: { user } } = await cliente.auth.getUser()
  if (!user) redirect('/crm/login')
  const { aliado } = await searchParams

  const [aliados, productos, stock, bodega, ventas, notas, contactos] = await Promise.all([
    cargar((a, b) => cliente.from('aliados').select('id,nombre,razon_social,zona,tiene_nevera,activo').order('nombre').order('id').range(a, b)),
    cargar((a, b) => cliente.from('productos').select('*').order('nombre').order('id').range(a, b)),
    cargar((a, b) => cliente.from('stock_aliado').select('*').gt('cantidad', 0).order('id').range(a, b)),
    cargar((a, b) => cliente.from('producto_stock').select('producto_id,stock_actual').order('id').range(a, b)),
    cargar((a, b) => cliente.from('ventas').select('id,aliado_id,fecha,monto_total,monto_pagado,estado_pago').in('estado_pago', ['pendiente', 'parcial']).order('fecha').order('id').range(a, b)),
    cargar((a, b) => cliente.from('notas_entrega').select('id,numero,tipo,estado,fecha,created_at,aliado_id,venta_id,cliente_nombre,total,venta:ventas(estado_pago)').order('numero', { ascending: false }).range(a, b)),
    cargar((a, b) => cliente.from('contactos').select('aliado_id,telefono').not('telefono', 'is', null).order('es_principal', { ascending: false, nullsFirst: false }).order('created_at').order('id').range(a, b)),
  ])

  return <ConsignacionesCliente aliados={aliados} productos={productos} stock={stock} bodega={bodega} ventas={ventas}
    notas={notas.map(nota => ({ ...nota, venta: Array.isArray(nota.venta) ? nota.venta[0] ?? null : nota.venta }))} contactos={contactos} aliadoInicial={aliado} />
}
