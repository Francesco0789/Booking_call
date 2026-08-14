import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      // Local dev: run `netlify dev` instead for full function support.
      // This proxy is a fallback if you run `vite` directly against a
      // separately running functions server on port 9999.
      "/.netlify/functions": {
        target: "http://localhost:9999",
        changeOrigin: true
      }
    }
  },
  build: {
    outDir: "dist",
    sourcemap: false
  }
});
