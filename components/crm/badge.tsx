function Etiqueta({ nombre, color }: { nombre: string; color: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded border border-crm-line bg-crm-soft px-2 py-0.5 text-xs font-semibold text-crm-ink">
      <span className="size-2 shrink-0 rounded-full ring-1 ring-crm-ink/30" style={{ backgroundColor: color }} aria-hidden="true" />
      {nombre}
    </span>
  )
}

export function StageBadge({ nombre, color }: { nombre: string; color?: string | null }) {
  return <Etiqueta nombre={nombre} color={color ?? '#6FB04A'} />
}

const coloresTipo: Record<string, string> = {
  'cafetería': '#FDC829', restaurante: '#f97316', gimnasio: '#6FB04A',
  'pilates-yoga': '#a78bfa', market: '#006994', otro: '#94a3b8',
}

export function TipoBadge({ tipo }: { tipo: string }) {
  return <Etiqueta nombre={tipo} color={coloresTipo[tipo] ?? coloresTipo.otro} />
}
