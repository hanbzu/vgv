# src/lib — the map pipeline

```
 place (centre)                                 (src/store.ts, src/useColourMap.ts)
      │
      ▼
 snapshot.ts   preset school → public/osm/<code>.osm.gz (Geofabrik snapshot), else
 overpass.ts   fetchOsmXml(800 m + 120 m margin)  one-day cache (dataCache.ts), else hedged across mirrors (hedge.ts)
 catastro.ts   fetchBlocks(bbox + 30 m)           urban block outlines, in parallel; optional
      │ OSM XML
      │ parking.ts: assume parking where OSM says nothing
      ├──────────────────────────────┬──────────────────────────────┐
      ▼                              ▼                              ▼
 streets.ts                     areas.ts                       walk.ts
 osm2streets WASM               osmtogeojson                   walkable ways → graph,
 lanes + intersections          buildings, parks, car parks…   Dijkstra 375 m from the centre,
      │  classifyLane /              │  classifyArea             buffer 25 m, fill holes
      │  classifyIntersection        │                              │ study area
      │  (carriageway: taxonomy.ts,  │                              │
      │   cars C0–C3 × speed V0–V2)  │                              │
      └──────────┬───────────────────┴──────────────────────────────┘
                 ▼  Piece[] = { category, polygon in metres }
 compose.ts   flatten by PRIORITY, clip to the study area; unclaimed ground between a
              street and a block → yellow (shared beside shared streets); the rest → residual
                 ▼  Layers = { category → MultiPolygon }
 stats.ts     m² and % per category, CSV
 ranking.ts   all schools' stats → one stacked bar each, ranked by hectares
```

`pipeline.ts` runs the whole chain and returns every intermediate result so the UI can offer it for download.

- **Coordinates** (`geo.ts`): lon/lat is projected to local metres around the centre, with y pointing south so it can
  be drawn in SVG directly.
- **Categories and priority** (`categories.ts`): where pieces overlap, gray > red > shared > yellow > green. A
  building wins over a sidewalk osm2streets drew too wide, and a road wins over the footway that crosses it.
- **Classification rules** (`classify.ts`): plain functions from OSM tags or lane types to a category. To change
  what counts as which colour, start here.
