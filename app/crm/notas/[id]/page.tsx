import { createClient } from '@/lib/supabase/server'
import { notFound, redirect } from 'next/navigation'
import NotaEntregaVista from '@/components/crm/nota-entrega-vista'

export const dynamic = 'force-dynamic'

export default async function NotaPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) notFound()
  const cliente = await createClient()
  const { data: { user } } = await cliente.auth.getUser()
  if (!user) redirect('/crm/login')

  const [{ data: nota, error }, { data: items, error: errorItems }] = await Promise.all([
    cliente.from('notas_entrega').select('*').eq('id', id).maybeSingle(),
    cliente.from('nota_entrega_items').select('*').eq('nota_entrega_id', id).order('created_at').order('id'),
  ])
  if (error || errorItems) throw new Error('No se pudo cargar la nota de entrega.')
  if (!nota) notFound()
  const { data: venta, error: errorVenta } = nota.venta_id
    ? await cliente.from('ventas').select('id,monto_total,monto_pagado,estado_pago').eq('id', nota.venta_id).maybeSingle()
    : { data: null, error: null }
  if (errorVenta) throw new Error('No se pudo cargar el estado de cobro.')
  return <NotaEntregaVista nota={nota} items={items ?? []} venta={venta} />
}
