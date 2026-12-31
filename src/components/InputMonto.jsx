import { centavosDesdeTexto, monto } from '../lib/formato.js'

/** Escritura tipo cajero: los dígitos entran desde los centavos (5-0-0-0 → 50.00). */
export default function InputMonto({ centavos, onChange, className = '', ...props }) {
  return (
    <div className={`relative ${className}`}>
      <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-tinta-2">S/</span>
      <input
        {...props}
        type="text"
        inputMode="numeric"
        autoComplete="off"
        className="campo cifra pl-10 text-right"
        value={monto(centavos / 100)}
        onFocus={(e) => e.target.select()}
        onChange={(e) => onChange(Number(e.target.value.replace(/\D/g, '').slice(-9)))}
        onPaste={(e) => {
          e.preventDefault()
          const c = centavosDesdeTexto(e.clipboardData.getData('text'))
          if (c != null && c <= 999999999) onChange(c)
        }}
        onSelect={(e) => {
          // El cursor suelto va siempre al final, donde entran los dígitos.
          const { selectionStart: a, selectionEnd: b, value } = e.target
          if (a === b && a !== value.length) e.target.setSelectionRange(value.length, value.length)
        }}
      />
    </div>
  )
}
