import { useState } from 'react'
import { entrar } from '../lib/nube.js'

const MENSAJES = {
  'auth/invalid-credential': 'El correo o la contraseña no son correctos.',
  'auth/wrong-password': 'El correo o la contraseña no son correctos.',
  'auth/user-not-found': 'El correo o la contraseña no son correctos.',
  'auth/too-many-requests': 'Demasiados intentos. Espera unos minutos e inténtalo de nuevo.',
}

export default function Acceso() {
  const [error, setError] = useState('')
  const [enviando, setEnviando] = useState(false)

  const enviar = async (e) => {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    setEnviando(true)
    setError('')
    try {
      await entrar(f.get('correo').trim(), f.get('clave'))
    } catch (err) {
      setError(MENSAJES[err.code] ?? 'No se pudo iniciar sesión. Revisa tu conexión e inténtalo de nuevo.')
      setEnviando(false)
    }
  }

  return (
    <main className="mx-auto max-w-md px-4 py-12 sm:py-20">
      <form onSubmit={enviar} className="talon">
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
