'use client'

import { useRef, useState } from 'react'
import { StageBadge, TipoBadge } from './badge'
import { MODELOS_NEGOCIO, type Aliado, type PipelineStage, type Producto } from '@/lib/types'
import AliadoForm from './aliado-form'

export interface GrupoProducto {
  key: string
  nombre: string
  aliados: Aliado[]
}

type CamposEdicion = {
  stages: PipelineStage[]
  productos: Pick<Producto, 'id' | 'nombre' | 'presentacion' | 'activo'>[]
}

export default function AliadosSecciones({ activos, potenciales, ...campos }: {
  activos: Aliado[]; potenciales: GrupoProducto[]
} & CamposEdicion) {
  const totalPotenciales = potenciales.reduce((suma, grupo) => suma + grupo.aliados.length, 0)
  return (
    <div className="space-y-8">
      <section aria-labelledby="aliados-activos">
        <h2 id="aliados-activos" className="mb-3 text-xl font-bold">Activos <span className="text-sm font-semibold text-crm-muted">({activos.length})</span></h2>
        {activos.length ? <Tarjetas aliados={activos} {...campos} /> : <Vacio>No hay aliados activos con los filtros aplicados.</Vacio>}
      </section>

      <section aria-labelledby="aliados-potenciales">
        <h2 id="aliados-potenciales" className="mb-3 text-xl font-bold">Potenciales <span className="text-sm font-semibold text-crm-muted">({totalPotenciales})</span></h2>
        {potenciales.length ? (
          <div className="space-y-3">
            {potenciales.map(grupo => (
              <details key={grupo.key} open={grupo.aliados.length <= 10} className="rounded-xl border border-crm-line bg-crm-panel">
                <summary className="cursor-pointer rounded-xl px-4 py-3 text-sm font-semibold">
                  {grupo.nombre} <span className="ml-1 text-crm-muted">({grupo.aliados.length})</span>
                </summary>
                <div className="border-t border-crm-line bg-crm-canvas p-3"><Tarjetas aliados={grupo.aliados} {...campos} /></div>
              </details>
            ))}
          </div>
        ) : <Vacio>No hay aliados potenciales con los filtros aplicados.</Vacio>}
      </section>
    </div>
  )
}

function Tarjetas({ aliados, ...campos }: CamposEdicion & { aliados: Aliado[] }) {
  return <ul className="grid items-start gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
    {aliados.map(aliado => <TarjetaAliado key={aliado.id} aliado={aliado} {...campos} />)}
  </ul>
}

function TarjetaAliado({ aliado, stages, productos }: CamposEdicion & { aliado: Aliado }) {
  const [editando, setEditando] = useState(false)
  const [guardado, setGuardado] = useState(false)
  const editar = useRef<HTMLButtonElement>(null)
  const formulario = `editar-aliado-${aliado.id}`

  function cerrar(confirmado: boolean) {
    setGuardado(confirmado)
    setEditando(false)
    editar.current?.focus()
  }

  return (
      <li className="min-w-0">
        <article className="flex flex-col rounded-2xl border border-crm-line bg-crm-panel p-5">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <h3 className="min-w-0 break-words text-lg font-bold">{aliado.nombre}</h3>
            <button ref={editar} type="button" className="crm-control" aria-expanded={editando}
              aria-controls={editando ? formulario : undefined}
              aria-label={`Editar ${aliado.nombre}`} aria-disabled={editando}
              onClick={() => { if (!editando) { setGuardado(false); setEditando(true) } }}>Editar</button>
          </div>
          <div className="my-3 flex flex-wrap gap-2">
            <TipoBadge tipo={aliado.tipo} />
            {aliado.pipeline_stage && <StageBadge nombre={aliado.pipeline_stage.nombre} color={aliado.pipeline_stage.color} />}
          </div>
          {(aliado.zona || aliado.direccion) && <p className="mb-3 break-words text-sm text-crm-muted">{[aliado.zona, aliado.direccion].filter(Boolean).join(' · ')}</p>}
          <dl className="mt-auto flex flex-wrap items-start justify-between gap-3 border-t border-crm-line pt-3 text-sm">
            <div>
              <dt className="text-crm-muted">Modelo de negocio</dt>
              <dd className="font-semibold">{aliado.modelo_negocio ? MODELOS_NEGOCIO[aliado.modelo_negocio] : 'Sin definir'}</dd>
            </div>
            {aliado.tiene_nevera && <div><dt className="text-crm-muted">Nevera</dt><dd className="font-semibold">Colocada</dd></div>}
          </dl>
          {guardado && <p role="status" className="mt-3 text-sm text-crm-accent">Cambios guardados.</p>}
          {editando && <div id={formulario} className="mt-4 border-t border-crm-line pt-4">
            <AliadoForm aliado={aliado} stages={stages} productos={productos} onGuardado={() => cerrar(true)} onCancelar={() => cerrar(false)} />
          </div>}
        </article>
      </li>
  )
}

function Vacio({ children }: { children: React.ReactNode }) {
  return <p className="rounded-xl border border-dashed border-crm-line bg-crm-panel p-4 text-sm text-crm-muted">{children}</p>
}
