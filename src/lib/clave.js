const ALMACEN = 'control-gastos-clave'

/** Extrae la clave de un enlace privado (…/#clave=XXXX). */
export function claveDeEnlace(texto) {
  return /#clave=([\w-]{20,})\s*$/.exec(texto)?.[1] ?? null
}

export const leerClave = () => localStorage.getItem(ALMACEN)
export const guardarClave = (c) => localStorage.setItem(ALMACEN, c)

/** Recuerda la clave en este dispositivo y la quita de la barra de direcciones. */
export function tomarClaveDelEnlace() {
  const clave = claveDeEnlace(window.location.href)
  if (clave) {
    guardarClave(clave)
    window.history.replaceState(null, '', window.location.pathname)
  }
  return clave
}
