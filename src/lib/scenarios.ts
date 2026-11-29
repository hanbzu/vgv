import type { Tags } from "src/lib/classify";

/**
 * # Scenarios: now, committed, requested
 *
 * Each school page can show three maps:
 *
 *   ara         the streets as OSM has them today
 *   compromis   today's OSM with the Ajuntament's commitments applied
 *   demanem     the commitments plus what the Revolta Escolar asks for
 *
 * A commitment or a request is a **change of OSM tags on a street**, kept in
 * data/canvis.json: on the OSM ways listed in `vies` (a stretch), or on every
 * way named `carrer` when there is no list (the whole street). A scenario is today's OSM with its changes
 * applied, run through the same pipeline, so every axis (cars, speed, space
 * for people) comes out of the same rules as today's map.
 *
 * A change is **done** when OSM already has those tags on every way of that
 * street: nothing to apply, the street has changed for real.
 *
 * ## When OSM moves under a stretch
 *
 * Way ids are precise but fragile: whoever edits OSM may cut a way in two (one
 * half keeps the id), join two ways, or delete one. So the first time a way id
 * is used, its two end points are written down (data/canvis.lock.json), and
 * from then on any of these is a **problem**, which stops `pnpm data compute`:
 *
 *   - the id is no longer in OSM
 *   - the way is not a street named `carrer` (a mistyped id)
 *   - its end points moved (it was cut or joined)
 */

export type ScenarioId = "ara" | "compromis" | "demanem";

export const SCENARIOS: readonly { id: ScenarioId; name: string }[] = [
  { id: "ara", name: "Ara" },
  { id: "compromis", name: "Compromís" },
  { id: "demanem", name: "Demanem" },
];

/** Who stands behind a change: the council's commitment, or our request */
export type Who = "ajuntament" | "revolta";

/** One record of data/canvis.json */
export type Change = {
  /** School code, as in data/schools.json */
  escola: string;
  qui: Who;
  /** The street's OSM `name`; without `vies`, every way with that name changes */
  carrer: string;
  /** OSM way ids of the stretch that changes (from openstreetmap.org/way/<id>) */
  vies?: number[];
  /** OSM tags to set; null removes the tag */
  canvis: Record<string, string | null>;
  /** Where the commitment was made, or who asks for it */
  font: string;
  /** When it is due, YYYY or YYYY-MM */
  termini?: string;
  nota?: string;
};

/** A change as applied to one month's OSM */
export type ChangeStatus = Change & {
  /** Ways changed */
  ways: number;
  done: boolean;
  /** What doesn't match OSM any more (see "When OSM moves under a stretch") */
  problems: string[];
};

/** The first and last point of each way, by way id: data/canvis.lock.json */
export type WayEnds = Record<string, [string, string]>;

/** The changes behind a scenario for a school, in the order they apply (later ones win) */
export function changesFor<C extends Change>(all: readonly C[], school: string, scenario: ScenarioId): C[] {
  const who: Who[] =
    scenario === "compromis" ? ["ajuntament"] : scenario === "demanem" ? ["ajuntament", "revolta"] : [];
  return who.flatMap((w) => all.filter((c) => c.escola === school && c.qui === w));
}

/** Whether the tags already say what the change asks */
const hasChanges = (tags: Tags, canvis: Change["canvis"]) =>
  Object.entries(canvis).every(([k, v]) => (v === null ? !(k in tags) : tags[k] === v));

/**
 * Applies changes to OSM XML. Returns the new XML, how each change went, and
 * the end points of every way id used, `known` plus the ones seen first now.
 */
export function applyChanges(
  xml: string,
  changes: readonly Change[],
  known: WayEnds = {},
): { xml: string; status: ChangeStatus[]; ends: WayEnds } {
  const doc = new DOMParser().parseFromString(xml, "application/xml");
  const ways = Array.from(doc.getElementsByTagName("way")).map((el) => {
    const tagEls = new Map(Array.from(el.getElementsByTagName("tag")).map((t) => [t.getAttribute("k")!, t]));
    // Today's tags, kept apart so `done` never sees an earlier change's edits
    const today: Tags = Object.fromEntries([...tagEls].map(([k, t]) => [k, t.getAttribute("v")!]));
    const nds = el.getElementsByTagName("nd");
    const ends: [string, string] = [nds[0]?.getAttribute("ref") ?? "", nds[nds.length - 1]?.getAttribute("ref") ?? ""];
    return { el, tagEls, today, id: el.getAttribute("id")!, ends };
  });
  const byId = new Map(ways.map((w) => [w.id, w]));
  const ends: WayEnds = { ...known };

  const status = changes.map((change): ChangeStatus => {
    const isStreet = (w: (typeof ways)[number]) => w.today.name === change.carrer && "highway" in w.today;
    const problems: string[] = [];
    let hits = ways.filter(isStreet);
    if (change.vies) {
      hits = [];
      for (const id of change.vies.map(String)) {
        const w = byId.get(id);
        const was = ends[id];
        if (!w) problems.push(`la via ${id} ja no és a OSM`);
        else if (!isStreet(w)) problems.push(`la via ${id} no és cap tram de «${change.carrer}»`);
        else if (was && (was[0] !== w.ends[0] || was[1] !== w.ends[1]))
          problems.push(`la via ${id} s'ha tallat o allargat a OSM`);
        else {
          ends[id] = w.ends;
          hits.push(w);
        }
      }
    } else if (!hits.length) problems.push(`no hi ha cap carrer «${change.carrer}» a OSM`);
    const done = hits.length > 0 && hits.every((w) => hasChanges(w.today, change.canvis));
    for (const w of hits)
      for (const [k, v] of Object.entries(change.canvis)) {
        const old = w.tagEls.get(k);
        if (v === null) {
          old?.remove();
          w.tagEls.delete(k);
        } else if (old) old.setAttribute("v", v);
        else {
          const tag = doc.createElement("tag");
          tag.setAttribute("k", k);
          tag.setAttribute("v", v);
          w.el.appendChild(tag);
          w.tagEls.set(k, tag);
        }
      }
    return { ...change, ways: hits.length, done: done && !problems.length, problems };
  });
  return { xml: new XMLSerializer().serializeToString(doc), status, ends };
}

/** The scenarios one school has a map for: today always, the others only when some change is behind them */
export function availableScenarios(schoolChanges: readonly Change[]): ScenarioId[] {
  const council = schoolChanges.some((c) => c.qui === "ajuntament");
  return SCENARIOS.map((s) => s.id).filter(
    (id) => id === "ara" || (id === "compromis" ? council : schoolChanges.length > 0),
  );
}
