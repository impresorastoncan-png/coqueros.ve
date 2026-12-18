'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'

interface ItemInput {
  producto_id?: string | null
  descripcion?: string | null
  cantidad: number
  precio_unit: number
  costo_unit: number
}

export async function createVenta(input: {
  fecha: string
  aliado_id?: string | null
  metodo_pago?: string | null
  notas?: string | null
  aplica_iva?: boolean
  items: ItemInput[]
}) {
  const supabase = await createClient()

  const { data, error } = await supabase.rpc('crear_venta_con_iva', {
    p_fecha: input.fecha,
    p_aliado: input.aliado_id ?? null,
    p_metodo: input.metodo_pago ?? null,
    p_notas: input.notas ?? null,
    p_aplica_iva: input.aplica_iva === true,
    p_items: input.items,
  })
  if (error) throw new Error('No se pudo registrar la venta.')

  revalidatePath('/crm/ventas')
  revalidatePath('/crm/caja')
  return data as string
}

export async function deleteVenta(id: string) {
  const supabase = await createClient()
  const { error } = await supabase.from('ventas').delete().eq('id', id)
  if (error) throw error
  revalidatePath('/crm/ventas')
}
