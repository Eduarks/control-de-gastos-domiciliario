import { initializeApp } from 'firebase/app'
// Versión «lite»: sin conexión falla de inmediato, en vez de dejar el guardado pendiente sin avisar.
import {
  collection, connectFirestoreEmulator, deleteDoc, doc, getDoc, getDocs, initializeFirestore, setDoc, writeBatch,
} from 'firebase/firestore/lite'
import { leerClave } from './clave.js'
import { DATOS_INICIALES, normalizarDatos } from './datos.js'

const env = import.meta.env

/** Sin proyecto de Firebase configurado, la aplicación guarda en el navegador. */
export const hayNube = Boolean(env.VITE_FIREBASE_API_KEY && env.VITE_FIREBASE_PROJECT_ID)

let db
if (hayNube) {
  const app = initializeApp({
    apiKey: env.VITE_FIREBASE_API_KEY,
    projectId: env.VITE_FIREBASE_PROJECT_ID,
    appId: env.VITE_FIREBASE_APP_ID,
  })
  db = initializeFirestore(app, { ignoreUndefinedProperties: true })
  if (env.VITE_FIREBASE_EMULADOR) connectFirestoreEmulator(db, '127.0.0.1', 8080)
}

// hogares/{clave}/ajustes/config  y  hogares/{clave}/pagos/{AAAA-MM}
const refConfig = () => doc(db, 'hogares', leerClave(), 'ajustes', 'config')
const refPagos = () => collection(db, 'hogares', leerClave(), 'pagos')
const refPago = (id) => doc(refPagos(), id)

export async function cargarNube() {
  const [config, pagos] = await Promise.all([getDoc(refConfig()), getDocs(refPagos())])
  return normalizarDatos({
    config: config.exists() ? config.data() : DATOS_INICIALES.config,
    pagos: pagos.docs.map((d) => d.data()),
  }).datos
}

export async function guardarNube(op) {
  switch (op.tipo) {
    case 'config': return setDoc(refConfig(), op.config)
    case 'pago': return setDoc(refPago(op.pago.id), op.pago)
    case 'eliminar': return deleteDoc(refPago(op.id))
    case 'todo': {
      // Restaurar un respaldo es todo o nada: un único lote.
      const lote = writeBatch(db)
      const nuevos = new Set(op.datos.pagos.map((p) => p.id))
      const actuales = await getDocs(refPagos())
      actuales.docs.filter((d) => !nuevos.has(d.id)).forEach((d) => lote.delete(d.ref))
      op.datos.pagos.forEach((p) => lote.set(refPago(p.id), p))
      lote.set(refConfig(), op.datos.config)
      return lote.commit()
    }
    default: throw new Error(`Operación desconocida: ${op.tipo}`)
  }
}
