import { explicarAporte } from '../lib/calculo.js'
import { soles } from '../lib/formato.js'

export function Fila({ nombre, valor, fuerte }) {
  return (
    <li className={`flex items-baseline justify-between gap-4 py-2.5 ${fuerte ? 'font-bold' : ''}`}>
      <span className="min-w-0 break-words">{nombre}</span>
      <span className="cifra shrink-0">{soles(valor)}</span>
    </li>
  )
}

export function Compartidos({ detalles }) {
  return (
    <ul className="divide-y divide-linea">
      {detalles.servicios.filter((s) => s.tipo === 'compartido').map((s) => (
        <Fila key={s.id} nombre={s.nombre} valor={s.monto} />
      ))}
      <Fila nombre="Total compartido" valor={detalles.totalCompartido} fuerte />
    </ul>
  )
}

export function Aportes({ detalles, grande }) {
  return (
    <ul className="divide-y divide-dashed divide-[#a9b5c9]">
      {detalles.deudas.map((d, i) => {
        const nota = explicarAporte(detalles, d)
        return (
        <li key={d.id ?? i} className="flex items-baseline justify-between gap-4 py-3">
          <span className={`min-w-0 break-words ${grande ? 'text-xl' : ''}`}>{d.nombre}{nota && <span className="cifra block text-sm text-tinta-2">{nota}</span>}</span>
          <span className={`cifra shrink-0 font-bold ${grande ? 'text-3xl' : 'text-lg'}`}>{soles(d.monto)}</span>
        </li>
        )
      })}
    </ul>
  )
}

export const SinDesglose = () => (
  <p className="text-tinta-2">Este mes viene de un respaldo antiguo que no guardaba el desglose. Usa «Editar» para completar los montos.</p>
)
