import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import Link from 'next/link'

export const dynamic = 'force-dynamic'

export default async function ProductosPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/crm/login')

  const { data: productos } = await supabase
    .from('productos')
    .select('*')
    .order('nombre')
    .order('presentacion')

  const grupos = new Map<string, typeof productos>()
  ;(productos ?? []).forEach(p => {
    const g = grupos.get(p.nombre) ?? []
    g.push(p)
    grupos.set(p.nombre, g)
  })

  return (
    <div className="p-6 lg:p-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="font-bebas text-3xl tracking-widest text-crm-ink">PRODUCTOS</h1>
          <p className="text-crm-muted text-sm mt-0.5">Catálogo, precios, recetas y bitácora de producción.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/crm/productos/ingredientes"
            className="text-xs font-semibold uppercase tracking-wider px-4 py-2 rounded border border-crm-line text-crm-muted hover:bg-crm-panel transition-colors"
          >
            Ingredientes
          </Link>
          <Link
            href="/crm/productos/proveedores"
            className="text-xs font-semibold uppercase tracking-wider px-4 py-2 rounded border border-crm-line text-crm-muted hover:bg-crm-panel transition-colors"
          >
            Proveedores
          </Link>
          <Link
            href="/crm/productos/nuevo"
            className="bg-crm-action hover:bg-crm-action-hover text-white text-xs font-semibold uppercase tracking-wider px-4 py-2 rounded transition-colors"
          >
            + Nuevo producto
          </Link>
        </div>
      </div>

      <div className="space-y-6">
        {[...grupos.entries()].map(([nombre, items]) => (
          <div key={nombre} className="bg-crm-panel border border-crm-line rounded-lg overflow-hidden">
            <div className="px-5 py-3 border-b border-crm-line flex items-center gap-3">
              <span className="text-lg">
                {nombre.includes('Agua') ? '💧' : nombre.includes('Leche') ? '🥛' : '🥥'}
              </span>
              <h2 className="font-bebas text-xl tracking-widest text-crm-ink">{nombre.toUpperCase()}</h2>
            </div>
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-crm-line bg-crm-soft">
                  <th className="text-left px-4 py-2 text-[10px] font-bold text-crm-muted uppercase tracking-widest">Presentación</th>
                  <th className="text-right px-4 py-2 text-[10px] font-bold text-crm-muted uppercase tracking-widest">Costo</th>
                  <th className="text-right px-4 py-2 text-[10px] font-bold text-crm-muted uppercase tracking-widest">P. Aliado</th>
                  <th className="text-right px-4 py-2 text-[10px] font-bold text-crm-muted uppercase tracking-widest">P. Mayor</th>
                  <th className="text-right px-4 py-2 text-[10px] font-bold text-crm-muted uppercase tracking-widest">P. Final</th>
                  <th className="text-right px-4 py-2 text-[10px] font-bold text-crm-muted uppercase tracking-widest">Ganancia</th>
                  <th className="px-4 py-2"></th>
                </tr>
              </thead>
              <tbody>
                {(items ?? []).map(p => (
                  <tr key={p.id} className="border-b border-crm-line hover:bg-crm-accent/5 transition-colors group">
                    <td className="px-4 py-2.5 font-semibold text-crm-ink">{p.presentacion}</td>
                    <td className="px-4 py-2.5 text-right text-crm-muted">{fmt(p.costo)}</td>
                    <td className="px-4 py-2.5 text-right text-crm-muted">{fmt(p.precio_aliado)}</td>
                    <td className="px-4 py-2.5 text-right text-crm-muted">{fmt(p.precio_mayor)}</td>
                    <td className="px-4 py-2.5 text-right text-crm-warning font-semibold">{fmt(p.precio_final)}</td>
                    <td className="px-4 py-2.5 text-right text-crm-accent font-semibold">{fmt(gananciaCalc(p.precio_final, p.costo))}</td>
                    <td className="px-4 py-2.5 text-right">
                      <Link href={`/crm/productos/${p.id}`} className="text-xs text-crm-accent hover:underline">
                        Ficha →
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ))}
      </div>
    </div>
  )
}

function fmt(n: number | null) {
  if (n == null) return <span className="text-crm-muted">—</span>
  return `$${n.toFixed(2)}`
}

function gananciaCalc(precioFinal: number | null, costo: number | null): number | null {
  if (precioFinal == null || costo == null) return null
  return Number(precioFinal) - Number(costo)
}
