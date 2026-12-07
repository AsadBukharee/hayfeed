import { fileURLToPath, URL } from "node:url";
import { tanstackRouter } from "@tanstack/router-plugin/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// In development the API runs on :8000; in production nginx serves this build and proxies /api.
const backend = process.env.VITE_DEV_BACKEND || "http://127.0.0.1:8000";

export default defineConfig({
  plugins: [
    // Must come before react(): generates src/routeTree.gen.js from src/routes.
    tanstackRouter({ target: "react", autoCodeSplitting: true, disableTypes: true, generatedRouteTree: "./src/routeTree.gen.js" }),
    react(),
  ],
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  server: { proxy: { "/api": backend, "/media": backend } },
  preview: { proxy: { "/api": backend, "/media": backend } },
});
