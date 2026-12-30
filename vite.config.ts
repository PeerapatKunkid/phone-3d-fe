import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  base: "./", // ใช้ path แบบ relative เว็บจะเปิดได้ทั้งที่ / และ /phone-3d-fe/ บน GitHub Pages
  server: {
    // Forward /api/* to the Go backend, so the browser sees one origin (no CORS setup needed)
    proxy: { "/api": "http://localhost:8081" },
  },
  build: { chunkSizeWarningLimit: 1500 }, // three.js is big
});
