import type { Category } from "src/lib/categories";
import type { Tags } from "src/lib/classify";

/**
 * # The street taxonomy
 *
 * The Revolta Escolar wants two things from the streets around schools:
 * fewer cars, and cars that actually go slower (because the street makes
 * them, not because a sign asks them to). So every street is placed on two
 * axes:
 *
 *   CARS    C0 no cars · C1 residents only · C2 no through traffic · C3 through traffic
 *   SPEED   V0 walking pace · V1 calmed · V2 nothing slows cars down
 *
 * and the colour of its carriageway follows from the pair (STREET_COLOUR).
 *
 * Everything here is data, read in three places:
 *   - classify.ts colours each carriageway lane with it
 *   - the mapping guide (guia.html) prints its tables from it, so the guide
 *     and the map can't disagree
 *   - one day, progress indicators: share of street length per level
 *
 * ## The rule language
 *
 * An axis is a list of rules; the **first rule that matches** gives the level,
 * and `otherwise` covers the rest. A rule matches when all its parts hold:
 *
 *   way:   tags on the street itself         { highway: "pedestrian" }
 *   node:  tags on any point along it        { traffic_calming: ["table", "hump"] }
 *   motor: who may drive in, read from the most specific of
 *          motor_vehicle, vehicle, access   ["destination", "permit"]
 *
 * A tag test is one value, a list of values (any of them), or `{ max }` for
 * numbers such as widths in metres.
 */

/**
 * Version of the rules that turn OSM into numbers: this taxonomy, and
 * anything else in src/lib that changes the stats (classify, compose…).
 * Bump it whenever a change should change the numbers. Every row of the
 * monthly stats log (data/stats.json) records the version that computed it,
 * and `pnpm data compute` recomputes the rows of older versions from the
 * inputs kept in data/inputs/.
 */
export const TAXONOMY_VERSION = 3;

/** One tag test: a value, any of several values, a number at most `max`, or "*" for any value */
export type TagTest = string | readonly string[] | { max: number };
export type Match = Readonly<Record<string, TagTest>>;

export type Rule<L extends string> = { level: L; way?: Match; node?: Match; motor?: readonly string[] };
export type Level<L extends string> = { id: L; name: string; onTheGround: string };
export type Axis<L extends string> = {
  name: string;
  question: string;
  levels: readonly Level<L>[];
  rules: readonly Rule<L>[];
  otherwise: L;
};

/** A street as the rules see it: its own tags and the tags of the points along it */
export type Street = { tags: Tags; nodes: readonly Tags[] };

// ## Axis 1: how many cars can be there

export type CarLevel = "C0" | "C1" | "C2" | "C3";

export const CARS: Axis<CarLevel> = {
  name: "Cotxes",
  question: "Quants cotxes hi poden passar?",
  levels: [
    {
      id: "C0",
      name: "Sense cotxes",
      onTheGround: "Zona de vianants on no entra cap cotxe, o carrer tancat als vehicles",
    },
    {
      id: "C1",
      name: "Només veïns",
      onTheGround: "Zona de vianants o carrer «excepte veïns»: accés a aparcaments o guals, targeta o pilona mòbil",
    },
    { id: "C2", name: "Sense trànsit de pas", onTheGround: "Carrer sense sortida, o tallat per a cotxes amb pilones" },
    { id: "C3", name: "Trànsit de pas", onTheGround: "Carrer normal" },
  ],
  rules: [
    // Closed to motor vehicles, whatever kind of street it is
    { level: "C0", motor: ["no"] },
    // Residents, permit holders and deliveries only. Checked before
    // pedestrian streets, so a pedestrian street residents drive into is C1
    { level: "C1", motor: ["destination", "permit", "delivery"] },
    // `private` on a living street means residents with a permit. On other
    // streets it mostly marks private drives, which stay car space
    { level: "C1", way: { highway: "living_street" }, motor: ["private"] },
    // Pedestrian streets: no motor vehicles unless tagged otherwise above
    { level: "C0", way: { highway: "pedestrian" } },
    // A bollard or planter on the street, or a dead end: cars come in, but don't pass through
    { level: "C2", node: { barrier: ["bollard", "planter", "block"] } },
    { level: "C2", way: { noexit: "yes" } },
    { level: "C2", node: { noexit: "yes" } },
  ],
  otherwise: "C3",
};

// ## Axis 2: how fast cars can actually go
//
// The speed limit is never read: only what the street's design does to a
// driver. A single-level street (pedestrian or living street) counts as
// walking pace by itself, without obstacles mapped on it: on the ground these
// streets are slow, and what goes wrong there (parked cars) is enforcement,
// not design (decided 2026-11-29).
//
// Time-limited restrictions (motor_vehicle:conditional, e.g. closed at school
// entry times) are not read: such a street counts as it is the rest of the day
// (decided 2026-11-29, for now).

export type SpeedLevel = "V0" | "V1" | "V2";

/** traffic_calming values that physically slow cars down, with what they are called on the ground */
export const CALMING_NAMES: Readonly<Record<string, string>> = {
  table: "Plataforma o pas de vianants elevat (al pas: highway=crossing + traffic_calming=table)",
  hump: "Ressalt (lloms)",
  bump: "Ressalt curt",
  cushion: "Coixí berlinès (ressalt amb buits per als autobusos)",
  chicane: "Jardineres o orelles alternes que fan fer ziga-zaga",
  choker: "Estrenyiment del carril",
};
const CALMING = Object.keys(CALMING_NAMES);

export const SPEED: Axis<SpeedLevel> = {
  name: "Velocitat",
  question: "A quina velocitat es pot anar de debò?",
  levels: [
    {
      id: "V0",
      name: "Pas de persona",
      onTheGround: "Plataforma única: carrer de vianants o de prioritat per a vianants",
    },
    {
      id: "V1",
      name: "Calmat",
      onTheGround: "Pas elevat, ressalt, coixí berlinès, estrenyiment, jardineres alternes o calçada estreta",
    },
    { id: "V2", name: "Res no frena", onTheGround: "Carrer recte i ample, sense elements" },
  ],
  rules: [
    { level: "V0", way: { highway: ["living_street", "pedestrian"] } },
    // Calming as a point on the street (a raised crossing is a crossing with traffic_calming=table)
    { level: "V1", node: { traffic_calming: CALMING } },
    // Calming along a stretch of street
    { level: "V1", way: { traffic_calming: CALMING } },
    // A carriageway of 3 m or less, kerb to kerb
    { level: "V1", way: { "width:carriageway": { max: 3 } } },
  ],
  otherwise: "V2",
};

// ## The carriageway's colour
//
// Who the road surface belongs to, from the two levels. Residents-only
// streets are people's: the cars there are guests. A street open to all cars
// is shared only if its design keeps them at walking pace; otherwise it is
// car space, whatever the sign says.

export const STREET_COLOUR: Readonly<Record<CarLevel, Readonly<Record<SpeedLevel, Category>>>> = {
  C0: { V0: "yellow", V1: "yellow", V2: "yellow" },
  C1: { V0: "yellow", V1: "yellow", V2: "yellow" },
  C2: { V0: "shared", V1: "red", V2: "red" },
  C3: { V0: "shared", V1: "red", V2: "red" },
};

// # The open-ground taxonomy
//
// Ground that isn't street (squares, parks, playgrounds, lawns, fields) is
// asked two other questions: can people get in and stay, and is the ground
// alive? From them come the two things we measure: civic space for walking
// and being there (A0–A1, any ground), and accessible living green (A0–A1
// on T0).
//
//   ACCESS   A0 open · A1 with opening hours · A2 only to look at · A3 private
//   GROUND   T0 living ground · T1 hard ground
//
// Only areas that are open ground (OPEN_GROUND) are placed on these axes.
// Buildings, car parks and street areas are decided in classify.ts.

/** Living ground as `leisure=*`: parks and gardens */
const LIVING_LEISURE = ["park", "garden", "nature_reserve", "dog_park"];

/** Living ground as `landuse=*`: anything that grows, farmed or not */
const LIVING_LANDUSE = [
  "grass",
  "forest",
  "meadow",
  "recreation_ground",
  "village_green",
  "allotments",
  "orchard",
  "vineyard",
  "farmland",
  "flowerbed",
];

/** Living ground as `natural=*` */
const LIVING_NATURAL = ["wood", "scrub", "grassland", "heath", "tree_row"];

/** The areas placed on the open-ground axes: any one of these matches */
export const OPEN_GROUND: readonly Match[] = [
  { place: "square" },
  { railway: "platform" },
  { leisure: [...LIVING_LEISURE, "playground", "pitch", "schoolyard", "track", "sports_centre"] },
  { landuse: LIVING_LANDUSE },
  { natural: LIVING_NATURAL },
];

// ## Axis A: can people get in and stay

export type AccessLevel = "A0" | "A1" | "A2" | "A3";

export const ACCESS: Axis<AccessLevel> = {
  name: "Accés",
  question: "Hi pot entrar i estar-s'hi tothom?",
  levels: [
    { id: "A0", name: "Obert", onTheGround: "Plaça, parc o bosc on es pot entrar a qualsevol hora" },
    { id: "A1", name: "Amb horari", onTheGround: "Parc tancat amb tanca i horari, o pati d'escola obert fora d'hores" },
    {
      id: "A2",
      name: "Només per mirar",
      onTheGround: "Centre d'una rotonda, mitjana o gespa tancada: públic, però no s'hi pot entrar",
    },
    { id: "A3", name: "Privat", onTheGround: "Jardí o pati privat, pati d'escola tancat, camp de conreu" },
  ],
  rules: [
    { level: "A3", way: { access: ["private", "customers"] } },
    { level: "A2", way: { access: "no" } },
    { level: "A1", way: { opening_hours: "*" } },
    { level: "A0", way: { access: ["yes", "permissive"] } },
    // Closed to the public unless tagged open above
    { level: "A3", way: { leisure: "schoolyard" } },
    { level: "A3", way: { landuse: ["farmland", "orchard", "vineyard", "allotments"] } },
  ],
  otherwise: "A0",
};

// ## Axis T: is the ground alive

export type GroundLevel = "T0" | "T1";

export const GROUND: Axis<GroundLevel> = {
  name: "Terra",
  question: "El terra és viu?",
  levels: [
    { id: "T0", name: "Terra viva", onTheGround: "Gespa, terra, sorra, bosc o matolls: hi creix alguna cosa" },
    {
      id: "T1",
      name: "Superfície dura",
      onTheGround: "Paviment, asfalt, sauló compactat, cautxú o gespa artificial",
    },
  ],
  rules: [
    {
      level: "T1",
      way: {
        surface: [
          "paved",
          "asphalt",
          "concrete",
          "concrete:plates",
          "paving_stones",
          "sett",
          "compacted",
          "fine_gravel",
          "gravel",
          "rubber",
          "tartan",
          "acrylic",
          "artificial_turf",
          "wood",
        ],
      },
    },
    { level: "T0", way: { surface: ["unpaved", "grass", "dirt", "earth", "ground", "sand", "mud", "woodchips"] } },
    { level: "T0", way: { leisure: LIVING_LEISURE } },
    { level: "T0", way: { landuse: LIVING_LANDUSE } },
    { level: "T0", way: { natural: LIVING_NATURAL } },
  ],
  otherwise: "T1",
};

// ## The open ground's colour
//
// Ground people can get into is theirs: green where it is alive, yellow
// where it is hard. Ground nobody can get into is closed (light gray),
// whatever grows on it: a roundabout's lawn is not a park.

export const OPEN_GROUND_COLOUR: Readonly<Record<AccessLevel, Readonly<Record<GroundLevel, Category>>>> = {
  A0: { T0: "green", T1: "yellow" },
  A1: { T0: "green", T1: "yellow" },
  A2: { T0: "closed", T1: "closed" },
  A3: { T0: "closed", T1: "closed" },
};

// ## The interpreter

/** Who may drive in: the most specific of motor_vehicle, vehicle and access */
function motorAccess(tags: Tags): string | undefined {
  return tags.motor_vehicle ?? tags.vehicle ?? tags.access;
}

/** True when a tag value passes a tag test */
function passes(value: string | undefined, test: TagTest): boolean {
  if (value === undefined) return false;
  if (test === "*") return true;
  if (typeof test === "string") return value === test;
  if ("max" in test) return Number.parseFloat(value) <= test.max;
  return test.includes(value);
}

/** True when every test in the match passes on these tags */
function matches(tags: Tags, match: Match): boolean {
  return Object.entries(match).every(([key, test]) => passes(tags[key], test));
}

/** True when all parts of a rule hold for the street */
function applies<L extends string>(rule: Rule<L>, street: Street): boolean {
  if (rule.way && !matches(street.tags, rule.way)) return false;
  if (rule.node && !street.nodes.some((n) => matches(n, rule.node!))) return false;
  if (rule.motor && !passes(motorAccess(street.tags), rule.motor)) return false;
  return true;
}

/** The level of a street on an axis: the first rule that applies, or `otherwise` */
export function levelOn<L extends string>(axis: Axis<L>, street: Street): L {
  return axis.rules.find((r) => applies(r, street))?.level ?? axis.otherwise;
}

/** The street's level on the cars axis */
export const carLevel = (street: Street) => levelOn(CARS, street);

/** The street's level on the speed axis */
export const speedLevel = (street: Street) => levelOn(SPEED, street);

/** The colour of a carriageway with these levels */
export const streetColour = (cars: CarLevel, speed: SpeedLevel): Category => STREET_COLOUR[cars][speed];

/** The colour of a street's carriageway, straight from its tags */
export const carriagewayColour = (street: Street): Category => streetColour(carLevel(street), speedLevel(street));

/** True when an area is open ground, to be placed on the access and ground axes */
export const isOpenGround = (tags: Tags): boolean => OPEN_GROUND.some((m) => matches(tags, m));

/** The colour of an open-ground area, straight from its tags */
export function openGroundColour(tags: Tags): Category {
  const area = { tags, nodes: [] };
  return OPEN_GROUND_COLOUR[levelOn(ACCESS, area)][levelOn(GROUND, area)];
}

// ## Spelling rules out for people (the guide's tables)

/** One tag test as a mapper would write it: `k=v`, `k=a|b`, `k ≤ 3`, `k=*` */
function describeTest(key: string, test: TagTest): string {
  if (typeof test === "string") return `${key}=${test}`;
  if ("max" in test) return `${key} ≤ ${test.max}`;
  return `${key}=${test.join("|")}`;
}

/** A rule as the OSM tags a mapper would write, in Catalan */
export function describeRule<L extends string>(rule: Rule<L>): string {
  const parts: string[] = [];
  if (rule.way)
    parts.push(
      Object.entries(rule.way)
        .map(([k, t]) => describeTest(k, t))
        .join(" + "),
    );
  if (rule.node)
    parts.push(
      `un punt del carrer amb ${Object.entries(rule.node)
        .map(([k, t]) => describeTest(k, t))
        .join(" + ")}`,
    );
  if (rule.motor) parts.push(describeTest("motor_vehicle", rule.motor));
  return parts.join(" + ");
}
