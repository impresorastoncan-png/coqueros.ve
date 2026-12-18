export type Rol = 'admin' | 'vendedor' | 'motorizado'

export type TipoAliado =
  | 'cafetería'
  | 'restaurante'
  | 'gimnasio'
  | 'pilates-yoga'
  | 'market'
  | 'otro'

export type TipoInteraccion =
  | 'visita'
  | 'llamada'
  | 'whatsapp'
  | 'email'
  | 'degustación'
  | 'otro'

export interface PipelineStage {
  id: string
  nombre: string
  orden: number
  color: string | null
  created_at: string
}

export interface Producto {
  id: string
  nombre: string
  presentacion: string
  descripcion: string | null
  costo: number | null
  precio_mayor: number | null
  precio_final: number | null
  precio_detal: number | null
  precio_aliado: number | null
  ganancia: number | null
  unidad_medida: string | null
  activo: boolean
  created_at: string
  updated_at: string
}

export interface Proveedor {
  id: string
  nombre: string
  contacto: string | null
  telefono: string | null
  email: string | null
  direccion: string | null
  notas: string | null
  activo: boolean
  created_at: string
  updated_at: string
}

export type CategoriaIngrediente = 'materia-prima' | 'empaque' | 'etiqueta' | 'otro'

export interface Ingrediente {
  id: string
  nombre: string
  categoria: CategoriaIngrediente | null
  unidad: string | null
  costo_unitario: number | null
  proveedor_id: string | null
  notas: string | null
  activo: boolean
  stock_actual: number
  stock_minimo: number
  created_at: string
  updated_at: string
  proveedor?: Proveedor | null
}

export interface ProductoStock {
  id: string
  producto_id: string
  stock_actual: number
  stock_minimo: number
  updated_at: string
  producto?: Producto
}

export interface StockAliado {
  id: string
  aliado_id: string
  producto_id: string
  cantidad: number
  updated_at: string
  aliado?: { id: string; nombre: string; zona: string | null }
  producto?: Producto
}

export type AmbitoStock = 'materia-prima' | 'producto' | 'consignacion'
export type OperacionStock = 'entrada' | 'salida' | 'ajuste' | 'venta' | 'merma' | 'traslado' | 'restock'

export interface MovimientoStock {
  id: string
  ambito: AmbitoStock
  operacion: OperacionStock
  ingrediente_id: string | null
  producto_id: string | null
  aliado_id: string | null
  cantidad: number
  cantidad_antes: number | null
  cantidad_despues: number | null
  motivo: string | null
  venta_id: string | null
  autor: string | null
  fecha: string
}

export interface ProductoIngrediente {
  id: string
  producto_id: string
  ingrediente_id: string
  cantidad: number
  notas: string | null
  created_at: string
  ingrediente?: Ingrediente
}

export type TipoNotaProducto = 'prueba' | 'ajuste' | 'proximo-paso' | 'incidente' | 'otro'

export interface ProductoNota {
  id: string
  producto_id: string
  tipo: TipoNotaProducto | null
  titulo: string
  contenido: string | null
  fecha: string
  autor: string | null
  created_at: string
}

export const MODELOS_NEGOCIO = { consignacion: 'Consignación', pago: 'Pago' } as const
export type ModeloNegocio = keyof typeof MODELOS_NEGOCIO

export interface Aliado {
  modelo_negocio: ModeloNegocio | null
  rif: string | null
  razon_social: string | null
  id: string
  nombre: string
  tipo: TipoAliado
  zona: string | null
  direccion: string | null
  lat: number | null
  lng: number | null
  pipeline_stage_id: string | null
  producto_principal_id: string | null
  producto_interes_id: string | null
  tiene_nevera: boolean
  notas: string | null
  activo: boolean
  created_at: string
  updated_at: string
  pipeline_stage?: PipelineStage
  producto_principal?: Producto | null
  producto_interes?: Producto | null
  contactos?: Contacto[]
}

export interface Contacto {
  id: string
  aliado_id: string
  nombre: string
  cargo: string | null
  telefono: string | null
  email: string | null
  es_principal: boolean
  created_at: string
}

export interface Interaccion {
  id: string
  aliado_id: string
  tipo: TipoInteraccion
  fecha: string
  resultado: string | null
  proximo_paso: string | null
  responsable: string | null
  created_at: string
}

export interface Usuario {
  id: string
  nombre: string | null
  rol: Rol
  activo: boolean
  created_at: string
}

export type MetodoPago =
  | 'efectivo-usd'
  | 'efectivo-bs'
  | 'transferencia'
  | 'pago-movil'
  | 'zelle'
  | 'binance'
  | 'otro'

export interface Venta {
  estado_pago: EstadoPagoVenta
  monto_pagado: number | null
  id: string
  fecha: string
  aliado_id: string | null
  metodo_pago: MetodoPago | null
  notas: string | null
  monto_total: number
  tasa_iva: number
  monto_iva: number
  costo_total: number
  ganancia: number
  created_at: string
  updated_at: string
  aliado?: { id: string; nombre: string } | null
  items?: VentaItem[]
}

export type EstadoPagoVenta = 'pendiente' | 'parcial' | 'pagada'
export type TipoNotaEntrega = 'consignacion' | 'liquidacion' | 'venta-directa'

export interface NotaEntrega {
  monto_iva: number
  id: string
  numero: number
  tipo: TipoNotaEntrega
  estado: 'borrador' | 'emitida' | 'anulada'
  fecha: string
  aliado_id: string | null
  venta_id: string | null
  cliente_nombre: string
  cliente_rif: string | null
  cliente_direccion: string | null
  cliente_telefono: string | null
  cliente_correo: string | null
  subtotal: number
  total: number
  notas: string | null
  recibido_por: string | null
  recibido_ci: string | null
  firma_data_url: string | null
  firmado_at: string | null
  created_at: string
  updated_at: string
}

export interface NotaEntregaItem {
  id: string
  nota_entrega_id: string
  producto_id: string | null
  descripcion: string
  cantidad: number
  precio_unit: number
  subtotal: number
  stock_anterior: number | null
  conteo_actual: number | null
  merma: number | null
  reposicion: number | null
  created_at: string
}

export interface Cobro {
  id: string
  aliado_id: string | null
  pedido_id: string | null
  venta_id: string | null
  nota_entrega_id: string | null
  monto: number | null
  metodo: MetodoPago | null
  referencia: string | null
  estado: string | null
  fecha: string
  solicitud_id: string | null
  created_at: string
}

export interface VentaItem {
  id: string
  venta_id: string
  producto_id: string | null
  descripcion: string | null
  cantidad: number
  precio_unit: number
  costo_unit: number
  subtotal: number
  subtotal_costo: number
  created_at: string
  producto?: Producto | null
}

export type CategoriaObjetivo = 'financiero' | 'comercial' | 'operativo' | 'personal'
export type MetricaObjetivo =
  | 'ganancia_mensual'
  | 'ganancia_semanal'
  | 'ganancia_acumulada'
  | 'saldo_caja'
  | 'ventas_mensual'
  | 'ventas_semanal'
  | 'aliados_activos'
  | 'neveras_colocadas'
  | 'unidades_vendidas_mes'
  | 'custom'
export type EstadoObjetivo = 'activo' | 'cumplido' | 'pausado' | 'cancelado'
export type PrioridadObjetivo = 'alta' | 'media' | 'baja'

export interface Objetivo {
  id: string
  titulo: string
  descripcion: string | null
  categoria: CategoriaObjetivo | null
  metrica: MetricaObjetivo
  target_valor: number
  target_fecha: string | null
  valor_inicial: number
  estado: EstadoObjetivo
  prioridad: PrioridadObjetivo
  icono: string | null
  color: string | null
  notas: string | null
  created_at: string
  updated_at: string
}

// ─── Caja ────────────────────────────────────────────────────────────────────

export type CajaTipo = 'ingreso' | 'egreso'
export type CajaOrigen = 'manual' | 'venta-auto' | 'iva-auto'

export const CATEGORIAS_INGRESO = ['venta', 'aporte-personal', 'otro-ingreso'] as const
export const CATEGORIAS_EGRESO = [
  'materia-prima',
  'combustible',
  'envases',
  'nevera',
  'mantenimiento',
  'marketing',
  'personal',
  'motorizado',
  'retiro-personal',
  'otro-egreso',
] as const

export type CategoriaIngreso = typeof CATEGORIAS_INGRESO[number]
export type CategoriaEgreso = typeof CATEGORIAS_EGRESO[number]

export const LABEL_CATEGORIA_CAJA: Record<CategoriaIngreso | CategoriaEgreso | 'iva-reservado', string> = {
  'iva-reservado': 'IVA reservado',
  'venta': 'Venta',
  'aporte-personal': 'Aporte personal',
  'otro-ingreso': 'Otro ingreso',
  'materia-prima': 'Materia prima',
  'combustible': 'Combustible',
  'envases': 'Envases',
  'nevera': 'Nevera',
  'mantenimiento': 'Mantenimiento',
  'marketing': 'Marketing',
  'personal': 'Personal / sueldos',
  'motorizado': 'Motorizado',
  'retiro-personal': 'Retiro personal',
  'otro-egreso': 'Otro egreso',
}

export interface CajaMovimiento {
  id: string
  fecha: string
  tipo: CajaTipo
  categoria: string
  monto: number
  metodo_pago: MetodoPago | null
  descripcion: string | null
  venta_id: string | null
  origen: CajaOrigen
  created_at: string
  updated_at: string
}

// ─── Motorizado ─────────────────────────────────────────────────────────────

export type EstadoRutaMotorizado = 'pendiente' | 'pagada'

export interface RutaMotorizadoSnapshotItem {
  id: string
  nombre: string
  zona: string | null
  direccion: string | null
}

export interface RutaMotorizado {
  id: string
  fecha: string
  km: number
  tarifa_usd_km: number
  costo: number
  num_paradas: number
  duracion_segundos: number | null
  origen_lat: number | null
  origen_lng: number | null
  motorizado_nombre: string | null
  notas: string | null
  snapshot: RutaMotorizadoSnapshotItem[] | null
  estado: EstadoRutaMotorizado
  pagada_at: string | null
  caja_movimiento_id: string | null
  created_at: string
  updated_at: string
}

export type TipoPublicidad = 'flyer' | 'post-ig' | 'post-wa' | 'story' | 'grafico' | 'video' | 'logo' | 'otro'
export type Plataforma = 'instagram' | 'whatsapp' | 'facebook' | 'tiktok' | 'impreso' | 'email' | 'web' | 'otro'

export interface Publicidad {
  id: string
  titulo: string
  descripcion: string | null
  tipo: TipoPublicidad | null
  plataforma: Plataforma | null
  storage_path: string | null
  url_externa: string | null
  mime_type: string | null
  tamano_bytes: number | null
  tags: string[]
  fecha_creacion: string
  autor: string | null
  activo: boolean
  created_at: string
  updated_at: string
}
