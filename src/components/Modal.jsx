import { useEffect, useRef } from 'react'

/** Confirmación propia: nunca window.confirm(), que se bloquea dentro de iframes. */
export default function Modal({ titulo, children, confirmar, peligro, onConfirmar, onCerrar }) {
  const ref = useRef(null)
  useEffect(() => {
    const d = ref.current
    if (!d.open) d.showModal()
    return () => d.close()
  }, [])
  return (
    <dialog
      ref={ref}
      aria-labelledby="modal-titulo"
      onCancel={(e) => { e.preventDefault(); onCerrar() }}
      onClick={(e) => e.target === ref.current && onCerrar()}
      className="m-auto w-[min(28rem,calc(100vw-2rem))] rounded-lg bg-white p-0 text-tinta"
    >
      <div className="p-6">
        <h2 id="modal-titulo" className="titulo">{titulo}</h2>
        <div className="mt-2 text-tinta-2">{children}</div>
        <div className="mt-6 flex flex-wrap justify-end gap-3">
          <button type="button" className="boton boton-sec" onClick={onCerrar}>Cancelar</button>
          <button type="button" className={`boton ${peligro ? 'boton-rojo' : 'boton-pri'}`} onClick={onConfirmar}>{confirmar}</button>
        </div>
      </div>
    </dialog>
  )
}
