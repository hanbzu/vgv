import { makeArrivals, type CarArrival, type ParentArrival, type WalkerArrival } from "./arrivals";
import { mulberry32 } from "./random";
import {
  CAR_GAP_M,
  CAR_LENGTH_M,
  CAR_SPEED_MS,
  CHILD_EXIT_INTERVAL_S,
  CHILD_WALK_SPEED_MS,
  CROSSING_LEFT_X_M,
  CROSSING_RIGHT_X_M,
  CROSSING_WIDTH_M,
  DOOR_OPEN,
  DOOR_X_M,
  DEFAULT_ZONE_CARS,
  DROP_ZONE_END_M,
  DWELL_S,
  LANE_WIDTH_M,
  OPPOSITE_PAVEMENT_WIDTH_M,
  PAVEMENT_WIDTH_M,
  SIM_START,
  STREET_LENGTH_M,
  THROUGH_PER_HOUR,
  WAIT_AREA_M,
  zoneStart,
} from "./constants";

/** Below this, a distance or a time counts as zero (floating-point slack) */
const EPS = 1e-6;

/**
 * A car on the street. x is its front, in metres from the left edge; it covers [x − CAR_LENGTH_M, x].
 * toDrop: hasn't dropped its children yet · dropping: stopped in the zone · leaving: done (or driving through).
 */
export type Car = {
  id: number;
  arrival: number;
  x: number;
  phase: "toDrop" | "dropping" | "leaving";
  /** Driving through, not going to the school: never stops in the zone */
  through: boolean;
  /** Moved in the last step */
  moving: boolean;
  /** Children still in the car */
  children: number;
  /** Seconds of the stop still to go */
  dwellLeft: number;
  /** Seconds until the next child gets out */
  nextExit: number;
  /** Times it started dropping off (must end at 1) */
  stops: number;
};

/**
 * A person walking to or from the door. y is metres from the school front (the door is at y = 0, the kerb at
 * PAVEMENT_WIDTH_M, the far kerb at PAVEMENT_WIDTH_M + LANE_WIDTH_M). path is the points still to walk to: maybe a
 * zebra crossing, then a waiting spot in front of the door, then the door.
 */
export type Dot = {
  id: number;
  kind: "child" | "parent";
  fromCar: boolean;
  x: number;
  y: number;
  path: [number, number][];
  /** The route back to the starting edge, for a parent after the door opens */
  returnPath: [number, number][] | null;
  /** A parent has reached the door and is walking back */
  returning: boolean;
  /** The zebra crossing (its x) a child from the opposite pavement crosses at; null for the others */
  crossAt: number | null;
};

/** Running totals of the run */
export type Counters = {
  insideByCar: number;
  insideOnFoot: number;
  /** Longest queue so far, in cars */
  maxQueue: number;
  /** Families' cars gone */
  carsGone: number;
  /** Sum over the cars gone of the time from arrival to leaving the right edge */
  carSeconds: number;
  /** Through cars gone, and the sum of their times on the street */
  throughGone: number;
  throughSeconds: number;
};

/** The whole simulation: one plain object, serialisable as JSON */
export type SimState = {
  /** Simulated time, seconds since midnight */
  t: number;
  children: number;
  carShare: number;
  /** Cars that fit in the drop-off zone: it runs from zoneStart(zoneCars) to DROP_ZONE_END_M */
  zoneCars: number;
  /** Seconds a car stays stopped to drop off */
  dwellS: number;
  /** Through cars entering the street per hour */
  throughPerHour: number;
  childrenByCar: number;
  childrenOnFoot: number;
  /** Families' cars in the run */
  carsTotal: number;
  /** Through cars in the run */
  throughTotal: number;
  /** Cars not on the street yet, by arrival time (those whose time has come wait off screen) */
  upcomingCars: CarArrival[];
  /** Walking groups not on the pavement yet, by arrival time */
  upcomingWalkers: WalkerArrival[];
  /** Parents not on the pavement yet, by arrival time */
  upcomingParents: ParentArrival[];
  /** Cars on the street, front-most first */
  cars: Car[];
  dots: Dot[];
  nextDotId: number;
  counters: Counters;
};

/** A run's starting state from given arrivals */
export function createState(
  cars: CarArrival[],
  walkers: WalkerArrival[],
  params: { children: number; carShare: number; zoneCars: number; dwellS?: number; throughPerHour?: number },
  parents: ParentArrival[] = [],
): SimState {
  const byCar = cars.reduce((s, c) => s + c.children, 0);
  return {
    t: SIM_START,
    children: params.children,
    carShare: params.carShare,
    zoneCars: params.zoneCars,
    dwellS: params.dwellS ?? DWELL_S,
    throughPerHour: params.throughPerHour ?? THROUGH_PER_HOUR,
    childrenByCar: byCar,
    childrenOnFoot: walkers.reduce((s, w) => s + w.children, 0),
    carsTotal: cars.filter((c) => !c.through).length,
    throughTotal: cars.filter((c) => c.through).length,
    upcomingCars: cars,
    upcomingWalkers: walkers,
    upcomingParents: parents,
    cars: [],
    dots: [],
    nextDotId: 0,
    counters: {
      insideByCar: 0,
      insideOnFoot: 0,
      maxQueue: 0,
      carsGone: 0,
      carSeconds: 0,
      throughGone: 0,
      throughSeconds: 0,
    },
  };
}

/** A run's starting state from the sliders; through traffic can be turned off for tests */
export function initialState(
  children: number,
  carShare: number,
  seed: number,
  { zoneCars = DEFAULT_ZONE_CARS, dwellS = DWELL_S, throughPerHour = THROUGH_PER_HOUR } = {},
): SimState {
  const { cars, walkers, parents } = makeArrivals(children, carShare, seed, throughPerHour);
  return createState(cars, walkers, { children, carShare, zoneCars, dwellS, throughPerHour }, parents);
}

/** Cars whose time has come but can't get onto the street yet */
export const offScreenQueue = (s: SimState) => s.upcomingCars.filter((c) => c.time <= s.t).length;

/** Cars queuing now: stopped on the street without dropping off, plus those waiting off screen */
export const queueNow = (s: SimState) =>
  s.cars.filter((c) => !c.moving && c.phase !== "dropping").length + offScreenQueue(s);

/**
 * Children already here but not inside, by car and on foot: in a car on the street or queuing off screen, or walking
 * to the door. At DOOR_CLOSE, when the run ends, these are the late ones: they'll go in through reception.
 */
export function outside(s: SimState): { byCar: number; onFoot: number } {
  const inCars =
    s.cars.reduce((n, c) => n + c.children, 0) +
    s.upcomingCars.filter((c) => c.time <= s.t).reduce((n, c) => n + c.children, 0);
  const walking = (fromCar: boolean) => s.dots.filter((d) => d.kind === "child" && d.fromCar === fromCar).length;
  return {
    byCar: inCars + walking(true),
    onFoot: walking(false),
  };
}

/** Children inside the school */
export const inside = (s: SimState) => s.counters.insideByCar + s.counters.insideOnFoot;

/** Everyone is inside and no car is left */
export const finished = (s: SimState) =>
  s.upcomingCars.length === 0 &&
  s.upcomingWalkers.length === 0 &&
  s.upcomingParents.length === 0 &&
  s.cars.length === 0 &&
  s.dots.length === 0;

/** Moves a dot along its path by up to `budget` metres, not past a point where `blocked` says to wait; null once inside */
function walk(
  dot: Dot,
  budget: number,
  blocked: (to: [number, number], from: [number, number], left: number) => boolean,
) {
  let { x, y } = dot;
  const path = [...dot.path];
  while (path.length && !blocked(path[0], [x, y], path.length)) {
    const [tx, ty] = path[0];
    const d = Math.hypot(tx - x, ty - y);
    if (d > budget) {
      x += ((tx - x) * budget) / d;
      y += ((ty - y) * budget) / d;
      return { ...dot, x, y, path };
    }
    budget -= d;
    x = tx;
    y = ty;
    path.shift();
  }
  return path.length ? { ...dot, x, y, path } : null;
}

/** The far kerb, between the lane and the opposite pavement */
const FAR_KERB = PAVEMENT_WIDTH_M + LANE_WIDTH_M;
/** The middle of the opposite pavement */
const OPPOSITE_Y = FAR_KERB + OPPOSITE_PAVEMENT_WIDTH_M / 2;
/** How far before a crossing a person walking towards it already counts as about to cross, in metres */
const APPROACH_M = 1;

/** The zebra crossings, by their middle */
const CROSSINGS = [CROSSING_LEFT_X_M, CROSSING_RIGHT_X_M];

/** A car covers part of the zebra crossing at cx */
const onCrossing = (car: Car, cx: number) =>
  car.x > cx - CROSSING_WIDTH_M / 2 + EPS && car.x - CAR_LENGTH_M < cx + CROSSING_WIDTH_M / 2 - EPS;

/** A pedestrian is crossing at cx, waiting at its kerb, or about to reach it: cars must give way */
const claims = (d: Dot, cx: number) =>
  d.crossAt === cx &&
  Math.abs(d.x - cx) <= CROSSING_WIDTH_M / 2 + APPROACH_M &&
  (d.returning ? d.y <= FAR_KERB + EPS : d.y > PAVEMENT_WIDTH_M + EPS);

/** The middle of the pavement, where children walk along */
const WALK_Y = PAVEMENT_WIDTH_M / 2;

/** A person's own offset, from −0.5 to 0.5: the same for the same id and `k`, so runs stay repeatable */
const jitter = (id: number, k: number) => mulberry32(id * 7919 + k)() - 0.5;

/** The line a person walks along on the school-side pavement: anywhere across it, keeping 0.3 m from either edge */
const alongY = (id: number) => WALK_Y + jitter(id, 0) * (PAVEMENT_WIDTH_M - 0.6);

/** Where a person waits for the door to open: scattered in front of it, the same spot for the same id */
const waitSpot = (id: number): [number, number] => [
  DOOR_X_M + ((((id * 37) % 21) - 10) / 10) * (WAIT_AREA_M / 2),
  0.3 + ((id * 17) % 5) * ((PAVEMENT_WIDTH_M - 0.6) / 4),
];

/** The path to the door: walk along the pavement to the waiting spot, then in through the door */
const toDoor = (id: number, alongY: number): [number, number][] => {
  const [wx, wy] = waitSpot(id);
  return [
    [wx, alongY],
    [wx, wy],
    [DOOR_X_M, 0],
  ];
};

type WalkingRoute = {
  start: [number, number];
  path: [number, number][];
  returnPath: [number, number][];
  crossAt: number | null;
};

/** The route from a street edge to the door and back for one pedestrian */
function walkingRoute(id: number, originX: number, fromLeft: boolean, opposite: boolean): WalkingRoute {
  const y = alongY(id);
  const [wx, wy] = waitSpot(id);
  const toDoorPath = toDoor(id, y);
  if (!opposite) {
    return {
      start: [originX, y],
      path: toDoorPath,
      returnPath: [
        [wx, wy],
        [wx, y],
        [originX, y],
      ],
      crossAt: null,
    };
  }

  const cx = fromLeft ? CROSSING_LEFT_X_M : CROSSING_RIGHT_X_M;
  const lineX = cx + jitter(id, 1) * (CROSSING_WIDTH_M - 0.6);
  const oppY = OPPOSITE_Y + jitter(id, 2) * (OPPOSITE_PAVEMENT_WIDTH_M - 0.6);
  const path: [number, number][] = [
    [lineX, oppY],
    [lineX, FAR_KERB],
    [lineX, PAVEMENT_WIDTH_M],
    [lineX, y],
    ...toDoorPath,
  ];
  return {
    start: [originX, oppY],
    path,
    returnPath: [...path.slice(0, -1).reverse(), [originX, oppY]],
    crossAt: cx,
  };
}

/** Create one child or parent entering from a street edge */
function walkingDot(id: number, kind: Dot["kind"], fromLeft: boolean, opposite: boolean, offset = 0): Dot {
  const originX = (fromLeft ? 0 : STREET_LENGTH_M) + offset;
  const route = walkingRoute(id, originX, fromLeft, opposite);
  return {
    id,
    kind,
    fromCar: false,
    x: route.start[0],
    y: route.start[1],
    path: route.path,
    returnPath: kind === "parent" ? route.returnPath : null,
    returning: false,
    crossAt: route.crossAt,
  };
}

/** One step of dt seconds: new arrivals, cars moving and stopping, people walking in and back */
export function step(state: SimState, dt: number): SimState {
  const t = Math.round((state.t + dt) * 1e6) / 1e6;
  const counters = { ...state.counters };
  let nextDotId = state.nextDotId;
  const dots: Dot[] = [];

  // People already walking move on; children enter at the door, while parents turn around after it opens.
  // At a zebra crossing they wait at the far kerb while a car covers it.
  const doorOpen = t >= DOOR_OPEN - EPS;
  for (const d of state.dots) {
    const crossingBlocked = d.crossAt !== null && state.cars.some((c) => onCrossing(c, d.crossAt!));
    const moved = walk(
      d,
      CHILD_WALK_SPEED_MS * dt,
      (to, from, left) =>
        (!d.returning && left === 1 && !doorOpen) ||
        (crossingBlocked &&
          ((to[1] === PAVEMENT_WIDTH_M && from[1] >= FAR_KERB - EPS) ||
            (to[1] === FAR_KERB && from[1] <= PAVEMENT_WIDTH_M + EPS))),
    );
    if (moved) dots.push(moved);
    else if (d.kind === "parent" && !d.returning) {
      dots.push({ ...d, x: DOOR_X_M, y: 0, path: d.returnPath ?? [], returnPath: null, returning: true });
    } else if (d.kind === "child") {
      counters[d.fromCar ? "insideByCar" : "insideOnFoot"]++;
    }
  }

  // Walking groups appear at either end of either pavement, a child at a fixed offset from the next. Those on the
  // opposite pavement cross at the zebra crossing on their side.
  let upcomingWalkers = state.upcomingWalkers;
  while (upcomingWalkers.length && upcomingWalkers[0].time <= t + EPS) {
    const g = upcomingWalkers[0];
    upcomingWalkers = upcomingWalkers.slice(1);
    for (let i = 0; i < g.children; i++) {
      const dx = (g.fromLeft ? -1 : 1) * 0.8 * i;
      const id = nextDotId++;
      dots.push(walkingDot(id, "child", g.fromLeft, g.opposite, dx));
    }
  }

  let upcomingParents = state.upcomingParents;
  while (upcomingParents.length && upcomingParents[0].time <= t + EPS) {
    const p = upcomingParents[0];
    upcomingParents = upcomingParents.slice(1);
    dots.push(walkingDot(nextDotId++, "parent", p.fromLeft, p.opposite));
  }

  // Zebra crossings with a child on them, waiting at the kerb or about to: cars that haven't reached them stop
  const claimed = CROSSINGS.filter((cx) => dots.some((d) => claims(d, cx)));

  // Cars move front to back, each up to the car in front (already moved) and, before dropping off, to the zone's end
  const cars: Car[] = [];
  for (const prev of state.cars) {
    const car = { ...prev };
    const leader = cars[cars.length - 1];
    const room = leader ? leader.x - CAR_LENGTH_M - CAR_GAP_M - car.x : Infinity;
    if (car.phase === "dropping") {
      car.moving = false;
      car.dwellLeft -= dt;
      car.nextExit -= dt;
    } else {
      let advance = Math.min(CAR_SPEED_MS * dt, room);
      if (car.phase === "toDrop") advance = Math.min(advance, DROP_ZONE_END_M - car.x);
      // Before a zebra crossing: stop if a child claims it, or if there's no room past it (never stop on it)
      for (const cx of CROSSINGS) {
        const line = cx - CROSSING_WIDTH_M / 2;
        const clears = room + car.x >= cx + CROSSING_WIDTH_M / 2 + CAR_LENGTH_M - EPS;
        if (car.x <= line + EPS && (claimed.includes(cx) || !clears))
          advance = Math.min(advance, line - CAR_GAP_M - car.x);
      }
      advance = Math.max(0, advance);
      car.x += advance;
      car.moving = advance > EPS;
      // Entirely inside the zone and can't go further: at the zone's end, or stopped behind the car in front. A car
      // following one that's moving keeps the minimum gap too, so "no room left" alone doesn't mean it's blocked.
      const inZone = car.x - CAR_LENGTH_M >= zoneStart(state.zoneCars) - EPS;
      const stuck = car.x >= DROP_ZONE_END_M - EPS || advance <= EPS;
      if (car.phase === "toDrop" && inZone && stuck) {
        car.phase = "dropping";
        car.moving = false;
        car.dwellLeft = state.dwellS;
        // The last child leaves when the dwell ends; siblings leave backwards from there at the normal interval.
        car.nextExit = Math.max(0, state.dwellS - Math.max(0, car.children - 1) * CHILD_EXIT_INTERVAL_S);
        car.stops++;
      }
    }
    if (car.phase === "dropping") {
      while (car.children > 0 && car.nextExit <= EPS) {
        const x = car.x - CAR_LENGTH_M / 2 + (car.children % 2 ? 0.6 : -0.6);
        const id = nextDotId++;
        dots.push({
          id,
          kind: "child",
          fromCar: true,
          x,
          y: PAVEMENT_WIDTH_M,
          path: [[x, alongY(id)], ...toDoor(id, alongY(id))],
          returnPath: null,
          returning: false,
          crossAt: null,
        });
        car.children--;
        car.nextExit += CHILD_EXIT_INTERVAL_S;
      }
      if (car.dwellLeft <= EPS && car.children === 0) car.phase = "leaving";
    }
    if (car.x - CAR_LENGTH_M >= STREET_LENGTH_M) {
      counters[car.through ? "throughGone" : "carsGone"]++;
      counters[car.through ? "throughSeconds" : "carSeconds"] += t - car.arrival;
    } else cars.push(car);
  }

  // One car can enter per step, nose first at the left edge, if the last car has left room
  let upcomingCars = state.upcomingCars;
  const last = cars[cars.length - 1];
  if (upcomingCars.length && upcomingCars[0].time <= t + EPS && (!last || last.x - CAR_LENGTH_M - CAR_GAP_M >= -EPS)) {
    const a = upcomingCars[0];
    upcomingCars = upcomingCars.slice(1);
    cars.push({
      id: a.id,
      arrival: a.time,
      x: 0,
      phase: a.through ? "leaving" : "toDrop",
      through: a.through,
      moving: true,
      children: a.children,
      dwellLeft: 0,
      nextExit: 0,
      stops: 0,
    });
  }

  const next: SimState = {
    ...state,
    t,
    upcomingCars,
    upcomingWalkers,
    upcomingParents,
    cars,
    dots,
    nextDotId,
    counters,
  };
  counters.maxQueue = Math.max(counters.maxQueue, queueNow(next));
  return next;
}
