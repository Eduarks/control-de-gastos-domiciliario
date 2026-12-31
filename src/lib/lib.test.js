import { describe, expect, it } from 'vitest'
import { calcularDetalles, revisarCalculo } from './calculo.js'
import { DATOS_INICIALES, contextoDePago, normalizarDatos } from './datos.js'
import { siguienteMes } from './fechas.js'
import { centavosDesdeTexto } from './formato.js'
import { aFila, aplicar, desdeFila } from './operaciones.js'
import { crearRecibo } from './recibo.js'

const { config } = DATOS_INICIALES
const con = (montos) => config.servicios.map((s, i) => ({ ...s, monto: montos[i] }))
const deuda = (d, n) => d.deudas.find((x) => x.nombre === n).monto

describe('cálculo mensual', () => {
  it('reparte compartidos, descuenta adelantos y suma individuales', () => {
    const d = calcularDetalles(con([60, 150, 90, 30, 45]), config.usuarios)
    expect(d).toMatchObject({ totalCompartido: 300, totalIndividual: 75, totalGeneral: 375, cuotaBaseCompartida: 100 })
    expect([deuda(d, 'Katty'), deuda(d, 'Eduardo'), deuda(d, 'Jenny'), deuda(d, 'Mamá')]).toEqual([100, 130, 10, 45])
  })
  it('reproduce la cuota de la especificación', () => {
    expect(calcularDetalles(con([374.91, 0, 0, 0, 0]), config.usuarios).cuotaBaseCompartida).toBe(124.97)
  })
  it('nunca deja saldos negativos y lo avisa', () => {
    const s = con([0, 0, 90, 0, 0])
    expect(deuda(calcularDetalles(s, config.usuarios), 'Jenny')).toBe(0)
    expect(revisarCalculo(s, config.usuarios)[0]).toContain('60.00')
  })
  it('no divide entre cero', () => {
    const d = calcularDetalles(con([50, 0, 0, 0, 0]), [config.usuarios[3]])
    expect(d.cuotaBaseCompartida).toBe(0)
  })
})

describe('mes siguiente', () => {
  it('pasa de diciembre a enero del año siguiente', () => {
    expect(siguienteMes([{ anio: 2026, mesIndex: 11 }, { anio: 2026, mesIndex: 3 }])).toEqual({ anio: 2027, mesIndex: 0 })
  })
  it('usa el mes actual sin historial', () => {
    expect(siguienteMes([], new Date(2026, 4, 9))).toEqual({ anio: 2026, mesIndex: 4 })
  })
})

describe('respaldos', () => {
  const pago = { id: '2026-01', anio: 2026, mes: 'Enero', mesIndex: 0, detalles: calcularDetalles(con([1, 2, 3, 4, 5]), config.usuarios) }
  it('exportar e importar conserva los datos', () => {
    const datos = normalizarDatos({ config, pagos: [pago] }).datos
    expect(normalizarDatos(JSON.parse(JSON.stringify(datos))).datos).toEqual(datos)
  })
  it('un pago sobrevive el viaje a la base de datos', () => {
    const completo = { ...pago, comentarios: 'nota', fechaRegistro: '2026-01-31T10:00:00.000Z' }
    expect(desdeFila(aFila(completo))).toEqual(completo)
    expect(aFila({ ...pago, fechaRegistro: 'ayer' }).fecha_registro).toBeNull()
  })
  it('guardar reemplaza el mismo mes y ordena', () => {
    const d = { config, pagos: [pago] }
    const feb = { ...pago, id: '2026-02', mesIndex: 1 }
    const r = aplicar(aplicar(d, { tipo: 'pago', pago: feb }), { tipo: 'pago', pago: { ...pago, comentarios: 'x' } })
    expect(r.pagos.map((p) => [p.id, p.comentarios])).toEqual([['2026-02', undefined], ['2026-01', 'x']])
    expect(aplicar(r, { tipo: 'eliminar', id: '2026-02' }).pagos).toHaveLength(1)
  })
  it('acepta pagos antiguos sin detalles y omite los ilegibles', () => {
    const r = normalizarDatos({ config, pagos: [{ id: '2024-09', mes: 'Septiembre', anio: 2024 }, { mes: 'x' }, null] })
    expect(r.omitidos).toBe(2)
    expect(r.datos.pagos[0]).toMatchObject({ id: '2024-09', mesIndex: 8, detalles: null })
  })
  it('rechaza archivos ajenos', () => {
    expect(() => normalizarDatos({ hola: 1 })).toThrow()
    expect(() => normalizarDatos({ config })).toThrow()
  })
  it('editar un mes usa las personas y servicios de entonces', () => {
    const futura = { usuarios: [], servicios: [] }
    const ctx = contextoDePago(pago, futura)
    expect(calcularDetalles(ctx.servicios, ctx.participantes)).toEqual(pago.detalles)
  })
  it('recupera quién adelantó en registros con el formato de la especificación', () => {
    const d = structuredClone(pago.detalles)
    delete d.participantes
    d.servicios.forEach((s) => delete s.pagadoPorId)
    const ctx = contextoDePago({ detalles: d }, config)
    expect(calcularDetalles(ctx.servicios, ctx.participantes).deudas).toEqual(pago.detalles.deudas)
  })
  it('genera el recibo PDF, también con comentarios largos', () => {
    const corto = crearRecibo({ ...pago, comentarios: '' })
    expect(corto.getNumberOfPages()).toBe(1)
    expect(crearRecibo({ ...pago, comentarios: 'Una nota extensa. '.repeat(600) }).getNumberOfPages()).toBeGreaterThan(1)
  })
})

it('entiende montos pegados', () => {
  expect(['S/ 1,234.50', '50,5', '80', '1,234', 'abc'].map(centavosDesdeTexto)).toEqual([123450, 5050, 8000, 123400, null])
})
