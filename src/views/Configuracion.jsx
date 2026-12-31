import { useEffect, useRef, useState } from 'react'
import { Download, GripVertical, Plus, Upload, X } from 'lucide-react'
import { normalizarDatos, nuevoId } from '../lib/datos.js'
import { descargar } from '../lib/formato.js'
import InputMonto from '../components/InputMonto.jsx'
import Modal from '../components/Modal.jsx'

export default function Configuracion({ datos, avisar, ocupado, enNube, onGuardar, onImportar, onSinGuardar }) {
  const [borrador, setBorrador] = useState(datos.config)
  const [importado, setImportado] = useState(null)
  const archivo = useRef(null)
  const { usuarios, servicios } = borrador
  const cambiado = JSON.stringify(borrador) !== JSON.stringify(datos.config)
  useEffect(() => onSinGuardar(cambiado), [cambiado, onSinGuardar])

  const setLista = (clave, f) => setBorrador((b) => ({ ...b, [clave]: f(b[clave]) }))
  const cambiar = (clave, id, cambios) => setLista(clave, (l) => l.map((x) => (x.id === id ? { ...x, ...cambios } : x)))
  const quitar = (clave, id) => setLista(clave, (l) => l.filter((x) => x.id !== id))
  const esNuevo = (clave, id) => !datos.config[clave].some((x) => x.id === id)

  const guardar = async () => {
    const limpiar = (l) => l.map((x) => ({ ...x, nombre: x.nombre.trim() }))
    const config = { usuarios: limpiar(usuarios), servicios: limpiar(servicios) }
    for (const [lista, que] of [[config.usuarios, 'persona'], [config.servicios, 'servicio']]) {
      if (lista.some((x) => !x.nombre)) return avisar(`Falta el nombre de ${que === 'persona' ? 'una persona' : 'un servicio'}.`, true)
      const nombres = lista.filter((x) => x.activo).map((x) => x.nombre.toLowerCase())
      const repetido = lista.find((x) => x.activo && nombres.indexOf(x.nombre.toLowerCase()) !== nombres.lastIndexOf(x.nombre.toLowerCase()))
      if (repetido) return avisar(`El nombre «${repetido.nombre}» está repetido. Usa nombres distintos.`, true)
    }
    if (await onGuardar(config)) {
      setBorrador(config)
      avisar('Configuración guardada.')
    }
  }

  const exportar = () => {
    const hoy = new Date()
    const fecha = [hoy.getFullYear(), hoy.getMonth() + 1, hoy.getDate()].map((n) => String(n).padStart(2, '0')).join('-')
    descargar(JSON.stringify(datos, null, 2), `respaldo-gastos-${fecha}.json`, 'application/json')
    avisar('Respaldo exportado.')
  }

  const leer = async (e) => {
    const f = e.target.files[0]
    e.target.value = ''
    if (!f) return
    let bruto
    try {
      bruto = JSON.parse(await f.text())
    } catch {
      return avisar('El archivo no es un JSON válido. Elige un respaldo exportado desde esta aplicación.', true)
    }
    try {
      setImportado({ ...normalizarDatos(bruto), nombre: f.name })
    } catch (err) {
      avisar(err.message, true)
    }
  }

  const importar = async () => {
    if (await onImportar(importado.datos)) {
      setBorrador(importado.datos.config)
      avisar(`Respaldo importado: ${cuantos(importado.datos.pagos.length)}.`)
    }
    setImportado(null)
  }

  // Arrastre con Pointer Events: funciona igual con ratón y pantalla táctil.
  const [arrastrado, setArrastrado] = useState(null)
  const mover = (id, a) => setLista('usuarios', (l) => {
    const de = l.findIndex((x) => x.id === id)
    if (a < 0 || a >= l.length || a === de) return l
    const n = [...l]
    n.splice(a, 0, ...n.splice(de, 1))
    return n
  })
  const listaPersonas = useRef(null)
  // Se escucha en window: al reordenar, el asa cambia de sitio en el DOM y perdería la captura.
  useEffect(() => {
    if (!arrastrado) return
    const alMover = (e) => {
      const filas = [...listaPersonas.current.children]
      const a = filas.findIndex((f) => {
        const r = f.getBoundingClientRect()
        return e.clientY >= r.top && e.clientY < r.bottom
      })
      if (a >= 0) mover(arrastrado, a)
    }
    const soltar = () => setArrastrado(null)
    window.addEventListener('pointermove', alMover)
    window.addEventListener('pointerup', soltar)
    window.addEventListener('pointercancel', soltar)
    return () => {
      window.removeEventListener('pointermove', alMover)
      window.removeEventListener('pointerup', soltar)
      window.removeEventListener('pointercancel', soltar)
    }
  }, [arrastrado])

  return (
    <div className="space-y-8 pb-20">
      <h2 className="text-3xl font-bold">Configuración</h2>

      <section>
        <h3 className="titulo">Copias de seguridad</h3>
        <p className="mt-1 max-w-2xl text-tinta-2">
          {enNube
            ? 'Tus datos se guardan en la nube y se ven en todos los dispositivos donde abras tu enlace privado. Exporta un respaldo de vez en cuando para tener una copia propia.'
            : 'Los datos se guardan solo en este navegador. Exporta un respaldo de vez en cuando, o para llevarlos a otro dispositivo.'}
          {cambiado && ' El respaldo incluye lo último que guardaste, no los cambios pendientes.'}
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          <button type="button" className="boton boton-sec" onClick={exportar}><Download size={18} />Exportar</button>
          <button type="button" className="boton boton-sec" onClick={() => archivo.current.click()}><Upload size={18} />Importar</button>
          <input ref={archivo} type="file" accept=".json,application/json" className="hidden" aria-label="Archivo de respaldo" onChange={leer} />
        </div>
      </section>

      <section className="panel">
        <h3 className="titulo">Personas</h3>
        <p className="mt-1 text-tinta-2">Si alguien se muda, desmarca «Activo»: deja de aparecer en los meses nuevos y su historial se conserva.</p>
        <ul ref={listaPersonas} className="mt-4 divide-y divide-linea">
          {usuarios.map((u, i) => (
            <li key={u.id} className={`grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 py-3 sm:grid-cols-[auto_minmax(0,1fr)_auto_auto_2.5rem] sm:gap-x-6 ${arrastrado ? 'select-none' : ''} ${arrastrado === u.id ? 'bg-[#fff1c9]' : ''}`}>
              <button
                type="button"
                aria-label={`Mover a ${u.nombre || 'persona'}. Usa las flechas arriba y abajo.`}
                title="Arrastra para reordenar"
                className="touch-none cursor-grab rounded p-1.5 text-tinta-2 hover:bg-fondo active:cursor-grabbing"
                onPointerDown={(e) => {
                  // Libera la captura implícita del dedo para que window reciba todo el gesto.
                  if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId)
                  setArrastrado(u.id)
                }}
                onKeyDown={(e) => {
                  const paso = { ArrowUp: -1, ArrowDown: 1 }[e.key]
                  if (paso) { e.preventDefault(); mover(u.id, i + paso) }
                }}
              >
                <GripVertical size={20} />
              </button>
              <input className="campo" aria-label="Nombre" placeholder="Nombre" value={u.nombre} onChange={(e) => cambiar('usuarios', u.id, { nombre: e.target.value })} />
              <div className="col-start-2 sm:col-start-auto"><Casilla texto="Activo" valor={u.activo} onChange={(activo) => cambiar('usuarios', u.id, { activo })} /></div>
              <div className="col-start-2 sm:col-start-auto"><Casilla texto="Divide compartidos" valor={u.pagaCompartidos} onChange={(pagaCompartidos) => cambiar('usuarios', u.id, { pagaCompartidos })} /></div>
              {esNuevo('usuarios', u.id) && <Quitar className="col-start-3 row-start-1 sm:col-start-5" onClick={() => quitar('usuarios', u.id)} />}
            </li>
          ))}
        </ul>
        <button type="button" className="boton boton-sec mt-3" onClick={() => setLista('usuarios', (l) => [...l, { id: nuevoId('u'), nombre: '', activo: true, pagaCompartidos: true }])}>
          <Plus size={18} />Añadir persona
        </button>
      </section>

      <section className="panel">
        <h3 className="titulo">Servicios y suscripciones</h3>
        <p className="mt-1 text-tinta-2">Los compartidos se dividen en partes iguales. Los individuales se suman a una sola persona.</p>
        <ul className="mt-4 divide-y divide-linea">
          {servicios.map((s) => {
            const compartido = s.tipo === 'compartido'
            const clave = compartido ? 'pagadoPorId' : 'asignadoAId'
            const set = (c) => cambiar('servicios', s.id, c)
            return (
              <li key={s.id} className="grid grid-cols-2 items-end gap-3 py-4 lg:grid-cols-[minmax(0,1.5fr)_8.5rem_minmax(0,1.2fr)_9rem_minmax(0,1.2fr)_auto_2.5rem]">
                <Campo texto="Nombre" className="col-span-2 lg:col-span-1"><input className="campo" value={s.nombre} onChange={(e) => set({ nombre: e.target.value })} /></Campo>
                <Campo texto="Tipo">
                  <select className="campo" value={s.tipo} onChange={(e) => set({ tipo: e.target.value, pagadoPorId: '', asignadoAId: '' })}>
                    <option value="compartido">Compartido</option>
                    <option value="individual">Individual</option>
                  </select>
                </Campo>
                <Campo texto="Nº suministro"><input className="campo" value={s.suministro} onChange={(e) => set({ suministro: e.target.value })} /></Campo>
                <Campo texto="Valor defecto"><InputMonto centavos={Math.round(s.valorDefecto * 100)} onChange={(c) => set({ valorDefecto: c / 100 })} /></Campo>
                <Campo texto={compartido ? 'Pagado por' : 'Asignado a'}>
                  <select className="campo" value={s[clave]} onChange={(e) => set({ [clave]: e.target.value })}>
                    <option value="">{compartido ? 'Pozo común' : 'Elige una persona'}</option>
                    {usuarios.filter((u) => u.activo || u.id === s[clave]).map((u) => (
                      <option key={u.id} value={u.id}>{u.nombre || 'Sin nombre'}{u.activo ? '' : ' (inactivo)'}</option>
                    ))}
                  </select>
                </Campo>
                <div className="pb-2"><Casilla texto="Activo" valor={s.activo} onChange={(activo) => set({ activo })} /></div>
                {esNuevo('servicios', s.id) && <Quitar className="justify-self-end" onClick={() => quitar('servicios', s.id)} />}
              </li>
            )
          })}
        </ul>
        <button type="button" className="boton boton-sec mt-3" onClick={() => setLista('servicios', (l) => [...l, { id: nuevoId('s'), nombre: '', activo: true, tipo: 'compartido', suministro: '', valorDefecto: 0, pagadoPorId: '', asignadoAId: '' }])}>
          <Plus size={18} />Añadir servicio
        </button>
      </section>

      <div className="fixed inset-x-0 bottom-0 z-10 border-t border-linea bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-end gap-4 px-4 py-3 sm:px-6">
          {cambiado && <span className="text-tinta-2">Tienes cambios sin guardar</span>}
          <button type="button" className="boton boton-pri disabled:opacity-50" disabled={!cambiado || ocupado} onClick={guardar}>Guardar cambios</button>
        </div>
      </div>

      {importado && (
        <Modal titulo="¿Restaurar este respaldo?" confirmar="Restaurar" peligro onCerrar={() => setImportado(null)} onConfirmar={importar}>
          <p>
            «{importado.nombre}» contiene {cuantos(importado.datos.pagos.length)}, {importado.datos.config.usuarios.length} personas y {importado.datos.config.servicios.length} servicios.
            Reemplazará todo lo que hay ahora ({cuantos(datos.pagos.length)}).
          </p>
          {importado.omitidos > 0 && <p className="mt-2 font-semibold text-rojo">{importado.omitidos} registros están repetidos o no tienen un mes válido y no se importarán.</p>}
        </Modal>
      )}
    </div>
  )
}

const cuantos = (n) => `${n} ${n === 1 ? 'mes' : 'meses'}`

const Campo = ({ texto, className = '', children }) => (
  <label className={`block min-w-0 text-sm text-tinta-2 ${className}`}>
    <span className="mb-1 block">{texto}</span>
    <span className="block text-tinta">{children}</span>
  </label>
)

const Casilla = ({ texto, valor, onChange }) => (
  <label className="flex cursor-pointer items-center gap-2">
    <input type="checkbox" className="size-5 accent-azul" checked={valor} onChange={(e) => onChange(e.target.checked)} />
    {texto}
  </label>
)

const Quitar = ({ className, ...props }) => (
  <button type="button" aria-label="Quitar fila nueva" title="Quitar" className={`rounded p-2 text-rojo hover:bg-fondo ${className}`} {...props}><X size={20} /></button>
)
