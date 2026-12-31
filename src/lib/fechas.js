export const MESES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Setiembre', 'Octubre', 'Noviembre', 'Diciembre']

export const idDeMes = (anio, mesIndex) => `${anio}-${String(mesIndex + 1).padStart(2, '0')}`
export const tituloDe = (p) => `${MESES[p.mesIndex]} ${p.anio}`
export const etiquetaCorta = (p) => `${MESES[p.mesIndex].slice(0, 3)} ${String(p.anio).slice(2)}`
export const sumarMes = ({ anio, mesIndex }) =>
  mesIndex === 11 ? { anio: anio + 1, mesIndex: 0 } : { anio, mesIndex: mesIndex + 1 }

/** Del más reciente al más antiguo. */
export const ordenar = (pagos) =>
  [...pagos].sort((a, b) => b.anio - a.anio || b.mesIndex - a.mesIndex)

/** Mes a preseleccionar: el siguiente al último registrado, o el actual si no hay historial. */
export function siguienteMes(pagos, hoy = new Date()) {
  const ultimo = ordenar(pagos)[0]
  return ultimo ? sumarMes(ultimo) : { anio: hoy.getFullYear(), mesIndex: hoy.getMonth() }
}
