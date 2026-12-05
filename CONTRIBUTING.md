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
# Compute the maps and stats from data/inputs/ (once, and after changing src/lib/)
pnpm data compute

# Start live-reloading server at http://localhost:34200/
pnpm dev
```

## Deployment

Every push to `main` publishes the site on GitHub Pages (<https://hanbzu.github.io/vgv/fRosdfldrZ21spm1B4Edb/>, an unlisted folder, and the petó i adéu page at <https://hanbzu.github.io/vgv/peto-i-adeu>: see README → Publishing) through
`.github/workflows/pages.yml`: GitHub installs the dependencies from the lockfile, runs `pnpm lint`, `pnpm test` and
`pnpm build` (which runs `pnpm data compute` first), and serves `dist/`. Start a run by hand with `gh workflow run Pages`; follow it with `gh run watch`.

- **Lint and tests gate publishing.** If either fails, nothing is published and the previous version stays live.
- **Only pushed commits count.** The site is built on GitHub, never from your local `dist/`.
- **The newest push wins.** A run still going when you push again is cancelled.
- **Data refreshes monthly**, through the Data workflow below.
- The build uses relative paths (`base: "./"` in `vite.config.ts`), so it works under any `/<repo>/` path.

## Data

`.github/workflows/data.yml` keeps `data/` up to date and commits what changed, then starts the Pages workflow.

- **refresh** (on the 2nd of each month, or `gh workflow run Data -f action=refresh`): downloads this month's inputs
  into `data/inputs/<YYYY-MM>/` and adds the month to `data/stats.json`. Running it again in the same month replaces
  that month.
- **recompute** (`gh workflow run Data -f action=recompute`): downloads nothing and recomputes every month of the log
  from the stored inputs. Run it after bumping `TAXONOMY_VERSION`.
- GitHub pauses scheduled workflows after 60 days without activity in the repo, and emails about it; re-enable it in
  the Actions tab.

Locally, the same steps are `uv run scripts/osm_snapshots.py <pbf> data/inputs/<month>`,
`pnpm data fetch-catastro <month>` and `pnpm data compute [--all]`.

## Using a browser programatically

Users can enable remote debugging (chrome://inspect/#remote-debugging) to allow agents to connect to Chrome DevTools via MCP (see `.mcp.json`).

An alternative, also agent friendly is using the installing `playwright-cli` tool.

## Project Structure

We favour "open-hood" operation. Most things should be easily inspectable, and easy to debug.

- `src/main.tsx`: entry point
- `src/App.tsx`: the map page (`index.html`)
- `src/Report.tsx`: the printable report (`informe.html`, entry `src/informe.tsx`)
- `src/Guide.tsx`: the mapping guide page (`guia.html`, entry `src/guia.tsx`); its tables come from `src/lib/taxonomy.ts`
- `src/PetoIAdeu.tsx`: the petó i adéu simulation page (`peto-i-adeu.html`, entry `src/peto-i-adeu.tsx`); the model
  is in `src/lib/petoIAdeu/` (see its README), the drawing and controls in `src/components/PetoIAdeuSim/`
- `src/store.ts`: Jotai atoms
- `src/useResults.ts`: SWR hooks that load the precomputed map and stats log
- `src/components/`: components (no component explorer: check them in the running app)
- `src/lib/`: pure helpers and the map pipeline (see `src/lib/README.md`)
- `src/test/`: Vitest + Testing Library tests
- `data/`: the schools, the commitments and requests (`canvis.json`), the monthly inputs and the stats log (see README
  → How it works)
- `scripts/data.ts`: fetches the Catastro inputs and computes everything (`pnpm data`, bundled for Node by
  `vite.scripts.config.ts`)
- `scripts/osm_snapshots.py`: cuts a month's OSM inputs from Geofabrik's extract (run with `uv run`)
- `.github/workflows/pages.yml`: publishes the site on GitHub Pages
- `.github/workflows/data.yml`: monthly data refresh and recompute
