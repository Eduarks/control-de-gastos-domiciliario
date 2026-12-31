import { useCallback, useEffect, useRef, useState } from 'react'
import { CircleAlert, CircleCheck, LogOut, Settings } from 'lucide-react'
import { aplicar } from './lib/operaciones.js'
import { tituloDe } from './lib/fechas.js'
import Modal from './components/Modal.jsx'
import Registrar from './views/Registrar.jsx'
import Resumen from './views/Resumen.jsx'
import Historial from './views/Historial.jsx'
import Configuracion from './views/Configuracion.jsx'

const PESTANAS = [
  ['registrar', '📝', 'Registrar Pago'],
  ['resumen', '📊', 'Resumen Último Mes'],
  ['historial', '📈', 'Historial y Gráficos'],
]

export default function App({ inicial, errorInicial, almacen, onSalir }) {
  const [datos, setDatos] = useState(inicial)
  const [vista, setVista] = useState('registrar')
  const [editandoId, setEditandoId] = useState(null)
  const [toast, setToast] = useState(errorInicial ? { texto: errorInicial, error: true } : null)
  const [sinGuardar, setSinGuardar] = useState(false)
  const [destino, setDestino] = useState(null)
  const [ocupado, setOcupado] = useState(false)
  const guardando = useRef(false)
  const version = useRef(0)
  const temporizador = useRef(null)

  const avisar = useCallback((texto, error = false) => {
    clearTimeout(temporizador.current)
    setToast({ texto, error, n: Date.now() })
    temporizador.current = setTimeout(() => setToast(null), error ? 9000 : 4000)
  }, [])

  useEffect(() => almacen.observar(async () => {
    const v = version.current
    try {
      const nuevos = await almacen.cargar()
      // Si se guardó algo mientras tanto, esta lectura ya es antigua.
      if (v === version.current && !guardando.current) setDatos(nuevos)
    } catch { /* se reintenta la próxima vez que se vuelva a la pestaña */ }
  }), [almacen])

  /** Guarda y devuelve true, o avisa y devuelve false sin cambiar nada. */
  const persistir = async (op) => {
    if (guardando.current) return false
    guardando.current = true
    setOcupado(true)
    try {
      await almacen.guardar(op, aplicar(datos, op))
      version.current++
      setDatos((d) => aplicar(d, op))
      return true
    } catch {
      avisar(onSalir
        ? 'No se pudo guardar en la nube. Revisa tu conexión e inténtalo de nuevo.'
        : 'No se pudo guardar: el navegador bloqueó o llenó el almacenamiento. Exporta un respaldo y libera espacio.', true)
      return false
    } finally {
      guardando.current = false
      setOcupado(false)
    }
  }

  const ir = (v) => {
    if (v === vista) return
    if (vista === 'config' && sinGuardar) return setDestino(v)
    setVista(v)
    window.scrollTo(0, 0)
  }

  const guardarPago = async (pago) => {
    if (!(await persistir({ tipo: 'pago', pago }))) return false
    avisar(`${tituloDe(pago)} guardado.`)
    if (editandoId) {
      setEditandoId(null)
      ir('historial')
    }
    return true
  }

  const eliminarPago = async (pago) => {
    if (!(await persistir({ tipo: 'eliminar', id: pago.id }))) return
    if (editandoId === pago.id) setEditandoId(null)
    avisar(`${tituloDe(pago)} eliminado.`)
  }

  const importar = async (nuevos) => {
    if (!(await persistir({ tipo: 'todo', datos: nuevos }))) return false
    setEditandoId(null)
    return true
  }

  const editando = datos.pagos.find((p) => p.id === editandoId)
  const comunes = { datos, avisar, ocupado }

  return (
    <>
      <header className="bg-tinta text-white">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="flex items-center justify-between gap-4 py-4 sm:py-5">
            <h1 className="text-xl font-bold leading-tight sm:text-3xl">Control de Gastos Domiciliario</h1>
            <div className="flex gap-1">
            <button
              type="button"
              onClick={() => ir('config')}
              aria-label="Configuración"
              title="Configuración"
              aria-current={vista === 'config' ? 'page' : undefined}
              className={`rounded-md p-2.5 outline-white ${vista === 'config' ? 'bg-sol text-tinta' : 'hover:bg-white/15'}`}
            >
              <Settings size={24} />
            </button>
            {onSalir && (
              <button type="button" onClick={onSalir} aria-label="Cerrar sesión" title="Cerrar sesión" className="rounded-md p-2.5 outline-white hover:bg-white/15">
                <LogOut size={24} />
              </button>
            )}
            </div>
          </div>
          <nav aria-label="Principal" className="flex gap-1">
            {PESTANAS.map(([id, icono, texto]) => (
              <button
                key={id}
                type="button"
                onClick={() => ir(id)}
                aria-current={vista === id ? 'page' : undefined}
                className={`flex-1 rounded-t-md px-2 py-2.5 text-sm font-semibold leading-tight outline-white sm:flex-none sm:px-5 sm:text-base ${vista === id ? 'bg-fondo text-tinta' : 'text-white/85 hover:bg-white/10'}`}
              >
                <span aria-hidden="true" className="block sm:mr-2 sm:inline">{icono}</span>{texto}
              </button>
            ))}
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
        {/* El formulario nuevo queda montado para no perder lo escrito al cambiar de pestaña. */}
        <div hidden={vista !== 'registrar' || !!editando}>
          <Registrar {...comunes} onGuardar={guardarPago} />
        </div>
        {vista === 'registrar' && editando && (
          <Registrar
            key={editando.id}
            {...comunes}
            pago={editando}
            onGuardar={guardarPago}
            onCancelar={() => { setEditandoId(null); ir('historial') }}
          />
        )}
        {vista === 'resumen' && <Resumen {...comunes} onRegistrar={() => ir('registrar')} />}
        {vista === 'historial' && (
          <Historial
            {...comunes}
            onRegistrar={() => ir('registrar')}
            onEditar={(p) => { setEditandoId(p.id); ir('registrar') }}
            onEliminar={eliminarPago}
          />
        )}
        {vista === 'config' && (
          <Configuracion
            {...comunes}
            onGuardar={(config) => persistir({ tipo: 'config', config })}
            onImportar={importar}
            onSinGuardar={setSinGuardar}
            enNube={!!onSalir}
          />
        )}
      </main>

      {destino && (
        <Modal
          titulo="¿Salir sin guardar?"
          confirmar="Descartar cambios"
          peligro
          onCerrar={() => setDestino(null)}
          onConfirmar={() => { setSinGuardar(false); setVista(destino); setDestino(null) }}
        >
          Los cambios que hiciste en la configuración se perderán.
        </Modal>
      )}

      <div role="status" className="pointer-events-none fixed inset-x-4 bottom-24 z-50 flex justify-center">
        {toast && (
          <p key={toast.n} className={`aviso flex max-w-lg items-center gap-3 rounded-md px-4 py-3 font-semibold text-white ${toast.error ? 'bg-rojo' : 'bg-tinta'}`}>
            {toast.error ? <CircleAlert className="shrink-0" size={20} /> : <CircleCheck className="shrink-0 text-sol" size={20} />}
            {toast.texto}
          </p>
        )}
      </div>
    </>
  )
}
