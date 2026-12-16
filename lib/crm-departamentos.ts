const departamentos = [
  { id: 'comercial', nombre: 'Comercial', descripcion: 'Aliados, prospección y ventas.', icono: '🤝', procesos: [
    { ruta: '/crm/aliados', nombre: 'Aliados', descripcion: 'Consulta y actualiza los negocios de tu red.' },
    { ruta: '/crm/pipeline', nombre: 'Seguimiento comercial', descripcion: 'Mueve oportunidades entre etapas.' },
    { ruta: '/crm/ventas', nombre: 'Ventas', descripcion: 'Registra y consulta las ventas por fecha.' },
    { ruta: '/crm/consignaciones', nombre: 'Consignación', descripcion: 'Gestiona neveras, liquidaciones y notas de entrega.' },
  ] },
  { id: 'operaciones', nombre: 'Operaciones', descripcion: 'Visitas, entregas y existencias.', icono: '📦', procesos: [
    { ruta: '/crm/ruta', nombre: 'Ruta', descripcion: 'Planifica recorridos y visitas.' },
    { ruta: '/crm/motorizado', nombre: 'Motorizado', descripcion: 'Registra recorridos y pagos de reparto.' },
    { ruta: '/crm/inventario', nombre: 'Inventario', descripcion: 'Controla materia prima, bodega y stock en aliados.', soloAdmin: true },
    { ruta: '/crm/productos', nombre: 'Productos', descripcion: 'Gestiona el catálogo, las recetas y los proveedores.' },
  ] },
  { id: 'finanzas', nombre: 'Finanzas', descripcion: 'Ingresos, egresos y saldo.', icono: '💰', procesos: [
    { ruta: '/crm/caja', nombre: 'Caja', descripcion: 'Revisa el saldo y registra movimientos de caja.', soloAdmin: true },
  ] },
  { id: 'marketing', nombre: 'Mercadeo', descripcion: 'Material de marca y presencia en Caracas.', icono: '📣', procesos: [
    { ruta: '/crm/contenido', nombre: 'Estudio de contenido', descripcion: 'Genera imágenes, animaciones y locuciones para Coqueros.' },
    { ruta: '/crm/publicidad', nombre: 'Publicidad', descripcion: 'Consulta y administra el material promocional.' },
    { ruta: '/crm/presencia', nombre: 'Presencia', descripcion: 'Explora los puntos de venta en el mapa.' },
  ] },
  { id: 'direccion', nombre: 'Dirección', descripcion: 'Indicadores y metas del negocio.', icono: '🎯', procesos: [
    { ruta: '/crm/dashboard', nombre: 'Resumen', descripcion: 'Consulta el estado general del CRM.' },
    { ruta: '/crm/objetivos', nombre: 'Objetivos', descripcion: 'Monitorea metas y consulta el análisis de IA.' },
  ] },
] as const

export function obtenerDepartamentos(rol?: string | null) {
  return departamentos.map(departamento => ({
    ...departamento,
    procesos: [...departamento.procesos].filter(proceso => !('soloAdmin' in proceso) || rol !== 'limitado'),
  })).filter(departamento => departamento.procesos.length > 0)
}
