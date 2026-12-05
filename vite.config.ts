/// <reference types="vitest/config" />
import { defineConfig } from "vite";
import react, { reactCompilerPreset } from "@vitejs/plugin-react";
import babel from "@rolldown/plugin-babel";
import { copyFileSync, cpSync, readFileSync, writeFileSync } from "node:fs";

// The site is served from an unlisted folder; the site's root shows an empty page
const SITE_ID = "fRosdfldrZ21spm1B4Edb";
// Full address, for link previews (written into the HTML in place of __SITE_URL__)
const SITE_URL = `https://hanbzu.github.io/vgv/${SITE_ID}/`;
// The site's public root, where the petó i adéu page is also published, at …/peto-i-adeu
const PUBLIC_URL = "https://hanbzu.github.io/vgv/";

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
      closeBundle: () => {
        // An empty page at dist/index.html, so the site's root shows nothing
        writeFileSync("dist/index.html", "<!doctype html><title></title>\n");
        // The petó i adéu page is public: a copy at the root (GitHub Pages serves it as …/peto-i-adeu), with the
        // files it loads, and link previews pointing there, so nothing in it names the unlisted folder
        cpSync(`dist/${SITE_ID}/assets`, "dist/assets", { recursive: true });
        for (const file of ["favicon.svg", "og.png"]) copyFileSync(`dist/${SITE_ID}/${file}`, `dist/${file}`);
        const page = readFileSync(`dist/${SITE_ID}/peto-i-adeu.html`, "utf8")
          .replaceAll(SITE_URL, PUBLIC_URL)
          .replaceAll(`${PUBLIC_URL}peto-i-adeu.html`, `${PUBLIC_URL}peto-i-adeu`);
        writeFileSync("dist/peto-i-adeu.html", page);
      },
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
