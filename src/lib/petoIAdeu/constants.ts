/**
 * Every number the petó i adéu simulation uses. The page's assumptions table is rendered from ASSUMPTIONS below,
 * so the page and the code cannot disagree. Times are seconds since midnight.
 */

/** Seconds since midnight for a time of day */
export const at = (h: number, m: number, s = 0) => h * 3600 + m * 60 + s;

/** A time of day as "8:47:30" */
export const formatClock = (t: number) => {
  const s = Math.floor(t + 1e-6);
  return `${Math.floor(s / 3600)}:${String(Math.floor(s / 60) % 60).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
};

/** A time of day as "8:50" */
const formatHm = (t: number) => formatClock(t).slice(0, -3);

/** Children enrolled at Escola Joan Maragall, 2025/26 (116 infantil + 277 primària) */
export const ENROLLED = 393;
/** Share of children already inside through the early-morning service (acollida) */
export const ACOLLIDA_SHARE = 0.15;
/** Children who arrive at 9:00: the first slider's default */
export const DEFAULT_CHILDREN = Math.round(ENROLLED * (1 - ACOLLIDA_SHARE));
/** Share of children who come by car: the second slider's default */
export const DEFAULT_CAR_SHARE = 0.065;
/** Average children dropped per car (1 or 2) */
export const CHILDREN_PER_CAR = 1.3;
/** Average children per walking group (1 or 2) */
export const WALK_GROUP_SIZE = 1.5;
/** Parents per child arriving on foot; parents return after the door opens */
export const PARENTS_PER_WALKING_CHILD = 0.5;
/** Default seconds a car stays stopped to drop off; exposed as a parameter-panel slider. */
export const DWELL_S = 40;
/** Shortest dwell time offered by the parameter-panel slider, in seconds. */
export const DWELL_S_MIN = 20;
/** Longest dwell time offered by the parameter-panel slider, in seconds. */
export const DWELL_S_MAX = 80;
/** Where the drop-off zone ends along the street, in metres: it grows to the left with the number of places */
export const DROP_ZONE_END_M = 96.5;
/** Cars that fit in the drop-off zone at once: the third slider's default */
export const DEFAULT_ZONE_CARS = 3;
/** Fewest and most places the third slider allows */
export const ZONE_CARS_MIN = 2;
export const ZONE_CARS_MAX = 6;
/** Where the school door is along the street, in metres */
export const DOOR_X_M = 60;
/** Length of pavement in front of the door where children wait for it to open, in metres */
export const WAIT_AREA_M = 28;
/** Length of the visible stretch of street, in metres */
export const STREET_LENGTH_M = 120;
/** Width of the school-side pavement, in metres */
export const PAVEMENT_WIDTH_M = 3;
/** Width of the one lane, in metres */
export const LANE_WIDTH_M = 3.5;
/** Width of the opposite pavement, in metres */
export const OPPOSITE_PAVEMENT_WIDTH_M = 2.5;
/** Where the left zebra crossing is along the street (its middle), in metres */
export const CROSSING_LEFT_X_M = 45;
/** Where the right zebra crossing is along the street (its middle), in metres */
export const CROSSING_RIGHT_X_M = 101;
/** Width of a zebra crossing, along the street, in metres */
export const CROSSING_WIDTH_M = 4;
/** Length of a car, in metres */
export const CAR_LENGTH_M = 4.5;
/** Gap a stopped car keeps to the car in front, in metres */
export const CAR_GAP_M = 1.5;
/** A car's speed when the road ahead is clear, in m/s */
export const CAR_SPEED_MS = 4.2;
/** A child's walking speed, in m/s */
export const CHILD_WALK_SPEED_MS = 1.0;
/** Seconds between two children getting out of the same car */
export const CHILD_EXIT_INTERVAL_S = 3;
/** Share of walking groups that come from the left (the rest come from the right) */
export const WALK_FROM_LEFT_SHARE = 0.5;
/** Share of walking groups that come along the opposite pavement and cross at a zebra crossing */
export const WALK_OPPOSITE_SHARE = 0.5;
/** When the school door opens */
export const DOOR_OPEN = at(8, 55);
/** When the school door closes */
export const DOOR_CLOSE = at(9, 5);
/** Earliest arrival of a car: the adult can't get out, so cars come when the door is about to open */
export const CAR_ARRIVAL_EARLIEST = at(8, 53);
/** Most likely arrival of a car */
export const CAR_ARRIVAL_PEAK = at(8, 58);
/** Latest arrival of a car: a family that would come later parks and walks the child in instead */
export const CAR_ARRIVAL_LATEST = at(9, 3);
/** Earliest arrival on foot: children with an adult or older siblings can come early and wait at the door */
export const WALK_ARRIVAL_EARLIEST = at(8, 52);
/** Most likely arrival on foot */
export const WALK_ARRIVAL_PEAK = at(8, 57);
/** Latest arrival on foot */
export const WALK_ARRIVAL_LATEST = at(9, 5);
/** When the simulation starts: when the first family is due, on foot or by car */
export const SIM_START = Math.min(WALK_ARRIVAL_EARLIEST, CAR_ARRIVAL_EARLIEST);
/** When the simulation stops: after the door closes and the latest walking parents have returned */
export const SIM_END = DOOR_CLOSE + STREET_LENGTH_M / CHILD_WALK_SPEED_MS;
/** One simulation step, in simulated seconds */
export const DT_S = 0.1;
/** Default cars per hour driving through the street that have nothing to do with the school. */
export const THROUGH_PER_HOUR = 100;
/** Fewest through cars per hour offered by the parameter-panel slider. */
export const THROUGH_PER_HOUR_MIN = 0;
/** Most through cars per hour offered by the parameter-panel slider. */
export const THROUGH_PER_HOUR_MAX = 200;
/** Seed of the pseudo-random numbers: same sliders, same run */
export const SEED = 1;

/** Length of a drop-off zone for `cars` cars, with the gap between them, in metres */
export const zoneLength = (cars: number) => cars * CAR_LENGTH_M + (cars - 1) * CAR_GAP_M;

/** Where a drop-off zone for `cars` cars starts along the street, in metres */
export const zoneStart = (cars: number) => DROP_ZONE_END_M - zoneLength(cars);

/** Cars per minute a drop-off zone for `cars` cars can serve, if they all stop at once */
export const zoneCapacityPerMin = (cars: number, dwellS = DWELL_S) => (cars * 60) / dwellS;

/** One row of the assumptions table */
export type Assumption = {
  name: string;
  label: string;
  value: string;
  explanation: string;
  source: string;
  /** A guess, not a measurement */
  guess: boolean;
  /** A live control rendered in the folded parameter table, rather than a static value */
  control?: "zoneCars" | "dwellS" | "throughPerHour";
};

/** A number in Catalan ("1,3") */
const num = (n: number) => n.toLocaleString("ca", { maximumFractionDigits: 2 });
/** A share in Catalan ("6,5 %") */
const pct = (n: number) => `${num(n * 100)} %`;

const ENROLLED_SOURCE =
  "Departament d'Educació, «Alumnes matriculats per ensenyament i unitats dels centres docents», dades obertes a analisi.transparenciacatalunya.cat (conjunt xvme-26kg), curs 2025/26, centre 08038260.";

/**
 * The full model catalogue, in Catalan. Defaults for the top-level sliders and geometry/implementation details stay
 * here as code documentation; the page renders only the selected public rows and live controls below.
 */
export const ASSUMPTIONS: Assumption[] = [
  {
    name: "ENROLLED",
    label: "Alumnes de l'escola",
    value: `${ENROLLED} infants`,
    explanation: "Escola Joan Maragall: 116 a infantil (I3–I5) i 277 a primària.",
    source: ENROLLED_SOURCE,
    guess: false,
  },
  {
    name: "ACOLLIDA_SHARE",
    label: "Infants que ja són a l'acollida",
    value: pct(ACOLLIDA_SHARE),
    explanation: "Entren abans, pel servei d'acollida matinal, i no arriben a les 9:00.",
    source: "Suposició, per confirmar amb l'AFA.",
    guess: true,
  },
  {
    name: "DEFAULT_CHILDREN",
    label: "Infants que arriben a les 9:00",
    value: `${DEFAULT_CHILDREN} infants`,
    explanation: "Alumnes de l'escola menys els de l'acollida. És el valor inicial del primer control.",
    source: "Calculat a partir de les dues files anteriors.",
    guess: false,
  },
  {
    name: "DEFAULT_CAR_SHARE",
    label: "Famílies que venen en cotxe",
    value: pct(DEFAULT_CAR_SHARE),
    explanation:
      "Van respondre «Cotxe». Un altre 0,7 % va respondre «mig a peu, mig en cotxe»: aquí compta com a peu. És el valor inicial del segon control.",
    source: "Ajuntament de Sant Cugat, enquesta de Camins escolars d'aquesta escola (2024, 124 respostes).",
    guess: false,
  },
  {
    name: "CHILDREN_PER_CAR",
    label: "Infants per cotxe",
    value: num(CHILDREN_PER_CAR),
    explanation: "Mitjana d'infants que baixen de cada cotxe (germans): cada cotxe en porta 1 o 2.",
    source: "Suposició.",
    guess: true,
  },
  {
    name: "WALK_GROUP_SIZE",
    label: "Infants per grup a peu",
    value: num(WALK_GROUP_SIZE),
    explanation: "Germans o amics que arriben junts amb un adult. Només canvia com s'agrupen els punts.",
    source: "Suposició.",
    guess: true,
  },
  {
    name: "PARENTS_PER_WALKING_CHILD",
    label: "Adults per infant que arriba a peu",
    value: num(PARENTS_PER_WALKING_CHILD),
    explanation:
      "Per cada dos infants que arriben a peu, suposem un adult que els acompanya i després torna pel mateix camí.",
    source: "Suposició.",
    guess: true,
  },
  {
    name: "DWELL_S",
    label: "Temps aturat per deixar els infants",
    value: `${DWELL_S} s`,
    explanation: "Igual per a tots els cotxes. Suposa una zona sense personal i famílies àgils.",
    source:
      "Draper (2023, Nova Zelanda): de 36 a 46 s de mitjana. Solutiva (2026, Xile): 33 s amb personal que gestiona la zona, 80 s sense.",
    guess: false,
    control: "dwellS",
  },
  {
    name: "DEFAULT_ZONE_CARS, DROP_ZONE_END_M",
    label: "Zona de petó i adéu",
    value: `${DEFAULT_ZONE_CARS} cotxes (${num(zoneLength(DEFAULT_ZONE_CARS))} m), fins a ${num(DROP_ZONE_END_M)} m`,
    explanation: `Valor inicial del tercer control, que va de ${ZONE_CARS_MIN} a ${ZONE_CARS_MAX} cotxes. La zona acaba sempre al mateix lloc, abans del pas de la dreta, i s'allarga cap a l'esquerra: ${num(CAR_LENGTH_M)} m per cotxe i ${num(CAR_GAP_M)} m entre cotxes. Caldrà posar-hi la llargada real quan triem el carrer.`,
    source: "Suposició.",
    guess: true,
    control: "zoneCars",
  },
  {
    name: "DOOR_X_M",
    label: "Porta de l'escola",
    value: `a ${DOOR_X_M} m`,
    explanation: "La porta queda abans de la zona: els infants que baixen del cotxe hi tornen a peu per la vorera.",
    source: "Suposició.",
    guess: true,
  },
  {
    name: "WAIT_AREA_M",
    label: "Espai d'espera davant la porta",
    value: `${WAIT_AREA_M} m de vorera`,
    explanation: "Qui arriba abans que obri la porta s'hi espera, escampat per tota l'amplada de la vorera.",
    source: "Suposició.",
    guess: true,
  },
  {
    name: "STREET_LENGTH_M",
    label: "Tram de carrer",
    value: `${STREET_LENGTH_M} m`,
    explanation: "El tros de carrer que es veu, d'un sol carril i sentit únic. No s'hi pot aparcar ni avançar.",
    source: "Suposició.",
    guess: true,
  },
  {
    name: "PAVEMENT_WIDTH_M / LANE_WIDTH_M / OPPOSITE_PAVEMENT_WIDTH_M",
    label: "Amplada de voreres i carril",
    value: `${num(PAVEMENT_WIDTH_M)} m, ${num(LANE_WIDTH_M)} m i ${num(OPPOSITE_PAVEMENT_WIDTH_M)} m`,
    explanation: "Els infants que baixen del cotxe travessen la vorera fins al mig abans d'anar cap a la porta.",
    source: "Suposició.",
    guess: true,
  },
  {
    name: "CAR_LENGTH_M, CAR_GAP_M",
    label: "Llargada d'un cotxe i distància a la cua",
    value: `${num(CAR_LENGTH_M)} m i ${num(CAR_GAP_M)} m`,
    explanation: "Un cotxe normal, i l'espai que deixa amb el de davant quan està aturat.",
    source: "Suposició.",
    guess: true,
  },
  {
    name: "CAR_SPEED_MS",
    label: "Velocitat dels cotxes",
    value: `${num(CAR_SPEED_MS)} m/s (≈ ${Math.round(CAR_SPEED_MS * 3.6)} km/h)`,
    explanation: "Velocitat en un carrer escolar curt, quan no tenen ningú al davant.",
    source: "Suposició.",
    guess: true,
  },
  {
    name: "CHILD_WALK_SPEED_MS",
    label: "Velocitat d'un infant a peu",
    value: `${num(CHILD_WALK_SPEED_MS)} m/s`,
    explanation: "El pas d'un infant.",
    source: "Suposició.",
    guess: true,
  },
  {
    name: "CHILD_EXIT_INTERVAL_S",
    label: "Temps entre infants que baixen",
    value: `${CHILD_EXIT_INTERVAL_S} s`,
    explanation: "Entre dos infants que baixen del mateix cotxe.",
    source: "Suposició.",
    guess: true,
  },
  {
    name: "WALK_FROM_LEFT_SHARE / WALK_OPPOSITE_SHARE",
    label: "D'on venen els infants a peu",
    value: `${pct(WALK_FROM_LEFT_SHARE)} per l'esquerra · ${pct(WALK_OPPOSITE_SHARE)} per la vorera de davant`,
    explanation:
      "Quatre orígens: cada extrem de la vorera de l'escola i cada extrem de la vorera de davant. Els de la vorera de davant travessen pel pas de vianants del seu costat.",
    source: "Suposició.",
    guess: true,
  },
  {
    name: "CROSSING_LEFT_X_M / CROSSING_RIGHT_X_M, CROSSING_WIDTH_M",
    label: "Passos de vianants",
    value: `a ${CROSSING_LEFT_X_M} m i a ${CROSSING_RIGHT_X_M} m, de ${num(CROSSING_WIDTH_M)} m`,
    explanation:
      "Els cotxes s'aturen abans del pas si hi ha algú travessant o a punt de fer-ho. Cap cotxe no s'atura a sobre d'un pas: només hi entra si a l'altra banda té lloc per sortir-ne del tot.",
    source: "Suposició.",
    guess: true,
  },
  {
    name: "DOOR_OPEN / DOOR_CLOSE",
    label: "Porta oberta",
    value: `de ${formatHm(DOOR_OPEN)} a ${formatHm(DOOR_CLOSE)}`,
    explanation:
      "Qui arriba abans espera a la porta. Després de tancar s'ha d'entrar per consergeria i el petó i adéu ja no té sentit; el dibuix continua una mica més perquè els adults que han acompanyat a peu puguin tornar.",
    source: "Horari d'entrada de l'escola.",
    guess: false,
  },
  {
    name: "CAR_ARRIVAL_EARLIEST / PEAK / LATEST",
    label: "Hores d'arribada en cotxe",
    value: `${formatHm(CAR_ARRIVAL_EARLIEST)} / ${formatHm(CAR_ARRIVAL_PEAK)} / ${formatHm(CAR_ARRIVAL_LATEST)}`,
    explanation:
      "Al petó i adéu l'adult no pot baixar del cotxe, així que l'infant no pot esperar sol: els cotxes arriben quan la porta és a punt d'obrir-se o oberta. Cap família no preveu arribar més tard de l'última hora: si no, aparca i acompanya l'infant a peu, i no passa pel petó i adéu. Cada cotxe arriba entre la primera i l'última hora, amb més probabilitat com més a prop de l'hora punta (distribució triangular).",
    source: "Suposició.",
    guess: true,
  },
  {
    name: "WALK_ARRIVAL_EARLIEST / PEAK / LATEST",
    label: "Hores d'arribada a peu",
    value: `${formatHm(WALK_ARRIVAL_EARLIEST)} / ${formatHm(WALK_ARRIVAL_PEAK)} / ${formatHm(WALK_ARRIVAL_LATEST)}`,
    explanation:
      "La majoria miren d'arribar entre les 8:55 i les 9:05 (aquí, uns 6 de cada 7, i 6 de cada 10 entre les 8:55 i les 9:00). Alguns, amb un adult o amb germans grans, arriben abans i s'esperen a la porta. Mateixa distribució triangular.",
    source: "Suposició.",
    guess: true,
  },
  {
    name: "THROUGH_PER_HOUR",
    label: "Cotxes de pas",
    value: `${THROUGH_PER_HOUR} per hora`,
    explanation:
      "Cotxes que passen pel carrer i no van a l'escola. Arriben a l'atzar, a un ritme constant, i no s'aturen al petó i adéu, però com que no poden avançar queden encallats a la mateixa cua.",
    source: "Suposició.",
    guess: true,
    control: "throughPerHour",
  },
  {
    name: "SIM_START / SIM_END",
    label: "Temps simulat",
    value: `${formatHm(SIM_START)} – ${formatHm(SIM_END)}`,
    explanation:
      "El tros de matí que es simula, i cada quant es mou tot. S'acaba quan tanca la porta: qui encara no ha entrat ho haurà de fer per consergeria.",
    source: "Elecció del model.",
    guess: false,
  },
  {
    name: "SEED",
    label: "Llavor dels nombres aleatoris",
    value: String(SEED),
    explanation: "Amb els mateixos valors als controls, la simulació és sempre igual.",
    source: "Elecció del model.",
    guess: false,
  },
];

/** Static assumptions shown in the public parameter table; geometry and implementation details stay code-only. */
const PUBLIC_ASSUMPTION_NAMES = new Set([
  "CHILDREN_PER_CAR",
  "PARENTS_PER_WALKING_CHILD",
  "DOOR_OPEN / DOOR_CLOSE",
  "CAR_ARRIVAL_EARLIEST / PEAK / LATEST",
  "WALK_ARRIVAL_EARLIEST / PEAK / LATEST",
  "SIM_START / SIM_END",
]);

/** The live sliders shown in the public parameter table, in the order readers see them. */
const CONTROL_ASSUMPTION_NAMES = ["DEFAULT_ZONE_CARS, DROP_ZONE_END_M", "DWELL_S", "THROUGH_PER_HOUR"];

/** The live sliders shown in the public parameter table. */
export const CONTROL_ASSUMPTIONS = CONTROL_ASSUMPTION_NAMES.flatMap((name) =>
  ASSUMPTIONS.filter((a) => a.name === name),
);

/** The static rows shown in the public parameter table. */
export const PUBLIC_ASSUMPTIONS = ASSUMPTIONS.filter((a) => PUBLIC_ASSUMPTION_NAMES.has(a.name));
