import { useState } from 'react'
import { supabase } from '../lib/nube.js'

export default function Acceso() {
  const [error, setError] = useState('')
  const [enviando, setEnviando] = useState(false)

  const entrar = async (e) => {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    setEnviando(true)
    setError('')
    const { error } = await supabase.auth.signInWithPassword({ email: f.get('correo').trim(), password: f.get('clave') })
    setEnviando(false)
    if (error)
      setError(error.code === 'invalid_credentials'
        ? 'El correo o la contraseña no son correctos.'
        : 'No se pudo iniciar sesión. Revisa tu conexión e inténtalo de nuevo.')
  }

  return (
    <main className="mx-auto max-w-md px-4 py-12 sm:py-20">
      <form onSubmit={entrar} className="talon">
        <h1 className="text-2xl font-bold">Control de Gastos Domiciliario</h1>
        <label className="mt-6 block font-semibold">
          Correo
          <input className="campo mt-1 font-normal" type="email" name="correo" autoComplete="username" required />
        </label>
        <label className="mt-4 block font-semibold">
          Contraseña
          <input className="campo mt-1 font-normal" type="password" name="clave" autoComplete="current-password" required />
        </label>
        <p role="alert" className="mt-3 text-rojo">{error}</p>
        <button type="submit" disabled={enviando} className="boton boton-pri mt-3 w-full text-lg disabled:opacity-60">
          {enviando ? 'Entrando…' : 'Iniciar sesión'}
        </button>
      </form>
    </main>
  )
}
