# VGV

VGV (Vermell Groc Vert) maps who the public space around a school is given to, after Christopher Alexander's "pattern
of yellow, green, gray, and red" (_The Nature of Order_). It started with Escola Joan Maragall and covers Sant Cugat's 16
public schools: the 12 primaries (Institut Escola Catalunya among them) and 4 secondaries (the CAR's institute left
out: it isn't a neighbourhood school).

The ground is coloured by who gets to use it: Vermell (cars), Groc (people), Verd (living ground people can get into),
Gris (buildings and railways), Gris clar (ground you can't walk into: private plots and yards, and open ground that is private or only to look at), Compartit (cars and
people on equal terms) and Sense dades (ground nothing describes, outside any Catastro block, in gray stripes). Which OSM tags give which
colour, and why, is written out in [`src/lib/classify.ts`](src/lib/classify.ts). Two taxonomies in
[`src/lib/taxonomy.ts`](src/lib/taxonomy.ts) do the judging:

- **Streets:** how many cars can be there (C0–C3) and how fast they can actually go (V0–V2), the Revolta Escolar's two
  goals.
- **Open ground** (squares, parks, lawns, fields): can people get in and stay (A0 open, A1 with opening hours, A2 only
  to look at, A3 private), and is the ground alive (T0 living, T1 hard). Civic space is A0–A1 on any ground; usable
  green is A0–A1 on living ground.

The site has four pages: the map (`index.html`), a printable report (`informe.html`), a mapping guide for
volunteers (`guia.html`), whose tables are generated from the taxonomy, and a simulation of a "petó i adéu" drop-off zone
at 9:00 (`peto-i-adeu.html`).

## What it does

The map page opens with its question, "Tenim espais segurs al voltant de les nostres escoles?", a short text and a
traffic light that explains red, yellow and green (`src/components/Intro`).

1. A ranking of all 16 schools comes first: one bar per school, as long as the hectares of public space (cars, people,
   green) within a 5-minute walk, cut by colour, with percentages of that public space, ranked by hectares of car space, least first (`src/lib/ranking.ts`). A thin
   line behind each bar ends in a dot at the whole area reached on foot, public or not. Clicking a bar opens that
   school below.
2. Pick a school. The 16 schools (from the Generalitat's school directory) are listed in `data/schools.json`.
3. The study area is what you reach in a 5-minute walk (375 m at 4.5 km/h) along OSM streets and paths, plus 25 m
   either side (`src/lib/walk.ts`). The walk starts on the town's main network, not on a stray path or private drive
   that happens to be closer.
4. The app draws a scaled colour map, the area in hectares and a treemap of each colour's share. The treemap splits the public space only (no Gris, Gris clar or Sense dades); a small legend under it names Compartit and the map's grays. In the treemap, Compartit
   counts half for cars and half for people.
5. A switch shows three maps: **Ara** (OSM today), **Compromís** (with the Ajuntament's commitments) and **Demanem**
   (the commitments plus the Revolta Escolar's requests). Each commitment or request is a change of OSM tags on a named
   street, or on a stretch of it given by OSM way ids, in [`data/canvis.json`](data/canvis.json) (format in
   [`src/lib/scenarios.ts`](src/lib/scenarios.ts)); it shows as done once OSM has those tags. If OSM later cuts, joins
   or deletes a listed way, `pnpm data compute` fails and says which (`data/canvis.lock.json` keeps each way's ends).
6. Progress bars follow three indicators (`src/lib/indicators.ts`): **Pocs cotxes**, the share of street length at C0–C1;
   **Trànsit lent**, the share at V0–V1; and **Espai per a les persones**, the share of public space that is yellow or
   green (shared counts half). Each shows the first month of the log, today, Compromís and Demanem.
7. Downloads: map (SVG), areas (CSV), raw OSM data and osm2streets lanes (GeoJSON).

The petó i adéu page (`peto-i-adeu.html`) simulates a drop-off zone at 9:00: two sliders set how many children
arrive and what share comes by car; the folded «Paràmetres de la simulació» section contains three more sliders for
the drop-off zone, dwell time and through traffic, plus a short table of static assumptions. The street, drawn running
up a box with the clock, playback buttons, the two main sliders and legend inside the school (the intro sits to its right; on a phone it comes first and the box runs edge to edge), shows cars queuing to stop in the zone while children walk to the
door, some of them crossing at two zebra crossings where cars must give way. Through traffic that isn't going to the
school gets stuck in the same queue. A zone serves a few cars a minute and arrivals bunch before 9:00, so as the car share grows the queue backs up
along the street. Parents who walk children to the door return along the street after it opens. The door closes at 9:05;
the run stays visible briefly afterwards so those returns can be seen. The public assumptions and code-only model details
are in `src/lib/petoIAdeu/constants.ts`; the public ones appear under «Paràmetres de la simulació», folded away by
default (see [`src/lib/petoIAdeu/README.md`](src/lib/petoIAdeu/README.md)).

The report (`informe.html`), after the Corredor Mediterráneo's _chequeo_, prints on A4 landscape: a cover with every
school's indicators, then one sheet per school with its three maps, bars and commitments.

When colours overlap, `PRIORITY` in [`src/lib/categories.ts`](src/lib/categories.ts) decides. Alexander's page on the four colours is in `reference/` (a local link, gitignored: not ours to publish).

## How it works

Nothing is computed in the browser: the site only reads results computed beforehand from inputs kept in the repo.
The one exception is the petó i adéu simulation, which runs in the browser from its constants file, with no data
inputs.

```
 data/schools.json                       the 16 schools
 data/canvis.json                        commitments and requests, applied to the latest month (three maps per school)
 data/inputs/<YYYY-MM>/                  one folder per month: raw OSM and Catastro data per school
      │  pnpm data compute  (scripts/data.ts, runs the pipeline in src/lib/ for every school)
      ▼
 data/stats.json                         the monthly log: m² per colour, school and month (committed)
 public/results/, public/stats.json,     the latest month's maps, the log and the indicators, for the site
   public/report.json                    (built, not committed)
```

- **Inputs, refreshed monthly** by the Data workflow (`.github/workflows/data.yml`, see
  [CONTRIBUTING.md → Data](CONTRIBUTING.md#data)): OSM cut from Geofabrik's Catalonia extract
  (`scripts/osm_snapshots.py`), and Catastro block outlines (`pnpm data fetch-catastro`). Inputs are kept, so every
  month can be recomputed with newer rules.
- **The log records the rules that made it:** each row carries `TAXONOMY_VERSION` (`src/lib/taxonomy.ts`). Bump it
  when a change should change the numbers, then recompute.
- **osm2streets** (WASM) turns street centre lines into lanes; **osmtogeojson** builds buildings, parks and other areas.
- **Catastro** block outlines give streets their real width: the strip between the carriageway and the block line counts
  as sidewalk. Without the cadastre, sidewalks keep osm2streets' 1.5 m guess, and the map says so.
- **Clipper** resolves overlaps.

## Assumptions and limitations

- On-street parking is rarely tagged in Sant Cugat. Untagged residential, unclassified, tertiary and secondary streets
  get parallel parking on both sides (`src/lib/parking.ts`). osm2streets lanes are 3 m wide, wider than Sant Cugat's
  ≈2.2 m parking, so red is somewhat overcounted. Check on the ground.
- Carriageway widths are osm2streets' estimates; untagged verges and medians count as yellow.
- Railways in tunnels don't count.
- Ground OSM doesn't describe counts as Gris clar when it lies inside a Catastro block (private plots: yards,
  gardens, unbuilt lots, unmapped buildings), and as Sense dades outside every block (mostly unmapped fields and woods
  at the edge of town). An unmapped public park inside a block would wrongly count as Gris clar: map it.
- Roundabout centres and fenced lawns count as green until someone tags them `access=no` in OSM (see the guide).
- School yards and farmland count as Gris clar (A3) unless tagged with `opening_hours` or `access=yes`.

## To do

- A "proposal" map next to the current one, as in Alexander's facing pages.
- Decide who signs the result: the AFA or the Revolta Escolar.

## Publishing

The site is not announced yet: it lives in an unlisted folder, <https://hanbzu.github.io/vgv/fRosdfldrZ21spm1B4Edb/>,
with the report at `…/informe.html` and the mapping guide at `…/guia.html`, and the site's root shows an empty page.
The petó i adéu page is public, at <https://hanbzu.github.io/vgv/peto-i-adeu>: the build copies it, with the files it
loads, to the root (`closeBundle` in `vite.config.ts`). It has no menu to the other pages, and nothing in it names the
unlisted folder; the unlisted pages link to their own copy.
The folder name is `SITE_ID` in `vite.config.ts` (anyone reading the repo can find it). To publish at the root, drop
`SITE_ID` there. How it gets there:
[CONTRIBUTING.md → Deployment](CONTRIBUTING.md#deployment).

Link previews (WhatsApp, Telegram…) come from the Open Graph tags in the four HTML files and the image
`public/og.png`. Preview services need full URLs, so these tags say `__SITE_URL__`, which the build replaces with `SITE_URL` from
`vite.config.ts`: change it if the site moves.

## Development

See [CONTRIBUTING.md](CONTRIBUTING.md).
