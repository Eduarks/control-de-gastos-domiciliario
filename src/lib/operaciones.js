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
