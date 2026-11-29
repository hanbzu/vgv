import { fileURLToPath } from "node:url";

/** @type {import('@ladle/react').UserConfig} */
export default {
  // fileURLToPath, not URL.pathname: the latter keeps spaces as %20 and breaks in folders with spaces
  viteConfig: fileURLToPath(new URL("./vite.config.mjs", import.meta.url)),
};
