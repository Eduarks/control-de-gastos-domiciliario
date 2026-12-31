import { useState } from 'react'
import { ChevronDown, Download, Pencil, Trash2 } from 'lucide-react'
import { tituloDe } from '../lib/fechas.js'
import { soles } from '../lib/formato.js'
import { descargarRecibo } from '../lib/recibo.js'
import Graficos from '../components/Graficos.jsx'
import Modal from '../components/Modal.jsx'
import { Compartidos, SinDesglose } from '../components/Listas.jsx'
import { Vacio } from './Resumen.jsx'

export default function Historial({ datos, avisar, onRegistrar, onEditar, onEliminar }) {
  const { pagos, config } = datos
  const [abierto, setAbierto] = useState(pagos[0]?.id)
  const [porEliminar, setPorEliminar] = useState(null)
  if (!pagos.length) return <Vacio onRegistrar={onRegistrar}>Los gráficos y el detalle de cada mes aparecerán aquí. Si tienes un respaldo, impórtalo desde Configuración.</Vacio>

  const descargar = (p) => {
    try {
      descargarRecibo(p)
      avisar(`Recibo de ${tituloDe(p)} descargado.`)
    } catch {
      avisar('No se pudo generar el recibo de este mes.', true)
    }
  }

  return (
    <div className="space-y-8">
      <Graficos pagos={pagos} config={config} />
      <section>
        <h2 className="titulo mb-3">Registro histórico detallado</h2>
        <div className="divide-y divide-linea overflow-hidden rounded-lg bg-white">
          {pagos.map((p) => {
            const d = p.detalles
            const activo = abierto === p.id
            const titulo = tituloDe(p)
            const alternar = () => setAbierto(activo ? null : p.id)
            return (
              <article key={p.id}>
                {/* div y no button: dentro hay botones y no se pueden anidar. */}
                <div onClick={alternar} className="flex cursor-pointer flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 hover:bg-[#f4f7fb] sm:px-6">
                  <div
                    role="button"
                    tabIndex={0}
                    aria-expanded={activo}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); alternar() }
                    }}
                    className="flex items-center gap-3 text-lg font-bold"
                  >
                    <ChevronDown size={20} className={activo ? 'rotate-180' : ''} />
                    {titulo}
                  </div>
                  {d && <span className="cifra rounded-full bg-sol px-3 py-0.5 font-semibold">{soles(d.totalCompartido)}</span>}
                  <div className="ml-auto flex gap-1" onClick={(e) => e.stopPropagation()}>
                    <Accion icono={Download} texto="Descargar" titulo={titulo} disabled={!d} onClick={() => descargar(p)} />
                    <Accion icono={Pencil} texto="Editar" titulo={titulo} onClick={() => onEditar(p)} />
                    <Accion icono={Trash2} texto="Eliminar" titulo={titulo} rojo onClick={() => setPorEliminar(p)} />
                  </div>
                </div>
                {activo && (
                  <div className="px-4 pb-6 pt-2 sm:px-6">
                    {!d ? <SinDesglose /> : (
                      <div className="grid gap-x-10 gap-y-6 md:grid-cols-2">
                        <div>
                          <h3 className="mb-1 font-bold">Desglose de servicios compartidos</h3>
                          <Compartidos detalles={d} />
                        </div>
                        <div>
                          <h3 className="mb-3 font-bold">Aporte solicitado</h3>
                          <ul className="grid grid-cols-2 gap-3">
                            {d.deudas.map((x, i) => (
                              <li key={x.id ?? i} className="rounded-md bg-fondo px-4 py-3">
                                <span className="block break-words text-tinta-2">{x.nombre}</span>
                                <b className="text-xl">{soles(x.monto)}</b>
                              </li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    )}
                    {p.comentarios && <p className="mt-5 whitespace-pre-wrap break-words border-l-4 border-sol pl-4">{p.comentarios}</p>}
                  </div>
                )}
              </article>
            )
          })}
        </div>
      </section>

      {porEliminar && (
        <Modal
          titulo={`¿Eliminar ${tituloDe(porEliminar)}?`}
          confirmar="Eliminar"
          peligro
          onCerrar={() => setPorEliminar(null)}
          onConfirmar={() => { onEliminar(porEliminar); setPorEliminar(null) }}
        >
          Se borrarán los montos y comentarios de ese mes. No se puede deshacer.
        </Modal>
      )}
    </div>
  )
}

const Accion = ({ icono: Icono, texto, titulo, rojo, ...props }) => (
  <button
    type="button"
    aria-label={`${texto} ${titulo}`}
    title={texto}
    className={`inline-flex items-center gap-2 rounded-md px-2.5 py-2 text-sm font-semibold hover:bg-fondo disabled:opacity-40 ${rojo ? 'text-rojo' : 'text-azul'}`}
    {...props}
  >
    <Icono size={18} />
    <span className="hidden md:inline">{texto}</span>
  </button>
)
