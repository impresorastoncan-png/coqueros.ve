import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import EstudioContenido from './estudio'

export const dynamic = 'force-dynamic'

export default async function ContenidoPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/crm/login')
  return <EstudioContenido />
}
