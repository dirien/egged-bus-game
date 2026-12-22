import { defineConfig } from "vite";
// Relative base so the build works from any folder, including GitHub Pages.
export default defineConfig({ base: "./", server: { host: "0.0.0.0", port: 5173, allowedHosts: true }, preview: { host: "0.0.0.0", port: 5173, allowedHosts: true }, build: { chunkSizeWarningLimit: 2000 } });
