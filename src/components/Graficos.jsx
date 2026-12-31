import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { etiquetaCorta, idDeMes, sumarMes, tituloDe } from '../lib/fechas.js'
import { redondear } from '../lib/calculo.js'
import { soles } from '../lib/formato.js'

// Paleta categórica validada para daltonismo; el orden es fijo y no se recicla.
const COLORES = ['#257de0', '#f47230', '#00b894', '#f2a600', '#ee7fac', '#008a17', '#6a4ce2']
const OTROS = { id: 'otros', nombre: 'Otros', color: '#666666' }

function preparar(pagos, config) {
  const conDatos = pagos.filter((p) => p.detalles).reverse()
  if (!conDatos.length) return { filas: [], series: [] }

  // El color sigue al servicio según su posición en la configuración.
  const series = new Map()
  const compartidosDe = (p) => p.detalles.servicios.filter((s) => s.tipo === 'compartido')
  const presentes = new Map(conDatos.flatMap(compartidosDe).map((s) => [s.id, s.nombre]))
  const orden = [...new Set([...config.servicios.map((s) => s.id), ...presentes.keys()])].filter((id) => presentes.has(id))
  orden.forEach((id, i) =>
    series.set(id, i < COLORES.length ? { id: `s_${id}`, nombre: presentes.get(id), color: COLORES[i] } : OTROS))

  // Los meses sin registro dejan un hueco en la línea.
  const porId = new Map(conDatos.map((p) => [p.id, p]))
  const filas = []
  const fin = conDatos.at(-1)
  for (let m = conDatos[0]; ; m = sumarMes(m)) {
    const p = porId.get(idDeMes(m.anio, m.mesIndex))
    const fila = { titulo: tituloDe(m), etiqueta: etiquetaCorta(m) }
    if (p) {
      fila.total = p.detalles.totalCompartido
      for (const s of compartidosDe(p)) {
        const k = series.get(s.id).id
        fila[k] = redondear((fila[k] ?? 0) + s.monto)
      }
    }
    filas.push(fila)
    if (m.anio === fin.anio && m.mesIndex === fin.mesIndex) break
  }
  return { filas, series: [...new Set(series.values())] }
}

function Globo({ active, payload }) {
  if (!active || !payload?.length) return null
  return (
    <div className="rounded-md border border-linea bg-white px-3 py-2 text-sm text-tinta">
      <p className="font-bold">{payload[0].payload.titulo}</p>
      {payload.filter((x) => x.value != null).map((x) => (
        <p key={x.dataKey} className="mt-1 flex items-center gap-2">
          <span className="h-0.5 w-3" style={{ background: x.color }} />
          <span className="text-tinta-2">{x.name}</span>
          <span className="cifra ml-auto pl-3 font-semibold">{soles(x.value)}</span>
        </p>
      ))}
    </div>
  )
}

function Lineas({ filas, series, titulo }) {
  return (
    <div className="mt-4 h-64" role="img" aria-label={`${titulo}. Los montos de cada mes están en el registro histórico.`}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={filas} margin={{ top: 8, right: 16, bottom: 0, left: 0 }}>
          <CartesianGrid vertical={false} stroke="#e7e7e7" />
          <XAxis dataKey="etiqueta" tickLine={false} stroke="#c2c2c2" tick={{ fill: '#55617a', fontSize: 13 }} minTickGap={16} padding={{ left: 12, right: 12 }} />
          <YAxis width={48} axisLine={false} tickLine={false} tick={{ fill: '#55617a', fontSize: 13 }} tickFormatter={(v) => v.toLocaleString('en-US')} />
          <Tooltip content={<Globo />} cursor={{ stroke: '#8a97ae' }} />
          {series.map((s) => (
            <Line key={s.id} dataKey={s.id} name={s.nombre} stroke={s.color} strokeWidth={2} strokeLinecap="round" type="linear" isAnimationActive={false}
              dot={{ r: 4, fill: s.color, stroke: '#fff', strokeWidth: 2 }} activeDot={{ r: 6, fill: s.color, stroke: '#fff', strokeWidth: 2 }} />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}

export default function Graficos({ pagos, config }) {
  const { filas, series } = preparar(pagos, config)
  if (!filas.length) return null
  const ultimo = filas.at(-1)
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <section className="panel min-w-0">
        <h2 className="titulo">Evolución gasto compartido</h2>
        <p className="mt-1 text-sm text-tinta-2">{ultimo.titulo}: <b className="text-tinta">{soles(ultimo.total)}</b></p>
        <Lineas titulo="Evolución gasto compartido" filas={filas} series={[{ id: 'total', nombre: 'Total compartido', color: COLORES[0] }]} />
      </section>
      <section className="panel min-w-0">
        <h2 className="titulo">Comparativa de servicios</h2>
        <ul className="mt-1 flex flex-wrap gap-x-5 gap-y-1 text-sm">
          {series.map((s) => (
            <li key={s.id} className="flex items-center gap-2">
              <span className="size-2.5 rounded-full" style={{ background: s.color }} />
              <span className="text-tinta-2">{s.nombre}</span>
              {ultimo[s.id] != null && <b>{soles(ultimo[s.id])}</b>}
            </li>
          ))}
        </ul>
        <Lineas titulo="Comparativa de servicios" filas={filas} series={series} />
      </section>
    </div>
  )
}
