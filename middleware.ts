import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

export async function middleware(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() { return request.cookies.getAll() },
        setAll(cookiesToSet: { name: string; value: string; options?: object }[]) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
          supabaseResponse = NextResponse.next({ request })
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          )
        },
      },
    }
  )

  const { data: { user } } = await supabase.auth.getUser()
  const path = request.nextUrl.pathname

  if (!user && path.startsWith('/crm') && path !== '/crm/login') {
    const url = request.nextUrl.clone()
    url.pathname = '/crm/login'
    return NextResponse.redirect(url)
  }

  if (user && path === '/crm/login') {
    const url = request.nextUrl.clone()
    url.pathname = '/crm/dashboard'
    return NextResponse.redirect(url)
  }

  // Role gate: rol='limitado' no puede entrar a /caja ni /inventario.
  // Default (sin rol) = acceso completo.
  if (user) {
    const rol = (user.app_metadata?.rol as string | undefined) ?? null
    const esRestringido = path.startsWith('/crm/caja') || path.startsWith('/crm/inventario')
    if (rol === 'limitado' && esRestringido) {
      const url = request.nextUrl.clone()
      url.pathname = '/crm/dashboard'
      return NextResponse.redirect(url)
    }
  }

  return supabaseResponse
}

export const config = {
  matcher: ['/crm/:path*'],
}
