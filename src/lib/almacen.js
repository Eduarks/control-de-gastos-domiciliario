import { DATOS_INICIALES, normalizarDatos } from './datos.js'

// Única puerta a la persistencia. Para usar Firestore u otra base de datos,
// basta con reemplazar cargar(), guardar() y observar().
const CLAVE = 'control-gastos-domiciliario'

export function cargar() {
  let texto = null
  try {
    texto = localStorage.getItem(CLAVE)
    if (!texto) return { datos: DATOS_INICIALES, error: null }
    return { datos: normalizarDatos(JSON.parse(texto)).datos, error: null }
  } catch {
    // No perder lo que había: se aparta una copia antes de empezar de cero.
    try {
      if (texto) localStorage.setItem(`${CLAVE}-dañado-${Date.now()}`, texto)
    } catch { /* sin almacenamiento disponible */ }
    return {
      datos: DATOS_INICIALES,
      error: 'No se pudieron leer los datos guardados en este navegador. Importa tu último respaldo desde Configuración.',
    }
  }
}

export function guardar(datos) {
  localStorage.setItem(CLAVE, JSON.stringify(datos))
}

/** Avisa cuando otra pestaña guarda cambios. */
export function observar(alCambiar) {
  const f = (e) => {
    if (e.key === CLAVE && e.newValue) alCambiar(cargar().datos)
  }
  window.addEventListener('storage', f)
  return () => window.removeEventListener('storage', f)
}
