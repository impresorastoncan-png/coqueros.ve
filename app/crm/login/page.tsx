'use client'

export const dynamic = 'force-dynamic'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

export default function LoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const router = useRouter()
  const supabase = createClient()

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setLoading(true)

    const { error } = await supabase.auth.signInWithPassword({ email, password })

    if (error) {
      setError('Credenciales incorrectas. Intenta de nuevo.')
      setLoading(false)
      return
    }

    router.replace('/crm')
    router.refresh()
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-crm-canvas px-4 py-10">
      <div className="w-full max-w-sm">
        {/* Logo */}
        <div className="flex flex-col items-center mb-8">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/coquito.jpeg"
            alt="Coquito"
            className="w-16 h-16 rounded-full border-2 border-crm-warning/70 object-contain bg-crm-soft mb-3 shadow-sm"
          />
          <h1 className="font-bebas tracking-widest text-crm-ink text-3xl leading-none">COQUEROS</h1>
          <p className="text-crm-accent text-xs font-semibold tracking-widest uppercase mt-1">CRM Interno</p>
        </div>

        {/* Card */}
        <div className="bg-crm-panel border border-crm-line rounded-lg p-6 sm:p-8 shadow-sm">
          <h2 className="text-crm-ink text-lg font-semibold mb-1">Iniciar sesión</h2>
          <p className="text-crm-muted text-sm mb-6">Acceso solo para el equipo Coqueros.</p>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-crm-muted uppercase tracking-wider mb-1.5">
                Correo electrónico
              </label>
              <input
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                required
                autoComplete="email"
                placeholder="tu@email.com"
                inputMode="email"
                className="w-full bg-crm-canvas border border-crm-line rounded-md px-3 py-3 text-crm-ink text-base placeholder-crm-muted focus:outline-none focus:border-crm-accent focus:bg-crm-panel focus:ring-2 focus:ring-crm-accent/20 transition"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-crm-muted uppercase tracking-wider mb-1.5">
                Contraseña
              </label>
              <input
                type="password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                required
                autoComplete="current-password"
                placeholder="••••••••"
                className="w-full bg-crm-canvas border border-crm-line rounded-md px-3 py-3 text-crm-ink text-base placeholder-crm-muted focus:outline-none focus:border-crm-accent focus:bg-crm-panel focus:ring-2 focus:ring-crm-accent/20 transition"
              />
            </div>

            {error && (
              <p className="text-crm-danger text-sm bg-crm-danger/10 border border-crm-danger/30 rounded-md px-3 py-2">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-crm-action hover:bg-crm-action-hover disabled:opacity-60 disabled:cursor-not-allowed text-white font-semibold text-sm tracking-wider uppercase py-3 rounded-md transition-colors shadow-sm"
            >
              {loading ? 'Entrando...' : 'Entrar'}
            </button>
          </form>
        </div>

        <p className="text-center text-crm-muted text-xs mt-6">
          ¿Problemas para entrar? Contacta al administrador.
        </p>
      </div>
    </div>
  )
}
