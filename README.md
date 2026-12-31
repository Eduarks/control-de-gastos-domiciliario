# Control de Gastos Domiciliario

React + Tailwind + Recharts + jsPDF. Los datos se guardan en Firebase, y se accede con un enlace privado (`/#clave=…`), sin inicio de sesión. Sin las variables de `.env.example`, se guardan en el navegador.

- **Usar:** abre `dist/index.html` con doble clic. Es un solo archivo y funciona sin internet.
- **Desarrollar:** `npm install`, `npm run dev`
- **Pruebas:** `npm test`
- **Generar `dist/index.html`:** `npm run build`

| Archivo | Contenido |
|---|---|
| `src/lib/calculo.js` | Fórmula mensual y avisos |
| `src/lib/datos.js` | Datos iniciales, validación de respaldos, edición de meses pasados |
| `src/lib/nube.js` | Lectura y guardado en Firestore |
| `src/lib/almacen.js` | Guardado en el navegador, sin Firebase |
| `firestore.rules` | Reglas de acceso a los datos |
| `src/lib/recibo.js` | Recibo PDF |
| `src/views/` | Las cuatro vistas |

## Enlace privado

Quien tenga el enlace puede ver y cambiar todo. No lo guardes en el repositorio. Para anularlo hay que generar otra clave, poner su huella SHA-256 en `firestore.rules`, publicar las reglas y restaurar un respaldo con el enlace nuevo.
