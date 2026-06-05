import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { fileURLToPath } from "node:url";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      "@": fileURLToPath(new URL('./src', import.meta.url)),
      "~": fileURLToPath(new URL('./src', import.meta.url)),
      "~src": fileURLToPath(new URL('./src', import.meta.url)),
      "~pages": fileURLToPath(new URL('./src/pages', import.meta.url)),
      "~routers": fileURLToPath(new URL('./src/routers', import.meta.url)),
      "~services": fileURLToPath(new URL('./src/services', import.meta.url)),
      "~components": fileURLToPath(new URL('./src/components', import.meta.url)),
      "~store": fileURLToPath(new URL('./src/store', import.meta.url)),
    },
  },
  server: {
    host: true,       // Allow access from mobile
    port: 5173,       // Optional: default Vite port
    proxy: {
      '/api': {
        target: 'http://localhost:5050',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api/, '/api')
      }
    }
  },
});
