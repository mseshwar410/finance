import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { fileURLToPath } from "node:url";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: "autoUpdate",
      injectRegister: "auto",
      manifest: {
        name: "வரவு - Varavu",
        short_name: "Varavu",
        description: "கடன் மேலாண்மை மற்றும் வசூல் திறம்பட நிர்வகிக்கவும்",
        theme_color: "#2e7d32",
        background_color: "#ffffff",
        display: "standalone",
        start_url: "/",
        scope: "/",
        icons: [
          {
            src: "icon-192.png",
            sizes: "192x192",
            type: "image/png",
            purpose: "any"
          },
          {
            src: "icon-512.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "any"
          },
          {
            src: "icon-maskable-192.png",
            sizes: "192x192",
            type: "image/png",
            purpose: "maskable"
          },
          {
            src: "icon-maskable-512.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "maskable"
          }
        ]
      },
      devOptions: {
        enabled: false
      }
    })
  ],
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
      "~utils": fileURLToPath(new URL('./src/utils', import.meta.url)),
      "~schemas": fileURLToPath(new URL('./src/schemas', import.meta.url)),
    },
  },
  server: {
    host: true,       // Allow access from mobile
    port: 5173,       // Optional: default Vite port
    // allowedHosts: true,
    proxy: {
      '/api': {
        target: 'http://localhost:5050',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api/, '/api')
      }
    }
  },
});
