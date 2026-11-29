# VGV

VGV (Vermell Groc Vert) maps who the public space around a school is given to, after Christopher Alexander's "pattern
of yellow, green, gray, and red" (_The Nature of Order_). It started with Escola Joan Maragall and covers Sant Cugat's
12 public primary schools.

The ground is coloured by who gets to use it: Vermell (cars), Groc (people), Verd (plants), Gris (buildings and
structures), Compartit (cars and people on equal terms) and Privat (ground no OSM feature claims). Which OSM tags give
which colour, and why, is written out in [`src/lib/classify.ts`](src/lib/classify.ts). For streets, the colour comes
from the street taxonomy in [`src/lib/taxonomy.ts`](src/lib/taxonomy.ts): how many cars can be there (C0–C3) and how
fast they can actually go (V0–V2), the Revolta Escolar's two goals.

The site has two pages: the map (`index.html`) and a mapping guide for volunteers (`guia.html`), whose tables are
generated from the taxonomy.

## What it does

1. A ranking of all 12 schools comes first: one bar per school, as long as the hectares within a 5-minute walk, cut
   by colour (`src/lib/ranking.ts`). Clicking a bar opens that school below.
2. Pick a school (Generalitat's school directory, `src/lib/places.ts`) or type coordinates.
3. The study area is what you reach in a 5-minute walk (375 m at 4.5 km/h) along OSM streets and paths, plus 25 m
   either side (`src/lib/walk.ts`). The walk starts on the town's main network, not on a stray path or private drive
   that happens to be closer.
4. The app draws a scaled colour map, the area in hectares and a treemap of each colour's share. A switch, on by
   default, leaves out Gris and Privat so the treemap splits the public space only. In the treemap, Compartit
   counts half for cars and half for people.
5. Downloads: map (SVG), areas (CSV), raw OSM data and osm2streets lanes (GeoJSON).

When colours overlap, `PRIORITY` in [`src/lib/categories.ts`](src/lib/categories.ts) decides. Alexander's page on the four colours is in `reference/` (a local link, gitignored: not ours to publish).

## How it works

Everything runs in the browser; see [`src/lib/README.md`](src/lib/README.md) for the pipeline.

- **OSM data:** snapshots from Geofabrik for the 12 schools (`public/osm/`), because the public Overpass servers are
  often overloaded; Overpass for typed coordinates, cached for a day. Refresh the snapshots with:

  ```bash
  curl -LO https://download.geofabrik.de/europe/spain/cataluna-latest.osm.pbf   # ~275 MB
  uv run scripts/osm_snapshots.py cataluna-latest.osm.pbf
  ```

- **osm2streets** (WASM) turns street centre lines into lanes; **osmtogeojson** builds buildings, parks and other areas.
- **Catastro** block outlines give streets their real width: the strip between the carriageway and the block line counts
  as sidewalk. Without the cadastre, sidewalks keep osm2streets' 1.5 m guess, and the app says so.
- **Clipper** resolves overlaps.

## Assumptions and limitations

- On-street parking is rarely tagged in Sant Cugat. Untagged residential, unclassified, tertiary and secondary streets
  get parallel parking on both sides (`src/lib/parking.ts`). osm2streets lanes are 3 m wide, wider than Sant Cugat's
  ≈2.2 m parking, so red is somewhat overcounted. Check on the ground.
- Carriageway widths are osm2streets' estimates; untagged verges and medians count as yellow.
- Railways in tunnels don't count.
- Privat also takes in untagged school yards and, outside town, unmapped fields and woods.

## To do

- A "proposal" map next to the current one, as in Alexander's facing pages.
- Decide who signs the result: the AFA or the Revolta Escolar.

## Publishing

`.github/workflows/pages.yml` lints, tests, builds and publishes `dist/` to GitHub Pages on every push to `main`. In the
repository's settings, set Pages → Source to "GitHub Actions" once. The build uses relative paths (`base: "./"`), so
it works under `https://<user>.github.io/<repo>/`.

## Development

See [CONTRIBUTING.md](CONTRIBUTING.md). Ladle (`pnpm ladle`) does not start yet: it bundles Vite 6, while the project's
`@vitejs/plugin-react` targets Vite 8.
