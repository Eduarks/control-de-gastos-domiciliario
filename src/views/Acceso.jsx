import { useState } from 'react'
import { claveDeEnlace } from '../lib/clave.js'

export default function Acceso({ rechazada, onClave }) {
  const [error, setError] = useState('')
  const enviar = (e) => {
    e.preventDefault()
    const clave = claveDeEnlace(new FormData(e.currentTarget).get('enlace'))
    if (clave) onClave(clave)
    else setError('Ese no es un enlace privado. Cópialo completo, incluida la parte «#clave=».')
  }
  return (
    <main className="mx-auto max-w-md px-4 py-12 sm:py-20">
      <form onSubmit={enviar} className="talon">
        <h1 className="text-2xl font-bold">Control de Gastos Domiciliario</h1>
        <p className="mt-3 text-tinta-2">
          {rechazada
            ? 'El enlace privado que usa este dispositivo no es válido. Abre el correcto o pégalo aquí.'
            : 'Abre tu enlace privado una vez en este dispositivo, o pégalo aquí.'}
        </p>
        <label className="mt-5 block font-semibold">
          Enlace privado
          <input className="campo mt-1 font-normal" type="text" name="enlace" autoComplete="off" autoCapitalize="none" spellCheck={false} required />
        </label>
        <p role="alert" className="mt-3 text-rojo">{error}</p>
        <button type="submit" className="boton boton-pri mt-3 w-full text-lg">Entrar</button>
      </form>
    </main>
  )
}
