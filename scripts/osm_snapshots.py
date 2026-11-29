# /// script
# requires-python = ">=3.11"
# dependencies = ["osmium>=4,<5"]
# ///
"""
Cuts one OSM snapshot per school out of a Geofabrik extract, so the app does
not depend on the public Overpass servers for the preset schools.

    uv run scripts/osm_snapshots.py path/to/cataluna-latest.osm.pbf

    cataluna-latest.osm.pbf ──pass 1──▶ ways touching each school's box, multipolygons using them
                            ──pass 2──▶ member ways of those multipolygons that lie outside the box
                            ──pass 3──▶ public/osm/<school code>.osm.gz  +  public/osm/meta.json

What goes in mirrors the Overpass query in src/lib/overpass.ts: ways with one
of KEYS that have a node in the box, multipolygons with one of REL_KEYS that
have a member way with a node in the box, and every node and member way those need.
"""

import json
import math
import re
import sys
from datetime import datetime, timezone
from pathlib import Path

import osmium

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "public" / "osm"

# Half the side of the box the app fetches, in metres: (2 × (375 + 25) + 2 × 120) / 2,
# see RADIUS and MARGIN in src/lib/pipeline.ts. The app checks it against meta.json.
HALF_SIDE = 520

# Same tag keys as the Overpass query in src/lib/overpass.ts
KEYS = {"highway", "building", "building:part", "landuse", "leisure", "amenity", "natural", "railway",
        "area:highway", "place", "parking"}
REL_KEYS = {"building", "landuse", "leisure", "amenity", "natural", "place"}

# Same constants as src/lib/geo.ts
METRES_PER_DEG_LAT = 110_574


def read_places() -> list[tuple[str, float, float]]:
    """The schools listed in src/lib/places.ts, as (code, lat, lon)"""
    text = (ROOT / "src" / "lib" / "places.ts").read_text()
    found = re.findall(r'id: "(\d+)", name: "[^"]*", lat: ([\d.]+), lon: ([\d.]+)', text)
    if not found:
        sys.exit("No places found in src/lib/places.ts")
    return [(code, float(lat), float(lon)) for code, lat, lon in found]


def box(lat: float, lon: float) -> tuple[float, float, float, float]:
    """(south, west, north, east) of the square the app fetches around a centre"""
    dlat = HALF_SIDE / METRES_PER_DEG_LAT
    dlon = HALF_SIDE / (111_320 * math.cos(math.radians(lat)))
    return lat - dlat, lon - dlon, lat + dlat, lon + dlon


def main(pbf: str) -> None:
    """Writes the snapshots and their meta.json"""
    places = read_places()
    boxes = [box(lat, lon) for _, lat, lon in places]
    n = len(places)
    s_all = min(b[0] for b in boxes)
    w_all = min(b[1] for b in boxes)
    n_all = max(b[2] for b in boxes)
    e_all = max(b[3] for b in boxes)

    ways: list[set[int]] = [set() for _ in range(n)]
    rels: list[set[int]] = [set() for _ in range(n)]
    extra: list[set[int]] = [set() for _ in range(n)]
    nodes: list[set[int]] = [set() for _ in range(n)]
    touch: list[set[int]] = [set() for _ in range(n)]  # every way with a node in the box, tagged or not
    every_touch: set[int] = set()

    # Pass 1: node locations are needed to place ways, so nodes are read but not kept
    print("pass 1: ways and multipolygons", flush=True)
    # (A type filter here would also hide the nodes from the location index, so nodes are skipped by hand.)
    for obj in osmium.FileProcessor(pbf).with_locations():
        if obj.is_node():
            continue
        if obj.is_way():
            hit = set()
            for nd in obj.nodes:
                loc = nd.location
                if not loc.valid():
                    continue
                lat, lon = loc.lat, loc.lon
                if not (s_all <= lat <= n_all and w_all <= lon <= e_all):
                    continue
                for i, (s, w, no, e) in enumerate(boxes):
                    if s <= lat <= no and w <= lon <= e:
                        hit.add(i)
            if not hit:
                continue
            # Untagged ways are remembered too: they are the outlines of multipolygons
            every_touch.add(obj.id)
            for i in hit:
                touch[i].add(obj.id)
            if any(k in KEYS for k, _ in obj.tags):
                refs = [nd.ref for nd in obj.nodes]
                for i in hit:
                    ways[i].add(obj.id)
                    nodes[i].update(refs)
        elif obj.is_relation():
            if obj.tags.get("type") != "multipolygon" or not any(k in REL_KEYS for k, _ in obj.tags):
                continue
            members = [m.ref for m in obj.members if m.type == "w"]
            if not any(m in every_touch for m in members):
                continue
            for i in range(n):
                if any(m in touch[i] for m in members):
                    rels[i].add(obj.id)
                    extra[i].update(m for m in members if m not in ways[i])

    # Pass 2: nodes of member ways that lie outside the box
    print("pass 2: multipolygon member ways", flush=True)
    every_extra = set().union(*extra)
    for w in osmium.FileProcessor(pbf, osmium.osm.WAY):
        if w.id in every_extra:
            refs = [nd.ref for nd in w.nodes]
            for i in range(n):
                if w.id in extra[i]:
                    nodes[i].update(refs)

    # Pass 3: write, in the file's order (nodes, ways, relations)
    print("pass 3: writing", flush=True)
    OUT.mkdir(parents=True, exist_ok=True)
    writers = []
    for code, _, _ in places:
        path = OUT / f"{code}.osm.gz"
        path.unlink(missing_ok=True)
        writers.append(osmium.SimpleWriter(str(path)))
    every_node = set().union(*nodes)
    all_ways = [ways[i] | extra[i] for i in range(n)]
    every_kept_way = set().union(*all_ways)
    every_rel = set().union(*rels)
    for obj in osmium.FileProcessor(pbf):
        if obj.is_node():
            if obj.id in every_node:
                for i in range(n):
                    if obj.id in nodes[i]:
                        writers[i].add_node(obj)
        elif obj.is_way():
            if obj.id in every_kept_way:
                for i in range(n):
                    if obj.id in all_ways[i]:
                        writers[i].add_way(obj)
        elif obj.is_relation() and obj.id in every_rel:
            for i in range(n):
                if obj.id in rels[i]:
                    writers[i].add_relation(obj)
    for wr in writers:
        wr.close()

    header = osmium.io.Reader(pbf, osmium.osm.NOTHING).header()
    stamp = header.get("osmosis_replication_timestamp") or datetime.now(timezone.utc).isoformat(timespec="seconds")
    meta = {
        "source": "Geofabrik, " + Path(pbf).name,
        "timestamp": stamp,
        "halfSide": HALF_SIDE,
        "places": {code: (OUT / f"{code}.osm.gz").stat().st_size for code, _, _ in places},
    }
    (OUT / "meta.json").write_text(json.dumps(meta, indent=2) + "\n")
    for code, size in meta["places"].items():
        print(f"{code}: {size / 1e6:.2f} MB")
    print("data as of", stamp)


if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    main(sys.argv[1])
