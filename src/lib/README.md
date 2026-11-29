# src/lib — the map pipeline

The pipeline runs in Node, not in the browser: `scripts/data.ts` runs it for every school and month, from the inputs
kept in `data/inputs/`, and the site only reads the results (`results.ts`).

```
 data/inputs/<YYYY-MM>/<code>.osm.gz             OSM, cut from Geofabrik by scripts/osm_snapshots.py
 data/inputs/<YYYY-MM>/<code>.catastro.xml.gz    urban block outlines (catastro.ts), optional
      │ OSM XML
      │ parking.ts: assume parking where OSM says nothing
      ├──────────────────────────────┬──────────────────────────────┐
      ▼                              ▼                              ▼
 streets.ts                     areas.ts                       walk.ts
 osm2streets WASM               osmtogeojson                   walkable ways → graph,
 lanes + intersections          buildings, parks, car parks…   Dijkstra 375 m from the centre,
      │  classifyLane /              │  classifyArea             buffer 25 m, fill holes
      │  classifyIntersection        │  (open ground: taxonomy.ts,  │ study area
      │  (carriageway: taxonomy.ts,  │   access A0–A3 × ground      │
      │   cars C0–C3 × speed V0–V2)  │   T0–T1)                     │
      └──────────┬───────────────────┴──────────────────────────────┘
                 ▼  Piece[] = { category, polygon in metres }
 compose.ts   flatten by PRIORITY, clip to the study area; unclaimed ground between a
              street and a block → yellow (shared beside shared streets); inside a block → closed;
              the rest → residual (Sense dades)
                 ▼  Layers = { category → MultiPolygon }
 stats.ts     m² and % per category, CSV
 indicators.ts  street length per cars/speed level within the study area; the report's three indicators
 ranking.ts   all schools' stats → one stacked bar each, ranked by hectares
```

`scenarios.ts` applies `data/canvis.json` (commitments and requests) to the OSM XML before the chain, for the
Compromís and Demanem maps.

`pipeline.ts` runs the whole chain and returns every intermediate result so the UI can offer it for download.

- **Coordinates** (`geo.ts`): lon/lat is projected to local metres around the centre, with y pointing south so it can
  be drawn in SVG directly.
- **Categories and priority** (`categories.ts`): where pieces overlap, gray > red > shared > yellow > green > closed.
  A building wins over a sidewalk osm2streets drew too wide, and a road wins over the footway that crosses it. Closed
  ground (light gray) comes last: a roundabout's lawn gives way to the carriageway.
- **Classification rules** (`classify.ts`): plain functions from OSM tags or lane types to a category. To change
  what counts as which colour, start here. If the change should change the numbers, bump `TAXONOMY_VERSION` in
  `taxonomy.ts` and recompute the log (`pnpm data compute --all`).
