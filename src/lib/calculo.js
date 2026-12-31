export const redondear = (n) => Math.round((Number(n) + Number.EPSILON) * 100) / 100

/**
 * Calcula la "foto" (snapshot) de un mes.
 * @param servicios [{id, nombre, monto, tipo, pagadoPorId, asignadoAId}] servicios incluidos en el mes
 * @param participantes [{id, nombre, pagaCompartidos}] personas activas en ese mes
 */
export function calcularDetalles(servicios, participantes) {
  const sumar = (tipo) =>
    redondear(servicios.filter((s) => s.tipo === tipo).reduce((t, s) => t + s.monto, 0))
  const totalCompartido = sumar('compartido')
  const totalIndividual = sumar('individual')
  const dividen = participantes.filter((p) => p.pagaCompartidos).length
  const cuota = dividen ? totalCompartido / dividen : 0

  const deudas = participantes.map((p) => {
    let deuda = 0
    for (const s of servicios) {
      if (s.tipo === 'compartido' && s.pagadoPorId === p.id) deuda -= s.monto
      if (s.tipo === 'individual' && s.asignadoAId === p.id) deuda += s.monto
    }
    if (p.pagaCompartidos) deuda += cuota
    return { id: p.id, nombre: p.nombre, monto: redondear(Math.max(0, deuda)) }
  })

  return {
    servicios: servicios.map((s) => ({
      id: s.id,
      nombre: s.nombre,
      monto: redondear(s.monto),
      tipo: s.tipo,
      pagadoPorId: s.tipo === 'compartido' ? s.pagadoPorId || '' : '',
      asignadoAId: s.tipo === 'individual' ? s.asignadoAId || '' : '',
    })),
    // Se guarda quién participó para poder editar el mes sin usar la configuración actual.
    participantes: participantes.map(({ id, nombre, pagaCompartidos }) => ({ id, nombre, pagaCompartidos })),
    deudas,
    totalCompartido,
    totalIndividual,
    totalGeneral: redondear(totalCompartido + totalIndividual),
    cuotaBaseCompartida: redondear(cuota),
  }
}

/** Situaciones que el usuario debería conocer antes de guardar. */
export function revisarCalculo(servicios, participantes) {
  const avisos = []
  const conMonto = servicios.filter((s) => s.monto > 0)
  const ids = new Set(participantes.map((p) => p.id))
  for (const s of conMonto) {
    if (s.tipo === 'individual' && !ids.has(s.asignadoAId))
      avisos.push(`${s.nombre} no está asignado a una persona activa: nadie lo pagará.`)
    if (s.tipo === 'compartido' && s.pagadoPorId && !ids.has(s.pagadoPorId))
      avisos.push(`Quien paga ${s.nombre} ya no está activo: no se le descontará a nadie.`)
  }
  // Con montos por llenar, la parte de cada uno todavía no es la definitiva.
  if (servicios.some((s) => s.tipo === 'compartido' && !(s.monto > 0))) return avisos
  const { cuotaBaseCompartida } = calcularDetalles(servicios, participantes)
  for (const p of participantes) {
    const suma = (lista) => lista.reduce((t, s) => t + s.monto, 0)
    const suyos = conMonto.filter((s) => s.tipo === 'compartido' && s.pagadoPorId === p.id)
    const propio = suma(conMonto.filter((s) => s.tipo === 'individual' && s.asignadoAId === p.id))
    const leToca = redondear(propio + (p.pagaCompartidos ? cuotaBaseCompartida : 0))
    if (redondear(suma(suyos)) > leToca)
      avisos.push(`A ${p.nombre} le tocan S/ ${leToca.toFixed(2)} y ya paga ${suyos.map((s) => s.nombre).join(' y ')} (S/ ${suma(suyos).toFixed(2)}). Este mes no debe nada más.`)
  }
  return avisos
}

/** Explica el aporte de quien ya paga un servicio: "125.07 − 79.90 de Internet". */
export function explicarAporte(detalles, deuda) {
  const suyos = detalles.servicios.filter((s) => s.tipo === 'compartido' && s.monto > 0 && deuda.id && s.pagadoPorId === deuda.id)
  if (!suyos.length) return null
  const propio = detalles.servicios
    .filter((s) => s.tipo === 'individual' && s.asignadoAId === deuda.id)
    .reduce((t, s) => t + s.monto, 0)
  const divide = detalles.participantes?.find((p) => p.id === deuda.id)?.pagaCompartidos
  const leToca = redondear((divide ? detalles.cuotaBaseCompartida : 0) + propio)
  return `${leToca.toFixed(2)} ${suyos.map((s) => `− ${s.monto.toFixed(2)} de ${s.nombre}`).join(' ')}`
}
