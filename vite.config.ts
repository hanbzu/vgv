/// <reference types="vitest/config" />
import { defineConfig } from "vite";
import react, { reactCompilerPreset } from "@vitejs/plugin-react";
import babel from "@rolldown/plugin-babel";
import { writeFileSync } from "node:fs";

// The site is served from an unlisted folder; the site's root shows an empty page
const SITE_ID = "fRosdfldrZ21spm1B4Edb";
// Full address, for link previews (written into the HTML in place of __SITE_URL__)
const SITE_URL = `https://hanbzu.github.io/vgv/${SITE_ID}/`;

// https://vite.dev/config/
export default defineConfig({
  // Relative paths, so the built site works from any folder (GitHub Pages serves it under /<repo>/)
  base: "./",
  build: {
    outDir: `dist/${SITE_ID}`,
    // Four pages: the map, the printable report, the mapping guide and the petó i adéu page
    rolldownOptions: {
      input: { main: "index.html", informe: "informe.html", guia: "guia.html", "peto-i-adeu": "peto-i-adeu.html" },
    },
  },
  plugins: [
    react(),
    babel({ presets: [reactCompilerPreset()] }),
    {
      name: "unlisted-site",
      transformIndexHtml: (html) => html.replaceAll("__SITE_URL__", SITE_URL),
      // An empty page at dist/index.html, so the site's root shows nothing
      closeBundle: () => writeFileSync("dist/index.html", "<!doctype html><title></title>\n"),
    },
  ],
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
