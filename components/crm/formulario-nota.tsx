'use client'

import { useRef, useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { crearEntregaConsignacion, crearNotaVentaDirecta, liquidarNeveraAliado } from '@/lib/actions/consignaciones'
import { dinero, fechaLocal, nombreProducto, precioB2B, tiposNota } from '@/lib/consignaciones'
import type { MetodoPago, Producto, StockAliado, TipoNotaEntrega } from '@/lib/types'
import type { AliadoNevera } from './consignaciones-cliente'
import { boton, campo, ModalOperacion, secundario, SelectorMetodo } from './consignacion-controles'

type Fila = {
  clave: number; producto_id: string; descripcion: string; cantidad: string; precio: string
  previo: number; conteo: string; merma: string; reposicion: string
}
const filaVacia = (clave: number): Fila => ({
  clave, producto_id: '', descripcion: '', cantidad: '1', precio: '', previo: 0, conteo: '0', merma: '0', reposicion: '0',
})
const redondear = (numero: number) => Math.round(numero * 100) / 100
const vendidas = (fila: Fila) => redondear(fila.previo - Number(fila.conteo) - Number(fila.merma))

export default function FormularioNota({ tipo, aliadoInicial, aliados, productos, stock, bodega, cerrar }: {
  tipo: TipoNotaEntrega; aliadoInicial?: string; aliados: AliadoNevera[]; productos: Producto[];
  stock: StockAliado[]; bodega: { producto_id: string; stock_actual: number }[]; cerrar: () => void
}) {
  const router = useRouter()
  const [aliado, setAliado] = useState(aliadoInicial ?? '')
  const [estadoPago, setEstadoPago] = useState<'pendiente' | 'pagada'>('pendiente')
  const [ocupado, setOcupado] = useState(false)
  const [error, setError] = useState('')
  const solicitud = useRef<string | null>(null)
  const siguiente = useRef(1)
  const corte = tipo === 'liquidacion'
  const directa = tipo === 'venta-directa'
  const catalogo = new Map(productos.map(p => [p.id, p]))
  const precios = (id: string, aliadoId: string) => {
    const producto = catalogo.get(id)
    return String(aliadoId ? precioB2B(producto) : producto?.precio_final ?? producto?.precio_detal ?? 0)
  }
  const [filas, setFilas] = useState<Fila[]>(() => corte
    ? stock.filter(s => s.aliado_id === aliadoInicial).map((s, clave) => ({
      ...filaVacia(clave), producto_id: s.producto_id, previo: Number(s.cantidad), conteo: String(s.cantidad),
      precio: precios(s.producto_id, aliadoInicial ?? ''),
    })) : [filaVacia(0)])

  function editar(clave: number, cambios: Partial<Fila>) {
    setFilas(estado => estado.map(fila => fila.clave === clave ? { ...fila, ...cambios } : fila))
  }

  const total = filas.reduce((sum, fila) => sum + redondear(Number(fila.precio) * (corte ? vendidas(fila) : Number(fila.cantidad))), 0)
  const conteoInvalido = corte && filas.some(fila => vendidas(fila) < 0)

  async function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    const datos = new FormData(evento.currentTarget)
    const campoTexto = (nombre: string) => String(datos.get(nombre) ?? '').trim() || undefined
    setOcupado(true)
    setError('')
    try {
      solicitud.current ??= crypto.randomUUID()
      const base = { aliadoId: aliado || undefined, solicitud: solicitud.current, fecha: campoTexto('fecha'), notas: campoTexto('notas') }
      const items = filas.map(fila => ({
        producto_id: fila.producto_id, cantidad: Number(fila.cantidad), precio_unit: Number(fila.precio),
      }))
      let resultado: Awaited<ReturnType<typeof crearNotaVentaDirecta>>
      if (corte) {
        resultado = await liquidarNeveraAliado({
          ...base, aliadoId: aliado, estadoPago, metodo: campoTexto('metodo') as MetodoPago | undefined,
          items: filas.map(fila => ({
            producto_id: fila.producto_id, stock_anterior: fila.previo, conteo_actual: Number(fila.conteo),
            merma: Number(fila.merma), reposicion: Number(fila.reposicion), precio_unit: Number(fila.precio),
          })),
        })
      } else if (directa) {
        resultado = await crearNotaVentaDirecta({
          ...base, items: items.map((fila, indice) => ({
            ...fila, producto_id: fila.producto_id || undefined, descripcion: filas[indice].descripcion.trim() || undefined,
          })),
          clienteNombre: campoTexto('clienteNombre'), clienteRif: campoTexto('clienteRif'),
          clienteDireccion: campoTexto('clienteDireccion'), clienteTelefono: campoTexto('clienteTelefono'), clienteCorreo: campoTexto('clienteCorreo'),
        })
      } else {
        resultado = await crearEntregaConsignacion({ ...base, aliadoId: aliado, items })
      }
      if (!resultado.id) throw new Error(resultado.error)
      cerrar()
      router.push(`/crm/notas/${resultado.id}`)
    } catch (error) {
      setError(error instanceof Error ? error.message : 'No se pudo emitir la nota.')
    } finally {
      setOcupado(false)
    }
  }

  return (
    <ModalOperacion titulo={corte ? 'Corte y liquidación de nevera' : `Nueva nota · ${tiposNota[tipo]}`} cerrar={() => { if (!ocupado) cerrar() }}>
      <form className="space-y-4" onSubmit={enviar}>
        <fieldset disabled={ocupado} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="text-sm font-semibold">Aliado
              <select className={campo} value={aliado} required={!directa} disabled={corte} onChange={e => {
                const id = e.target.value
                setAliado(id)
                setFilas(actual => actual.map(fila => fila.producto_id ? { ...fila, precio: precios(fila.producto_id, id) } : fila))
              }}>
                <option value="">{directa ? 'Cliente sin aliado registrado' : 'Selecciona un aliado'}</option>
                {aliados.filter(a => a.activo || a.id === aliado).map(a => <option key={a.id} value={a.id}>{a.nombre}</option>)}
              </select>
            </label>
            <label className="text-sm font-semibold">Fecha de expedición
              <input className={campo} name="fecha" type="date" defaultValue={fechaLocal()} required />
            </label>
          </div>

          {directa && !aliado && <div className="grid gap-3 sm:grid-cols-2">
            {([
              ['clienteNombre', 'Nombre / Razón social', 'text'], ['clienteRif', 'C.I. / RIF', 'text'],
              ['clienteDireccion', 'Dirección', 'text'], ['clienteTelefono', 'Teléfono', 'tel'], ['clienteCorreo', 'Correo', 'email'],
            ] as const).map(([nombre, etiqueta, input]) => <label key={nombre} className="text-sm font-semibold">{etiqueta}
              <input className={campo} name={nombre} type={input} required={nombre === 'clienteNombre'} maxLength={250} />
            </label>)}
          </div>}

          {filas.map(fila => {
            const producto = catalogo.get(fila.producto_id)
            const disponible = bodega.find(b => b.producto_id === fila.producto_id)?.stock_actual ?? 0
            return <section key={fila.clave} className="space-y-2 rounded-xl border border-crm-line bg-crm-panel p-3">
              {corte ? <h3 className="font-semibold">{producto ? nombreProducto(producto) : 'Producto'} · {fila.previo} en nevera</h3> :
                <label className="block text-sm font-semibold">Producto
                  <select className={campo} required={!directa} value={fila.producto_id} onChange={e => editar(fila.clave, {
                    producto_id: e.target.value, precio: e.target.value ? precios(e.target.value, aliado) : '',
                  })}>
                    <option value="">{directa ? 'Descripción libre' : 'Selecciona un producto'}</option>
                    {productos.filter(p => p.activo).map(p => <option key={p.id} value={p.id}
                      disabled={!directa && filas.some(f => f.clave !== fila.clave && f.producto_id === p.id)}>{nombreProducto(p)}</option>)}
                  </select>
                </label>}
              {directa && !producto && <label className="block text-sm font-semibold">Descripción
                <input className={campo} required maxLength={250} value={fila.descripcion} onChange={e => editar(fila.clave, { descripcion: e.target.value })} />
              </label>}
              {!directa && <p className="text-sm">Disponible en bodega {disponible} uds.</p>}
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {corte ? <>
                  <Numero etiqueta="Conteo físico" valor={fila.conteo} max={fila.previo} cambiar={conteo => editar(fila.clave, { conteo })} />
                  <Numero etiqueta="Merma" valor={fila.merma} max={fila.previo} cambiar={merma => editar(fila.clave, { merma })} />
                  <Numero etiqueta="Reposición" valor={fila.reposicion} max={disponible} cambiar={reposicion => editar(fila.clave, { reposicion })} />
                </> : <Numero etiqueta="Cantidad" valor={fila.cantidad} min={0.01} max={!directa && producto ? disponible : undefined} cambiar={cantidad => editar(fila.clave, { cantidad })} />}
                <Numero etiqueta="Precio unit. (USD)" valor={fila.precio} cambiar={precio => editar(fila.clave, { precio })} />
              </div>
              {corte && <p className={vendidas(fila) < 0 ? 'text-sm text-crm-danger' : 'text-sm'}>
                {vendidas(fila) < 0 ? 'El conteo y la merma superan el stock previo.' :
                  `${vendidas(fila)} vendidas · ${redondear(Number(fila.conteo) + Number(fila.reposicion))} quedan en nevera`}
              </p>}
              {!corte && filas.length > 1 && <button type="button" className={secundario} onClick={() => setFilas(actual => actual.filter(f => f.clave !== fila.clave))}>Quitar producto</button>}
            </section>
          })}
          {!corte && <button type="button" className={secundario} onClick={() => {
            const clave = siguiente.current++
            setFilas(actual => [...actual, filaVacia(clave)])
          }}>+ Agregar producto</button>}
          {corte && <div className="grid gap-3 sm:grid-cols-2">
            <label className="text-sm font-semibold">Estado de cobro
              <select className={campo} value={estadoPago} onChange={e => setEstadoPago(e.target.value as typeof estadoPago)}>
                <option value="pendiente">Pendiente · a crédito</option><option value="pagada">Pagada</option>
              </select>
            </label>
            {estadoPago === 'pagada' && total > 0 && <SelectorMetodo />}
          </div>}
          <label className="block text-sm font-semibold">Observaciones
            <textarea className={campo} name="notas" rows={2} maxLength={1000} />
          </label>
        </fieldset>
        <p className="font-semibold">{tipo === 'consignacion' ? 'Valor en consignación' : 'Total'} {dinero(total)}</p>
        {error && <p role="alert" className="text-crm-danger">{error}</p>}
        <button className={boton} disabled={ocupado || conteoInvalido || !filas.length}>{ocupado ? 'Emitiendo…' : 'Emitir nota de entrega'}</button>
      </form>
    </ModalOperacion>
  )
}

function Numero({ etiqueta, valor, min = 0, max = 99999999.99, cambiar }: {
  etiqueta: string; valor: string; min?: number; max?: number; cambiar: (valor: string) => void
}) {
  return <label className="text-sm font-semibold">{etiqueta}
    <input className={campo} type="number" inputMode="decimal" required min={min} max={max} step="0.01"
      value={valor} onChange={e => cambiar(e.target.value)} />
  </label>
}
