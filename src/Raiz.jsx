import { useCallback, useEffect, useState } from 'react'
import { cargar, guardar, observar } from './lib/almacen.js'
import { guardarClave, leerClave, tomarClaveDelEnlace } from './lib/clave.js'
import { cargarNube, guardarNube, hayNube } from './lib/nube.js'
import App from './App.jsx'
import Acceso from './views/Acceso.jsx'

const almacenLocal = { cargar: async () => cargar().datos, guardar: async (_op, datos) => guardar(datos), observar }

// Al volver a la pestaña se recogen los cambios hechos en otro dispositivo.
const almacenNube = {
  cargar: cargarNube,
  guardar: guardarNube,
  observar: (recargar) => {
    const f = () => document.visibilityState === 'visible' && recargar()
    document.addEventListener('visibilitychange', f)
    return () => document.removeEventListener('visibilitychange', f)
  },
}

export default function Raiz() {
  return hayNube ? <ConEnlace /> : <Local />
}

function Local() {
  const [inicio] = useState(cargar)
  return <App inicial={inicio.datos} errorInicial={inicio.error} almacen={almacenLocal} />
}

function ConEnlace() {
  const [clave, setClave] = useState(() => tomarClaveDelEnlace() ?? leerClave())
  const [rechazada, setRechazada] = useState(false)
  const usar = useCallback((c) => {
    guardarClave(c)
    setRechazada(false)
    setClave(c)
  }, [])
  useEffect(() => {
    // El enlace abierto en una pestaña donde la aplicación ya estaba cargada.
    const f = () => {
      const c = tomarClaveDelEnlace()
      if (c) usar(c)
    }
    window.addEventListener('hashchange', f)
    return () => window.removeEventListener('hashchange', f)
  }, [usar])
  if (!clave || rechazada) return <Acceso rechazada={rechazada} onClave={usar} />
  return <Datos key={clave} onRechazada={() => setRechazada(true)} />
}

function Datos({ onRechazada }) {
  const [datos, setDatos] = useState(null)
  const [error, setError] = useState(false)
  const intentar = useCallback(() => {
    setError(false)
    cargarNube().then(setDatos, (e) => (e.code === 'permission-denied' ? onRechazada() : setError(true)))
  }, [])
  useEffect(intentar, [intentar])
  // Sin datos reales no se muestra la aplicación, para no guardar encima de ellos.
  if (error)
    return (
      <Mensaje>
        No se pudieron cargar tus datos. Revisa tu conexión a internet.
        <button type="button" className="boton boton-pri mt-4" onClick={intentar}>Reintentar</button>
      </Mensaje>
    )
  if (!datos) return <Mensaje>Cargando tus datos…</Mensaje>
  return <App inicial={datos} almacen={almacenNube} enNube />
}

const Mensaje = ({ children }) => (
  <main className="mx-auto flex max-w-md flex-col items-center px-6 py-24 text-center text-lg">{children}</main>
)
