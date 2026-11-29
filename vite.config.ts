/// <reference types="vitest/config" />
import { defineConfig } from "vite";
import react, { reactCompilerPreset } from "@vitejs/plugin-react";
import babel from "@rolldown/plugin-babel";

// https://vite.dev/config/
export default defineConfig({
  // Relative paths, so the built site works from any folder (GitHub Pages serves it under /<repo>/)
  base: "./",
  build: {
    // Three pages: the map, the printable report and the mapping guide
    rolldownOptions: { input: { main: "index.html", informe: "informe.html", guia: "guia.html" } },
  },
  plugins: [react(), babel({ presets: [reactCompilerPreset()] })],
  resolve: {
    alias: { src: "/src" },
  },
  server: {
    port: 34200,
    strictPort: true,
  },
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: ["./src/test/setup.ts"],
    // osm2streets-js only declares a "module" entry, which Node resolution ignores
    alias: [{ find: /^osm2streets-js$/, replacement: "osm2streets-js/osm2streets_js.js" }],
  },
});
