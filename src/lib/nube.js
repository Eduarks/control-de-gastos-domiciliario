import { createClient } from '@supabase/supabase-js'
import { DATOS_INICIALES, normalizarDatos } from './datos.js'
import { aFila, desdeFila } from './operaciones.js'

const url = import.meta.env.VITE_SUPABASE_URL
const clave = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY

/** null si no hay Supabase configurado: la aplicación guarda entonces en el navegador. */
export const supabase = url && clave ? createClient(url, clave) : null

const exigir = ({ data, error }) => {
  if (error) throw error
  return data
}

export async function cargarNube() {
  const [config, pagos] = await Promise.all([
    supabase.from('configuracion').select('config').maybeSingle().then(exigir),
    supabase.from('pagos').select('id, anio, mes, mes_index, comentarios, fecha_registro, detalles').then(exigir),
  ])
  return normalizarDatos({ config: config?.config ?? DATOS_INICIALES.config, pagos: pagos.map(desdeFila) }).datos
}

export async function guardarNube(op) {
  const pagos = supabase.from('pagos')
  switch (op.tipo) {
    case 'config':
      return exigir(await supabase.from('configuracion').upsert({ config: op.config, actualizado: new Date().toISOString() }))
    case 'pago':
      return exigir(await pagos.upsert(aFila(op.pago)))
    case 'eliminar':
      return exigir(await pagos.delete().eq('id', op.id))
    case 'todo':
      return exigir(await supabase.rpc('restaurar_respaldo', { p_config: op.datos.config, p_pagos: op.datos.pagos.map(aFila) }))
    default:
      throw new Error(`Operación desconocida: ${op.tipo}`)
  }
}
