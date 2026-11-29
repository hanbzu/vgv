import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";

/**
 * Bundles scripts/data.ts for Node, so it can import src/lib like the site
 * does (the `src/` alias, osm2streets' ESM-only package). `pnpm data` builds
 * it into node_modules/.cache/vgv-scripts/ and runs it.
 */
export default defineConfig({
  resolve: {
    alias: [
      { find: /^src\//, replacement: fileURLToPath(new URL("./src/", import.meta.url)) },
      // osm2streets-js only declares a "module" entry, which Node resolution ignores
      { find: /^osm2streets-js$/, replacement: "osm2streets-js/osm2streets_js.js" },
    ],
  },
  ssr: { noExternal: ["osm2streets-js"] },
  build: {
    ssr: "scripts/data.ts",
    outDir: "node_modules/.cache/vgv-scripts",
    emptyOutDir: true,
    target: "node24",
  },
});
