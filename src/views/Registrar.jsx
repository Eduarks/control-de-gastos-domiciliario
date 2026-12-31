import { useId, useState } from 'react'
import { ChevronDown, TriangleAlert } from 'lucide-react'
import { calcularDetalles, revisarCalculo } from '../lib/calculo.js'
import { contextoDePago } from '../lib/datos.js'
import { MESES, idDeMes, siguienteMes, tituloDe } from '../lib/fechas.js'
import { soles } from '../lib/formato.js'
import InputMonto from '../components/InputMonto.jsx'
import Modal from '../components/Modal.jsx'
import { Aportes } from '../components/Listas.jsx'

export default function Registrar({ datos, pago, onGuardar, onCancelar, avisar, ocupado }) {
  const { config, pagos } = datos
  const uid = useId()
  const [elegido, setElegido] = useState(null) // null = seguir el mes sugerido
  const [montos, setMontos] = useState(() =>
    Object.fromEntries((pago?.detalles?.servicios ?? []).map((s) => [s.id, Math.round(s.monto * 100)])),
  )
  const [comentarios, setComentarios] = useState(pago?.comentarios ?? '')
  const [usarActual, setUsarActual] = useState(false)
  const [reemplazar, setReemplazar] = useState(null)

  const periodo = pago ?? elegido ?? siguienteMes(pagos)
  const ctx = contextoDePago(usarActual ? null : pago, config)
  const centavosDe = (s) => montos[s.id] ?? Math.round((s.valorDefecto ?? 0) * 100)
  const servicios = ctx.servicios.map((s) => ({ ...s, monto: centavosDe(s) / 100 }))
  const detalles = calcularDetalles(servicios, ctx.participantes)
  const avisos = revisarCalculo(servicios, ctx.participantes)
  const existente = !pago && pagos.find((p) => p.id === idDeMes(periodo.anio, periodo.mesIndex))
  const conSuministro = config.servicios.filter((s) => s.activo && s.suministro.trim())

  const anioHoy = new Date().getFullYear()
  const conocidos = [anioHoy, periodo.anio, ...pagos.map((p) => p.anio)]
  const desde = Math.min(...conocidos) - 2
  const anios = Array.from({ length: Math.max(...conocidos) + 2 - desde }, (_, i) => desde + i)

  const guardar = async () => {
    const ok = await onGuardar({
      ...pago,
      id: idDeMes(periodo.anio, periodo.mesIndex),
      anio: periodo.anio,
      mes: MESES[periodo.mesIndex],
      mesIndex: periodo.mesIndex,
      comentarios: comentarios.trim(),
      fechaRegistro: pago?.fechaRegistro || new Date().toISOString(),
      detalles,
    })
    setReemplazar(null)
    if (ok && !pago) {
      setElegido(null)
      setMontos({})
      setComentarios('')
      window.scrollTo(0, 0)
    }
  }

  const enviar = (e) => {
    e.preventDefault()
    if (detalles.totalGeneral <= 0) return avisar('Ingresa al menos un monto antes de guardar.', true)
    if (detalles.totalCompartido > 0 && !ctx.participantes.some((p) => p.pagaCompartidos))
      return avisar('Nadie divide los compartidos. Marca «Divide compartidos» en al menos una persona, en Configuración.', true)
    if (existente) return setReemplazar(existente)
    guardar()
  }

  const grupo = (tipo, titulo) => {
    const lista = servicios.filter((s) => s.tipo === tipo)
    if (!lista.length) return null
    return (
      <fieldset className="mt-6">
        <legend className="font-bold">{titulo}</legend>
        <div className="mt-1 divide-y divide-linea">
          {lista.map((s) => {
            const quien = ctx.participantes.find((p) => p.id === (tipo === 'compartido' ? s.pagadoPorId : s.asignadoAId))
            const id = `${uid}-${s.id}`
            return (
              <div key={s.id} className="flex items-center justify-between gap-4 py-3">
                <label htmlFor={id} className="min-w-0 flex-1 break-words">
                  {s.nombre}
                  {quien && <span className="block text-sm text-tinta-2">{tipo === 'compartido' ? `Lo adelanta ${quien.nombre}` : `Lo paga ${quien.nombre}`}</span>}
                </label>
                <InputMonto id={id} className="w-40 shrink-0" centavos={centavosDe(s)} onChange={(c) => setMontos((m) => ({ ...m, [s.id]: c }))} />
              </div>
            )
          })}
        </div>
      </fieldset>
    )
  }

  return (
    <form onSubmit={enviar} className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
      <div className="space-y-4">
        {conSuministro.length > 0 && (
          <details className="group rounded-lg border border-[#a9b5c9]">
            <summary className="flex list-none items-center justify-between px-5 py-3 font-semibold">
              Números de suministro
              <ChevronDown size={20} className="group-open:rotate-180" />
            </summary>
            <dl className="grid gap-x-8 gap-y-3 px-5 pb-4 sm:grid-cols-2">
              {conSuministro.map((s) => (
                <div key={s.id} className="flex justify-between gap-4">
                  <dt className="text-tinta-2">{s.nombre}</dt>
                  <dd className="cifra select-all break-all font-semibold">{s.suministro}</dd>
                </div>
              ))}
            </dl>
          </details>
        )}

        <section className="panel">
          <h2 className="titulo">{pago ? `Editar ${tituloDe(pago)}` : 'Registrar pago del mes'}</h2>
          <div className="mt-4 grid grid-cols-[3fr_2fr] gap-3">
            <label className="font-semibold">
              Mes
              <select className="campo mt-1 font-normal" disabled={!!pago} value={periodo.mesIndex} onChange={(e) => setElegido({ anio: periodo.anio, mesIndex: Number(e.target.value) })}>
                {MESES.map((m, i) => <option key={m} value={i}>{m}</option>)}
              </select>
            </label>
            <label className="font-semibold">
              Año
              <select className="campo mt-1 font-normal" disabled={!!pago} value={periodo.anio} onChange={(e) => setElegido({ mesIndex: periodo.mesIndex, anio: Number(e.target.value) })}>
                {anios.map((a) => <option key={a}>{a}</option>)}
              </select>
            </label>
          </div>
          {existente && <Aviso>{tituloDe(existente)} ya está registrado. Si guardas, reemplazarás sus montos.</Aviso>}
          {pago?.detalles?.servicios.length > 0 && (
            <label className="mt-4 flex items-start gap-3 text-tinta-2">
              <input type="checkbox" className="mt-1 size-4 accent-azul" checked={usarActual} onChange={(e) => setUsarActual(e.target.checked)} />
              <span>Recalcular con las personas y servicios de hoy, en lugar de los que había ese mes</span>
            </label>
          )}

          {servicios.length === 0 && <Aviso>No hay servicios activos. Actívalos o añade uno en Configuración.</Aviso>}
          {grupo('compartido', 'Servicios compartidos')}
          {grupo('individual', 'Gastos individuales')}
          <p className="mt-2 text-sm text-tinta-2">Escribe solo los números, incluidos los centavos: 5000 se convierte en 50.00.</p>

          <label className="mt-6 block font-semibold">
            Comentarios (opcional)
            <textarea className="campo mt-1 font-normal" rows={3} value={comentarios} onChange={(e) => setComentarios(e.target.value)} />
          </label>
        </section>
      </div>

      <aside className="lg:sticky lg:top-6">
        <div className="talon">
          <h2 className="titulo">Aporte por persona</h2>
          <p className="text-tinta-2">{tituloDe(periodo)}</p>
          <div className="mt-3"><Aportes deudas={detalles.deudas} /></div>
          <dl className="mt-3 space-y-1 border-t-2 border-tinta pt-3">
            <Total nombre="Total compartido" valor={detalles.totalCompartido} />
            <Total nombre="Cuota compartida" valor={detalles.cuotaBaseCompartida} />
            {detalles.totalIndividual > 0 && <Total nombre="Gastos individuales" valor={detalles.totalIndividual} />}
            <Total nombre="Total general" valor={detalles.totalGeneral} fuerte />
          </dl>
        </div>
        {avisos.map((a) => <Aviso key={a}>{a}</Aviso>)}
        <div className="mt-4 flex gap-3">
          {pago && <button type="button" className="boton boton-sec" onClick={onCancelar}>Cancelar</button>}
          <button type="submit" disabled={ocupado} className="boton boton-pri flex-1 text-lg disabled:opacity-60">{ocupado ? 'Guardando…' : pago ? 'Guardar cambios' : 'Guardar pago'}</button>
        </div>
      </aside>

      {reemplazar && (
        <Modal titulo={`¿Reemplazar ${tituloDe(reemplazar)}?`} confirmar="Reemplazar" peligro onCerrar={() => setReemplazar(null)} onConfirmar={guardar}>
          Ese mes ya tiene un registro{reemplazar.detalles ? ` por ${soles(reemplazar.detalles.totalGeneral)}` : ''}. Se perderán sus montos y comentarios.
        </Modal>
      )}
    </form>
  )
}

const Aviso = ({ children }) => (
  <p className="mt-4 flex gap-3 rounded-md bg-[#fff1c9] px-4 py-3">
    <TriangleAlert size={20} className="mt-0.5 shrink-0" />
    <span>{children}</span>
  </p>
)

const Total = ({ nombre, valor, fuerte }) => (
  <div className={`flex justify-between gap-4 ${fuerte ? 'font-bold' : 'text-tinta-2'}`}>
    <dt>{nombre}</dt>
    <dd className="cifra">{soles(valor)}</dd>
  </div>
)
