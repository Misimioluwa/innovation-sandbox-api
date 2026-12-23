import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

// Proxy /api and /health to the Express backend during development so
// the browser talks to a single origin without needing CORS workarounds.
export default defineConfig({
    plugins: [react(), tailwindcss()],
    server: {
        port: 5173,
        proxy: {
            "/api": {
                target: "http://localhost:3000",
                changeOrigin: true
            },
            "/health": {
                target: "http://localhost:3000",
                changeOrigin: true
            }
        }
    }
});
