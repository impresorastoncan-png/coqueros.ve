'use client'

import Image from 'next/image'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { obtenerDepartamentos } from '@/lib/crm-departamentos'

export default function CrmShell({ children, userRol, autenticado, temaInicial }: {
  children: React.ReactNode; userRol?: string | null; autenticado: boolean; temaInicial: 'claro' | 'oscuro'
}) {
  const [tema, setTema] = useState(temaInicial)
  const pathname = usePathname()
  const router = useRouter()
  const oscuro = tema === 'oscuro'
  const departamento = obtenerDepartamentos(userRol).find(item =>
    pathname === `/crm/departamentos/${item.id}` ||
    item.procesos.some(proceso => pathname === proceso.ruta || pathname.startsWith(proceso.ruta + '/')) ||
    (item.id === 'comercial' && pathname.startsWith('/crm/notas/')))
  const dentroDelDepartamento = departamento && pathname !== `/crm/departamentos/${departamento.id}`

  function cambiarTema() {
    const siguiente = oscuro ? 'claro' : 'oscuro'
    setTema(siguiente)
    document.cookie = `crm-tema=${siguiente}; Path=/crm; Max-Age=31536000; SameSite=Lax${location.protocol === 'https:' ? '; Secure' : ''}`
  }

  async function cerrarSesion() {
    const { error } = await createClient().auth.signOut()
    if (error) return
    router.replace('/crm/login')
    router.refresh()
  }

  return (
    <div className="crm-tema min-h-screen font-sans" data-tema={tema}>
      <header className="sticky top-0 z-30 border-b border-crm-line bg-crm-panel print:hidden">
        <div className="mx-auto flex max-w-[90rem] flex-wrap items-center justify-between gap-2 px-4 py-3 sm:px-8">
          <Link href={autenticado ? '/crm' : '/crm/login'} className="flex min-h-10 items-center gap-2 font-bebas text-xl tracking-widest" aria-label="Coqueros CRM">
            <Image src="/coquito.jpeg" alt="" width={34} height={34} className="rounded-full bg-white object-contain" />
            COQUEROS
          </Link>
          <div className="flex flex-wrap items-center gap-1 sm:gap-2">
            <button type="button" onClick={cambiarTema} aria-pressed={oscuro} className="crm-control">
              <span aria-hidden="true">☾</span> Tema oscuro
            </button>
            {autenticado && <button type="button" onClick={cerrarSesion} className="crm-control">Cerrar sesión</button>}
          </div>
        </div>
        {autenticado && pathname !== '/crm' && (
          <nav className="mx-auto flex max-w-[90rem] items-center gap-2 px-4 pb-2 text-sm sm:px-8" aria-label="Ubicación">
            <Link href="/crm" className="font-semibold text-crm-accent hover:underline">Departamentos</Link>
            {departamento && <>
              <span className="text-crm-muted" aria-hidden="true">/</span>
              {dentroDelDepartamento
                ? <Link href={`/crm/departamentos/${departamento.id}`} className="font-semibold text-crm-accent hover:underline">{departamento.nombre}</Link>
                : <span aria-current="page" className="text-crm-muted">{departamento.nombre}</span>}
            </>}
          </nav>
        )}
      </header>
      <main>{children}</main>
    </div>
  )
}
