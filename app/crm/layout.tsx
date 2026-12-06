import CrmShell from '@/components/crm/crm-shell'
import { createClient } from '@/lib/supabase/server'
import { cookies } from 'next/headers'
import './tema.css'

export const dynamic = 'force-dynamic'

export default async function CrmLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  const rol = (user?.app_metadata?.rol as string | undefined) ?? null
  const tema = (await cookies()).get('crm-tema')?.value === 'oscuro' ? 'oscuro' : 'claro'
  return <CrmShell userRol={rol} autenticado={Boolean(user)} temaInicial={tema}>{children}</CrmShell>
}
