import CrmShell from '@/components/crm/crm-shell'
import { createClient } from '@/lib/supabase/server'

export const dynamic = 'force-dynamic'

export default async function CrmLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  const rol = (user?.app_metadata?.rol as string | undefined) ?? null
  return <CrmShell userRol={rol}>{children}</CrmShell>
}
