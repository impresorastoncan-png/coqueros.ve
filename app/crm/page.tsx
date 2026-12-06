import Link from 'next/link'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { obtenerDepartamentos } from '@/lib/crm-departamentos'

export const dynamic = 'force-dynamic'

export default async function CrmIndex() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/crm/login')
  const departamentos = obtenerDepartamentos(user.app_metadata?.rol)

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-8">
      <h1 className="text-3xl font-bold sm:text-4xl">Departamentos</h1>
      <ul className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {departamentos.map(departamento => (
          <li key={departamento.id}>
            <Link href={`/crm/departamentos/${departamento.id}`} className="crm-tarjeta">
              <span className="mb-4 grid size-11 place-items-center rounded-xl bg-crm-accent/15 text-xl" aria-hidden="true">{departamento.icono}</span>
              <h2 className="text-lg font-bold">{departamento.nombre}</h2>
              <p className="mt-2 text-sm leading-relaxed text-crm-muted">{departamento.descripcion}</p>
              <span className="mt-auto pt-5 text-sm font-bold text-crm-accent" aria-hidden="true">Ver procesos →</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}
