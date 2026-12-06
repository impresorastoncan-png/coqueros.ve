const tonos: Record<string, string> = {
  '#6fb04a': 'accent', '#4a7830': 'accent', '#fdc829': 'warning',
  '#ef4444': 'danger', '#006994': 'info', '#67c8f0': 'info', '#a78bfa': 'analysis',
}

export function colorIndicador(color: string) {
  return `rgb(var(--crm-${tonos[color.toLowerCase()] ?? 'ink'}))`
}
