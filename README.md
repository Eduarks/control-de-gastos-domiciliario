# Control de Gastos Domiciliario

React + Tailwind + Recharts + jsPDF. Los datos se guardan en Supabase, con inicio de sesión. Sin las variables `VITE_SUPABASE_URL` y `VITE_SUPABASE_PUBLISHABLE_KEY`, se guardan en el navegador.

- **Usar:** abre `dist/index.html` con doble clic. Es un solo archivo y funciona sin internet.
- **Desarrollar:** `npm install`, `npm run dev`
- **Pruebas:** `npm test`
- **Generar `dist/index.html`:** `npm run build`

| Archivo | Contenido |
|---|---|
| `src/lib/calculo.js` | Fórmula mensual y avisos |
| `src/lib/datos.js` | Datos iniciales, validación de respaldos, edición de meses pasados |
| `src/lib/nube.js` | Lectura y guardado en Supabase |
| `src/lib/almacen.js` | Guardado en el navegador, sin Supabase |
| `supabase/migrations/` | Tablas y reglas de acceso |
| `src/lib/recibo.js` | Recibo PDF |
| `src/views/` | Las cuatro vistas |
