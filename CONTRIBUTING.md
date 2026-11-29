# Contributing to this project

- **IMPORTANT: Read PL.md before planning new features or when the scope of a change is unclear.**
- **Use `@base-ui/react` for all UI primitives** (menus, dialogs, popovers, etc.) — docs at https://base-ui.com/llms.txt.
- Shared state lives in Jotai atoms (`src/store.ts`); remote data is fetched with SWR.
- You should always be looking for opportunities to apply RED -> GREEN -> REFACTOR, on complex code that can be logically isolated in a pure function.
- **Before finishing any task: update README.md or other documentation to reflect your changes.** Do not consider work done until docs are in sync with the code.
- After making any code changes, run `pnpm format` to auto-format, then `pnpm lint` and fix all reported problems before considering the work done.
- To type-check the project: `pnpm check`
- Make sure you **don't forget to run the test `pnpm test`** to see if anything has broken by your changes.
- **Don't test lookup tables or trivial adapters.** Only test behaviour with real logic: state transitions, event handling, rendering dispatch.
- All functions will have a jsdoc style description as one liner like: /\*_ What the function does in plain English _/
- Colors live only as CSS variables in `src/index.css`; components reference the variables.

```bash
# Start live-reloading server at http://localhost:34200/
pnpm dev
```

## Deployment

Every push to `main` publishes the site on GitHub Pages (<https://hanbzu.github.io/vgv/>) through
`.github/workflows/pages.yml`: GitHub installs the dependencies from the lockfile, runs `pnpm lint`, `pnpm test` and
`pnpm build`, and serves `dist/`. Start a run by hand with `gh workflow run Pages`; follow it with `gh run watch`.

- **Lint and tests gate publishing.** If either fails, nothing is published and the previous version stays live.
- **Only pushed commits count.** The site is built on GitHub, never from your local `dist/`.
- **The newest push wins.** A run still going when you push again is cancelled.
- **OSM data doesn't refresh itself.** The snapshots in `public/osm/` change only when you rebuild them (see README)
  and commit them.
- The build uses relative paths (`base: "./"` in `vite.config.ts`), so it works under any `/<repo>/` path.

## Using a browser programatically

Users can enable remote debugging (chrome://inspect/#remote-debugging) to allow agents to connect to Chrome DevTools via MCP (see `.mcp.json`).

An alternative, also agent friendly is using the installing `playwright-cli` tool.

## Project Structure

We favour "open-hood" operation. Most things should be easily inspectable, and easy to debug.

- `src/main.tsx`: entry point
- `src/App.tsx`: the map page (`index.html`)
- `src/Guide.tsx`: the mapping guide page (`guia.html`, entry `src/guia.tsx`); its tables come from `src/lib/taxonomy.ts`
- `src/store.ts`: Jotai atoms
- `src/useColourMap.ts`: SWR hook that builds the map (each place built once, shared with the ranking)
- `src/useRanking.ts`: builds all 12 schools one after another for the ranking
- `src/components/`: components (no component explorer: check them in the running app)
- `src/lib/`: pure helpers and the map pipeline (see `src/lib/README.md`)
- `src/test/`: Vitest + Testing Library tests
- `.github/workflows/pages.yml`: publishes the site on GitHub Pages
- `scripts/osm_snapshots.py`: rebuilds the OSM snapshots in `public/osm/` (run with `uv run`)
