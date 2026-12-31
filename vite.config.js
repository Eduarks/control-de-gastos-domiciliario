import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { viteSingleFile } from 'vite-plugin-singlefile'

const vacio = fileURLToPath(new URL('./src/stubs/vacio.js', import.meta.url))

export default defineConfig({
  // Un único index.html: se puede abrir con doble clic, sin servidor.
  plugins: [react(), tailwindcss(), viteSingleFile()],
  resolve: {
    // Dependencias opcionales de jsPDF que no usamos (solo dibujamos texto y líneas).
    alias: { html2canvas: vacio, dompurify: vacio, canvg: vacio },
  },
  server: { port: 5173, strictPort: true },
  build: { chunkSizeWarningLimit: 3000 },
})
