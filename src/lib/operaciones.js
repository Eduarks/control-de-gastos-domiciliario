import { ordenar } from './fechas.js'

/** Aplica un cambio a los datos en memoria. El mismo cambio se envía al almacén. */
export function aplicar(datos, op) {
  switch (op.tipo) {
    case 'config': return { ...datos, config: op.config }
    case 'pago': return { ...datos, pagos: ordenar([...datos.pagos.filter((p) => p.id !== op.pago.id), op.pago]) }
    case 'eliminar': return { ...datos, pagos: datos.pagos.filter((p) => p.id !== op.id) }
    case 'todo': return op.datos
    default: throw new Error(`Operación desconocida: ${op.tipo}`)
  }
}

const fechaValida = (f) => (f && !Number.isNaN(Date.parse(f)) ? new Date(f).toISOString() : null)

export const aFila = (p) => ({
  id: p.id, anio: p.anio, mes: p.mes, mes_index: p.mesIndex,
  comentarios: p.comentarios, fecha_registro: fechaValida(p.fechaRegistro), detalles: p.detalles,
})
export const desdeFila = (f) => ({
  id: f.id, anio: f.anio, mes: f.mes, mesIndex: f.mes_index,
  comentarios: f.comentarios, fechaRegistro: f.fecha_registro ?? '', detalles: f.detalles,
})
