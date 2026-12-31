import { tituloDe } from '../lib/fechas.js'
import { soles } from '../lib/formato.js'
import { Aportes, Compartidos, SinDesglose } from '../components/Listas.jsx'

export function Vacio({ onRegistrar, children }) {
  return (
    <div className="panel max-w-xl">
      <h2 className="titulo">Todavía no hay pagos registrados</h2>
      <p className="mt-2 text-tinta-2">{children}</p>
      <button type="button" className="boton boton-pri mt-5" onClick={onRegistrar}>Registrar pago</button>
    </div>
  )
}

export default function Resumen({ datos, onRegistrar }) {
  const pago = datos.pagos[0]
  if (!pago) return <Vacio onRegistrar={onRegistrar}>Registra el primer mes para ver cuánto le toca pagar a cada persona.</Vacio>
  const d = pago.detalles
  return (
    <>
      <h2 className="mb-5 text-3xl font-bold">{tituloDe(pago)}</h2>
      {!d ? <div className="panel"><SinDesglose /></div> : (
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
          <div className="space-y-6">
            <section className="talon">
              <h3 className="titulo">Cuentas claras</h3>
              <p className="text-tinta-2">Lo que debe pagar cada persona este mes</p>
              <div className="mt-3"><Aportes deudas={d.deudas} grande /></div>
            </section>
            <section className="panel">
              <h3 className="titulo mb-2">Desglose de servicios compartidos</h3>
              <Compartidos detalles={d} />
            </section>
          </div>
          <aside className="space-y-6">
            <div className="rounded-lg bg-sol p-5">
              <p className="font-semibold">Gasto total compartido</p>
              <p className="mt-1 text-4xl font-bold">{soles(d.totalCompartido)}</p>
            </div>
            <dl className="space-y-4 px-5">
              {d.totalIndividual > 0 && <Kpi nombre="Gastos individuales extras" valor={d.totalIndividual} />}
              <Kpi nombre="Costo real del hogar" valor={d.totalGeneral} />
            </dl>
            {pago.comentarios && (
              <section className="border-l-4 border-sol px-5">
                <h3 className="font-bold">Nota del mes</h3>
                <p className="mt-1 whitespace-pre-wrap break-words">{pago.comentarios}</p>
              </section>
            )}
          </aside>
        </div>
      )}
    </>
  )
}

const Kpi = ({ nombre, valor }) => (
  <div>
    <dt className="text-tinta-2">{nombre}</dt>
    <dd className="text-2xl font-bold">{soles(valor)}</dd>
  </div>
)
