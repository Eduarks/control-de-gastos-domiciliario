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
      avisos.push(`Quien adelanta ${s.nombre} ya no está activo: no se le descontará a nadie.`)
  }
  const dividen = participantes.filter((p) => p.pagaCompartidos).length
  const compartido = conMonto.filter((s) => s.tipo === 'compartido').reduce((t, s) => t + s.monto, 0)
  for (const p of participantes) {
    const adelanto = conMonto
      .filter((s) => s.tipo === 'compartido' && s.pagadoPorId === p.id)
      .reduce((t, s) => t + s.monto, 0)
    const propio = conMonto
      .filter((s) => s.tipo === 'individual' && s.asignadoAId === p.id)
      .reduce((t, s) => t + s.monto, 0)
    const saldo = redondear(adelanto - propio - (p.pagaCompartidos && dividen ? compartido / dividen : 0))
    if (saldo > 0)
      avisos.push(`${p.nombre} adelantó S/ ${saldo.toFixed(2)} más de lo que le toca. Su aporte queda en cero y ese saldo no se guarda.`)
  }
  return avisos
}
