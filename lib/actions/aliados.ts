'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'
import type { ModeloNegocio, TipoAliado, TipoInteraccion } from '@/lib/types'

export async function crearAliado(data: {
  nombre: string
  modelo_negocio?: ModeloNegocio | null
  tipo: TipoAliado
  zona: string
  direccion: string
  pipeline_stage_id: string | null
  producto_principal_id?: string | null
  producto_interes_id?: string | null
  tiene_nevera: boolean
  rif?: string | null
  razon_social?: string | null
  notas: string
}) {
  const supabase = await createClient()
  const { error } = await supabase.from('aliados').insert({
    ...data,
    rif: data.rif?.trim() || null,
    razon_social: data.razon_social?.trim() || null,
    producto_principal_id: data.producto_principal_id || null,
    producto_interes_id: data.producto_interes_id || null,
  })
  if (error) throw new Error(error.message)
  revalidatePath('/crm/aliados')
  revalidatePath('/crm/pipeline')
}

export async function actualizarAliado(id: string, data: Partial<{
  nombre: string
  modelo_negocio: ModeloNegocio | null
  tipo: TipoAliado
  zona: string
  direccion: string
  pipeline_stage_id: string | null
  producto_principal_id: string | null
  producto_interes_id: string | null
  tiene_nevera: boolean
  rif?: string | null
  razon_social?: string | null
  notas: string
  activo: boolean
}>) {
  const supabase = await createClient()
  const payload = { ...data }
  if ('rif' in payload) payload.rif = payload.rif?.trim() || null
  if ('razon_social' in payload) payload.razon_social = payload.razon_social?.trim() || null
  if ('producto_principal_id' in payload) {
    payload.producto_principal_id = payload.producto_principal_id || null
  }
  if ('producto_interes_id' in payload) {
    payload.producto_interes_id = payload.producto_interes_id || null
  }
  const { error } = await supabase.from('aliados').update(payload).eq('id', id)
  if (error) throw new Error(error.message)
  revalidatePath('/crm/aliados')
  revalidatePath('/crm/pipeline')
  revalidatePath(`/crm/aliados/${id}`)
}

export async function moverStage(aliadoId: string, stageId: string) {
  const supabase = await createClient()
  const { error } = await supabase.from('aliados').update({ pipeline_stage_id: stageId }).eq('id', aliadoId)
  if (error) throw new Error(error.message)
  revalidatePath('/crm/pipeline')
  revalidatePath('/crm/aliados')
}

export async function crearContacto(data: {
  aliado_id: string
  nombre: string
  cargo: string
  telefono: string
  email: string
  es_principal: boolean
}) {
  const supabase = await createClient()
  const { error } = await supabase.from('contactos').insert(data)
  if (error) throw new Error(error.message)
  revalidatePath(`/crm/aliados/${data.aliado_id}`)
}

export async function eliminarContacto(id: string, aliadoId: string) {
  const supabase = await createClient()
  const { error } = await supabase.from('contactos').delete().eq('id', id)
  if (error) throw new Error(error.message)
  revalidatePath(`/crm/aliados/${aliadoId}`)
}

export async function crearInteraccion(data: {
  aliado_id: string
  tipo: TipoInteraccion
  fecha: string
  resultado: string
  proximo_paso: string
  responsable: string
}) {
  const supabase = await createClient()
  const { error } = await supabase.from('interacciones').insert(data)
  if (error) throw new Error(error.message)
  revalidatePath(`/crm/aliados/${data.aliado_id}`)
}
