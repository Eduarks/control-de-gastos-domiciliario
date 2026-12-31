const f = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
export const monto = (n) => f.format(Number(n) || 0)
export const soles = (n) => `S/ ${monto(n)}`

/** Interpreta un monto pegado: "S/ 1,234.50", "50,5", "80". Devuelve centavos o null. */
export function centavosDesdeTexto(texto) {
  let t = String(texto).replace(/s\/\.?/i, '').replace(/\s/g, '')
  if (!/^[\d.,]+$/.test(t) || !/\d/.test(t)) return null
  const decimal = /[.,](\d{1,2})$/.exec(t)
  const entero = (decimal ? t.slice(0, decimal.index) : t).replace(/[.,]/g, '')
  return Number(entero || 0) * 100 + Number((decimal?.[1] ?? '').padEnd(2, '0'))
}

export function descargar(contenido, nombre, tipo) {
  const url = URL.createObjectURL(new Blob([contenido], { type: tipo }))
  const a = document.createElement('a')
  a.href = url
  a.download = nombre
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 10000)
}
