import { jsPDF } from 'jspdf'
import { tituloDe } from './fechas.js'
import { soles } from './formato.js'

const TINTA = [20, 33, 61]
const GRIS = [90, 102, 125]
const ANCHO = 120 // mm, columna centrada en A4 vertical
const X = (210 - ANCHO) / 2
const DER = X + ANCHO
const FONDO = 280

// Las fuentes estándar de PDF solo cubren Latin-1: se quitan emojis y similares.
const limpio = (t) => String(t).normalize('NFC').replace(/[“”]/g, '"').replace(/[‘’]/g, "'").replace(/[–—]/g, '-').replace(/[^\n\x20-\x7e\xa0-\xff]/g, '')

/** Recibo vectorial dibujado por coordenadas (sin capturas de pantalla). */
export function crearRecibo(pago) {
  const doc = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'portrait' })
  const d = pago.detalles
  let y = 24

  const espacio = (alto) => {
    if (y + alto > FONDO) {
      doc.addPage()
      y = 24
    }
  }
  const fuente = (tam, estilo = 'normal', color = TINTA) => {
    doc.setFont('helvetica', estilo).setFontSize(tam).setTextColor(...color)
  }
  const linea = (grosor, color) => {
    doc.setLineWidth(grosor).setDrawColor(...color).line(X, y, DER, y)
  }
  const seccion = (titulo) => {
    espacio(24)
    y += 12
    fuente(13, 'bold')
    doc.text(titulo, X, y)
    y += 3
    linea(0.5, TINTA)
  }
  const fila = (nombre, valor, fuerte = false) => {
    fuente(11, fuerte ? 'bold' : 'normal')
    const lineas = doc.splitTextToSize(limpio(nombre), ANCHO - 40)
    const alto = 5 * lineas.length + 4
    espacio(alto)
    y += 6
    doc.text(lineas, X, y)
    doc.text(soles(valor), DER, y, { align: 'right' })
    y += alto - 6
    linea(0.2, [208, 215, 226])
  }

  doc.setProperties({ title: `Detalle de Pago - ${tituloDe(pago)}` })
  fuente(20, 'bold')
  doc.text('Detalle de Pago', 105, y, { align: 'center' })
  y += 8
  fuente(13, 'normal', GRIS)
  doc.text(tituloDe(pago), 105, y, { align: 'center' })

  seccion('Aporte Solicitado')
  for (const x of d.deudas) fila(x.nombre, x.monto)

  seccion('Desglose de Servicios Compartidos')
  for (const s of d.servicios.filter((s) => s.tipo === 'compartido')) fila(s.nombre, s.monto)
  fila('Total Compartido', d.totalCompartido, true)

  const nota = limpio(pago.comentarios ?? '').trim()
  if (nota) {
    seccion('Comentarios')
    y += 6
    fuente(11)
    for (const l of doc.splitTextToSize(nota, ANCHO)) {
      espacio(5)
      doc.text(l, X, y)
      y += 5
    }
  }
  return doc
}

export const descargarRecibo = (pago) => crearRecibo(pago).save(`Recibo ${tituloDe(pago)}.pdf`)
