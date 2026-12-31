import { redondear } from './calculo.js'
import { MESES, idDeMes, ordenar } from './fechas.js'

export const DATOS_INICIALES = {
  config: {
    usuarios: [
      { id: 'u1', nombre: 'Katty', activo: true, pagaCompartidos: true },
      { id: 'u2', nombre: 'Eduardo', activo: true, pagaCompartidos: true },
      { id: 'u3', nombre: 'Jenny', activo: true, pagaCompartidos: true },
      { id: 'u4', nombre: 'Mamá', activo: true, pagaCompartidos: false },
    ],
    servicios: [
      { id: 's1', nombre: 'Agua', activo: true, tipo: 'compartido', suministro: '', valorDefecto: 0, pagadoPorId: '', asignadoAId: '' },
      { id: 's2', nombre: 'Luz', activo: true, tipo: 'compartido', suministro: '', valorDefecto: 0, pagadoPorId: '', asignadoAId: '' },
      { id: 's3', nombre: 'Internet', activo: true, tipo: 'compartido', suministro: '', valorDefecto: 79.9, pagadoPorId: 'u3', asignadoAId: '' },
      { id: 's4', nombre: 'Gas 1 (Eduardo)', activo: true, tipo: 'individual', suministro: '', valorDefecto: 0, pagadoPorId: '', asignadoAId: 'u2' },
      { id: 's5', nombre: 'Gas 2 (Mamá)', activo: true, tipo: 'individual', suministro: '', valorDefecto: 0, pagadoPorId: '', asignadoAId: 'u4' },
    ],
  },
  pagos: [],
}

export const nuevoId = (prefijo) =>
  `${prefijo}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`

const num = (v) => {
  const n = Number(v)
  return Number.isFinite(n) ? Math.max(0, redondear(n)) : 0
}
const txt = (v) => (v == null ? '' : String(v))
const esObjeto = (v) => v !== null && typeof v === 'object' && !Array.isArray(v)

function normalizarConfig(config) {
  return {
    usuarios: config.usuarios.filter(esObjeto).map((u) => ({
      id: txt(u.id) || nuevoId('u'),
      nombre: txt(u.nombre),
      activo: u.activo !== false,
      pagaCompartidos: u.pagaCompartidos !== false,
    })),
    servicios: config.servicios.filter(esObjeto).map((s) => ({
      id: txt(s.id) || nuevoId('s'),
      nombre: txt(s.nombre),
      activo: s.activo !== false,
      tipo: s.tipo === 'individual' ? 'individual' : 'compartido',
      suministro: txt(s.suministro),
      valorDefecto: num(s.valorDefecto),
      pagadoPorId: txt(s.pagadoPorId),
      asignadoAId: txt(s.asignadoAId),
    })),
  }
}

function normalizarDetalles(d, config) {
  // Respaldos antiguos: el mes se conserva, pero sin desglose.
  if (!esObjeto(d)) return null
  const servicios = (Array.isArray(d.servicios) ? d.servicios : []).filter(esObjeto).map((s) => {
    const actual = config.servicios.find((c) => c.id === s.id)
    return {
      ...s,
      id: txt(s.id) || txt(s.nombre),
      nombre: txt(s.nombre) || actual?.nombre || 'Servicio',
      monto: num(s.monto),
      tipo: s.tipo ?? actual?.tipo ?? 'compartido',
    }
  })
  const deudas = (
    Array.isArray(d.deudas)
      ? d.deudas.filter(esObjeto)
      : Object.entries(d.deudas ?? {}).map(([nombre, monto]) => ({ nombre, monto }))
  ).map((x) => ({ ...x, nombre: txt(x.nombre), monto: num(x.monto) }))
  const suma = (tipo) => redondear(servicios.filter((s) => s.tipo === tipo).reduce((t, s) => t + s.monto, 0))
  const totalCompartido = d.totalCompartido != null ? num(d.totalCompartido) : suma('compartido')
  const totalIndividual = d.totalIndividual != null ? num(d.totalIndividual) : suma('individual')
  return {
    ...d,
    servicios,
    deudas,
    participantes: Array.isArray(d.participantes) ? d.participantes.filter(esObjeto) : undefined,
    totalCompartido,
    totalIndividual,
    totalGeneral: d.totalGeneral != null ? num(d.totalGeneral) : redondear(totalCompartido + totalIndividual),
    cuotaBaseCompartida: num(d.cuotaBaseCompartida),
  }
}

function normalizarPago(p, config) {
  if (!esObjeto(p)) return null
  const delId = /^(\d{4})-(\d{2})$/.exec(txt(p.id))
  const anio = Number(p.anio ?? delId?.[1])
  let mesIndex = p.mesIndex != null ? Number(p.mesIndex) : -1
  if (mesIndex < 0) {
    const nombre = txt(p.mes).trim().toLowerCase().replace('septiembre', 'setiembre')
    mesIndex = MESES.findIndex((m) => m.toLowerCase() === nombre)
  }
  if (mesIndex < 0 && delId) mesIndex = Number(delId[2]) - 1
  if (!Number.isInteger(anio) || anio < 1900 || !Number.isInteger(mesIndex) || mesIndex < 0 || mesIndex > 11) return null
  return {
    ...p,
    id: idDeMes(anio, mesIndex),
    anio,
    mes: MESES[mesIndex],
    mesIndex,
    comentarios: txt(p.comentarios),
    fechaRegistro: txt(p.fechaRegistro),
    detalles: normalizarDetalles(p.detalles, config),
  }
}

/** Valida y completa datos guardados o importados. Lanza Error con un mensaje para el usuario. */
export function normalizarDatos(bruto) {
  if (!esObjeto(bruto) || !Array.isArray(bruto.config?.usuarios) || !Array.isArray(bruto.config?.servicios))
    throw new Error('El archivo no contiene la configuración de personas y servicios.')
  if (!Array.isArray(bruto.pagos)) throw new Error('El archivo no contiene la lista de pagos.')
  const config = normalizarConfig(bruto.config)
  const porId = new Map()
  let omitidos = 0
  for (const p of bruto.pagos) {
    const pago = normalizarPago(p, config)
    if (!pago || porId.has(pago.id)) omitidos++
    if (pago) porId.set(pago.id, pago)
  }
  return { datos: { config, pagos: ordenar([...porId.values()]) }, omitidos }
}

/** Personas y servicios con los que se registró un mes, para editarlo sin alterar el pasado. */
export function contextoDePago(pago, config) {
  const activos = {
    servicios: config.servicios.filter((s) => s.activo),
    participantes: config.usuarios.filter((u) => u.activo),
  }
  const d = pago?.detalles
  if (!d || !d.servicios.length) return activos
  return {
    servicios: d.servicios.map((s) => ({
      ...s,
      // Los registros antiguos no guardaban quién adelantó el pago.
      pagadoPorId: s.pagadoPorId ?? config.servicios.find((c) => c.id === s.id)?.pagadoPorId ?? '',
      asignadoAId: s.asignadoAId ?? '',
    })),
    participantes:
      d.participantes ??
      d.deudas.map((x) => {
        const u = config.usuarios.find((c) => c.id === x.id || c.nombre === x.nombre)
        return { id: u?.id ?? x.nombre, nombre: x.nombre, pagaCompartidos: u?.pagaCompartidos ?? true }
      }),
  }
}
