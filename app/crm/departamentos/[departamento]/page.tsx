import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { obtenerDepartamentos } from '@/lib/crm-departamentos'

export const dynamic = 'force-dynamic'

export default async function DepartamentoPage({ params }: { params: Promise<{ departamento: string }> }) {
  const { departamento } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/crm/login')
  const datos = obtenerDepartamentos(user.app_metadata?.rol).find(item => item.id === departamento)
  if (!datos) notFound()

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-8">
      <h1 className="text-3xl font-bold sm:text-4xl">{datos.nombre}</h1>
      <p className="mt-2 text-crm-muted">{datos.descripcion}</p>
      <ul className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {datos.procesos.map(proceso => (
          <li key={proceso.ruta}>
            <Link href={proceso.ruta} className="crm-tarjeta">
              <h2 className="text-lg font-bold">{proceso.nombre}</h2>
              <p className="mt-2 text-sm leading-relaxed text-crm-muted">{proceso.descripcion}</p>
              <span className="mt-auto pt-5 text-sm font-bold text-crm-accent" aria-hidden="true">Abrir →</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}
