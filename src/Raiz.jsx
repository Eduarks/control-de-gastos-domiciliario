import { useCallback, useEffect, useState } from 'react'
import { cargar, guardar, observar } from './lib/almacen.js'
import { cargarNube, guardarNube, supabase } from './lib/nube.js'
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
  return supabase ? <ConSesion /> : <Local />
}

function Local() {
  const [inicio] = useState(cargar)
  return <App inicial={inicio.datos} errorInicial={inicio.error} almacen={almacenLocal} />
}

function ConSesion() {
  const [usuario, setUsuario] = useState(undefined) // undefined = comprobando
  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_evento, sesion) => setUsuario(sesion?.user.id ?? null))
    return () => data.subscription.unsubscribe()
  }, [])
  if (usuario === undefined) return <Mensaje>Cargando…</Mensaje>
  if (!usuario) return <Acceso />
  return <Datos key={usuario} />
}

function Datos() {
  const [datos, setDatos] = useState(null)
  const [error, setError] = useState(false)
  const intentar = useCallback(() => {
    setError(false)
    cargarNube().then(setDatos, () => setError(true))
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
  return <App inicial={datos} almacen={almacenNube} onSalir={() => supabase.auth.signOut({ scope: 'local' })} />
}

const Mensaje = ({ children }) => (
  <main className="mx-auto flex max-w-md flex-col items-center px-6 py-24 text-center text-lg">{children}</main>
)
