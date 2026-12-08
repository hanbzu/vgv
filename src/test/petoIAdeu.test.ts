import { describe, it, expect } from "vitest";
import { makeArrivals } from "src/lib/petoIAdeu/arrivals";
import {
  CAR_GAP_M,
  CAR_LENGTH_M,
  CAR_SPEED_MS,
  CROSSING_LEFT_X_M,
  CROSSING_RIGHT_X_M,
  CROSSING_WIDTH_M,
  DEFAULT_ZONE_CARS,
  DOOR_OPEN,
  DROP_ZONE_END_M,
  PARENTS_PER_WALKING_CHILD,
  SIM_START,
  SIM_END,
  DT_S,
  DWELL_S,
  LANE_WIDTH_M,
  PAVEMENT_WIDTH_M,
  SEED,
  STREET_LENGTH_M,
  zoneStart,
} from "src/lib/petoIAdeu/constants";
import {
  createState,
  finished,
  initialState,
  inside,
  outside,
  step,
  type Car,
  type SimState,
} from "src/lib/petoIAdeu/step";

/** Runs until everyone is inside and the street is empty, calling `check` with each pair of states */
function runAll(state: SimState, check?: (prev: SimState, next: SimState) => void): SimState {
  let s = state;
  for (let i = 0; i < 200_000 && !finished(s); i++) {
    const next = step(s, DT_S);
    check?.(s, next);
    s = next;
  }
  return s;
}

describe("makeArrivals", () => {
  it("puts every child in exactly one car or walking group", () => {
    const { cars, walkers } = makeArrivals(334, 0.3, SEED);
    const byCar = cars.reduce((s, c) => s + c.children, 0);
    const onFoot = walkers.reduce((s, w) => s + w.children, 0);
    expect(byCar).toBe(100);
    expect(onFoot).toBe(234);
    expect(cars.every((c) => (c.through ? c.children === 0 : c.children === 1 || c.children === 2))).toBe(true);
  });

  it("adds parents in proportion to children arriving on foot", () => {
    const { parents } = makeArrivals(334, 0.3, SEED, 0);
    expect(parents).toHaveLength(Math.round(334 * (1 - 0.3) * PARENTS_PER_WALKING_CHILD));
  });
});

describe("step", () => {
  it("brings no family's car when nobody comes by car, and everyone in on foot", () => {
    const end = runAll(initialState(200, 0, SEED), (_, next) => expect(next.cars.every((c) => c.through)).toBe(true));
    expect(end.carsTotal).toBe(0);
    expect(end.counters.insideOnFoot).toBe(200);
  });

  it.each([
    [0, 0],
    [1, 1],
    [334, 0.065],
    [334, 0.3],
    [600, 1],
  ])("gets every child inside, nobody lost or duplicated (%i children, %f by car)", (children, carShare) => {
    const end = runAll(initialState(children, carShare, SEED));
    expect(finished(end)).toBe(true);
    expect(inside(end)).toBe(children);
  });

  it("never lets a car overlap the one in front, or move while dropping off", () => {
    runAll(initialState(334, 0.3, SEED), (prev, next) => {
      next.cars.forEach((car, i) => {
        if (i > 0) expect(next.cars[i - 1].x - CAR_LENGTH_M - car.x).toBeGreaterThanOrEqual(CAR_GAP_M - 1e-6);
        const before = prev.cars.find((c) => c.id === car.id);
        if (before?.phase === "dropping") expect(car.x).toBe(before.x);
      });
    });
  });

  it("stops every family's car in the zone exactly once, for DWELL_S, and no through car", () => {
    const stoppedFor = new Map<number, number>();
    const stops = new Map<number, number>();
    const through = new Set<number>();
    runAll(initialState(334, 0.3, SEED), (_, next) => {
      for (const car of next.cars) {
        stops.set(car.id, car.stops);
        if (car.through) through.add(car.id);
        if (car.phase === "dropping") stoppedFor.set(car.id, (stoppedFor.get(car.id) ?? 0) + DT_S);
      }
    });
    expect(stops.size).toBeGreaterThan(0);
    for (const [id, n] of stops) {
      expect(n).toBe(through.has(id) ? 0 : 1);
      if (!through.has(id)) expect(stoppedFor.get(id)).toBeCloseTo(DWELL_S, 5);
    }
    expect(through.size).toBeGreaterThan(0);
  });

  it("uses the configured dwell time for a run", () => {
    const dwellS = 20;
    const stoppedFor = new Map<number, number>();
    runAll(initialState(334, 0.3, SEED, { dwellS }), (_, next) => {
      for (const car of next.cars)
        if (car.phase === "dropping") stoppedFor.set(car.id, (stoppedFor.get(car.id) ?? 0) + DT_S);
    });
    expect(stoppedFor.size).toBeGreaterThan(0);
    for (const duration of stoppedFor.values()) expect(duration).toBeCloseTo(dwellS, 5);
  });

  it("lets a child out at the end of the car's dwell time", () => {
    let s = createState([{ id: 0, time: SIM_START, children: 1, through: false }], [], {
      children: 1,
      carShare: 1,
      zoneCars: DEFAULT_ZONE_CARS,
    });
    let dropStartedAt: number | undefined;
    let childExitedAt: number | undefined;

    for (let i = 0; i < 10_000 && !finished(s); i++) {
      const next = step(s, DT_S);
      const before = s.cars.find((c) => c.id === 0);
      const after = next.cars.find((c) => c.id === 0);
      if (before?.phase !== "dropping" && after?.phase === "dropping") dropStartedAt = next.t;
      if (next.nextDotId > s.nextDotId) childExitedAt ??= next.t;
      s = next;
    }

    expect(dropStartedAt).toBeDefined();
    expect(childExitedAt).toBeDefined();
    if (dropStartedAt === undefined || childExitedAt === undefined) return;
    expect(childExitedAt - dropStartedAt).toBeCloseTo(DWELL_S, 1);
  });

  it.each([2, 4, 6])(
    "never has more than %i cars dropping off at once in a zone for that many, and fills it",
    (zoneCars) => {
      let most = 0;
      runAll(initialState(334, 0.5, SEED, { zoneCars }), (_, next) => {
        most = Math.max(most, next.cars.filter((c) => c.phase === "dropping").length);
      });
      expect(most).toBe(zoneCars);
    },
  );

  it("moves a car up to the end of the zone when the car dropping off in front of it leaves", () => {
    const start = zoneStart(6);
    const car = (id: number, x: number, phase: Car["phase"], dwellLeft: number): Car => ({
      id,
      arrival: SIM_START,
      x,
      phase,
      through: false,
      moving: false,
      children: 0,
      dwellLeft,
      nextExit: 0,
      stops: phase === "dropping" ? 1 : 0,
    });
    const front = start + CAR_LENGTH_M;
    let s: SimState = {
      ...createState([], [], { children: 0, carShare: 0, zoneCars: 6 }),
      cars: [car(0, front, "dropping", 1), car(1, front - CAR_LENGTH_M - CAR_GAP_M, "toDrop", 0)],
    };
    while (s.cars.find((c) => c.id === 1)?.phase === "toDrop") s = step(s, DT_S);
    expect(s.cars.find((c) => c.id === 1)?.x).toBeCloseTo(DROP_ZONE_END_M, 6);
  });

  it("keeps a lone car on the street for its drive time plus DWELL_S", () => {
    const end = runAll(initialState(1, 1, SEED, { throughPerHour: 0 }));
    const expected = (STREET_LENGTH_M + CAR_LENGTH_M) / CAR_SPEED_MS + DWELL_S;
    expect(end.counters.carsGone).toBe(1);
    expect(Math.abs(end.counters.carSeconds - expected)).toBeLessThan(2 * DT_S);
  });

  it("never has a car on a zebra crossing while a child is crossing it, and gets children across", () => {
    let crossed = 0;
    runAll(initialState(334, 0.3, SEED), (prev, next) => {
      for (const d of next.dots) {
        const onLane = d.y > PAVEMENT_WIDTH_M + 1e-6 && d.y < PAVEMENT_WIDTH_M + LANE_WIDTH_M - 1e-6;
        if (d.crossAt === null || !onLane) continue;
        const half = CROSSING_WIDTH_M / 2;
        for (const c of next.cars)
          expect(c.x <= d.crossAt - half + 1e-6 || c.x - CAR_LENGTH_M >= d.crossAt + half - 1e-6).toBe(true);
        const before = prev.dots.find((p) => p.id === d.id);
        if (before && before.y >= PAVEMENT_WIDTH_M + LANE_WIDTH_M - 1e-6) crossed++;
      }
    });
    expect(crossed).toBeGreaterThan(0);
  });

  it("never stops a car on a zebra crossing", () => {
    const half = CROSSING_WIDTH_M / 2;
    runAll(initialState(334, 0.4, SEED), (_, next) => {
      for (const c of next.cars)
        for (const cx of [CROSSING_LEFT_X_M, CROSSING_RIGHT_X_M])
          if (c.x > cx - half + 1e-6 && c.x - CAR_LENGTH_M < cx + half - 1e-6) expect(c.moving).toBe(true);
    });
  });

  it("lets nobody in before the door opens, and has children waiting at it by then", () => {
    let s = initialState(334, 0.2, SEED);
    while (s.t < DOOR_OPEN - DT_S) s = step(s, DT_S);
    expect(inside(s)).toBe(0);
    expect(s.dots.filter((d) => d.path.length === 1).length).toBeGreaterThan(0);
  });

  it("sends parents back to the street after the door opens", () => {
    const parent = { id: 0, time: SIM_START, fromLeft: true, opposite: false };
    let s = createState([], [], { children: 0, carShare: 0, zoneCars: DEFAULT_ZONE_CARS }, [parent]);

    while (s.t < DOOR_OPEN - DT_S) s = step(s, DT_S);
    expect(s.dots.some((d) => d.kind === "parent" && !d.returning && d.path.length === 1)).toBe(true);

    while (!s.dots.some((d) => d.kind === "parent" && d.returning) && s.t < DOOR_OPEN + 30) s = step(s, DT_S);
    expect(s.dots.some((d) => d.kind === "parent" && d.returning)).toBe(true);
    expect(inside(s)).toBe(0);
    expect(outside(s)).toEqual({ byCar: 0, onFoot: 0 });

    while (s.t < SIM_END) s = step(s, DT_S);
    expect(s.dots.filter((d) => d.kind === "parent")).toHaveLength(0);
  });

  it("counts as late, when the door closes, everyone already here who isn't inside", () => {
    let s = initialState(334, 0.3, SEED);
    while (s.t < SIM_END) s = step(s, DT_S);
    const { byCar, onFoot } = outside(s);
    const notHereYet = [...s.upcomingCars, ...s.upcomingWalkers]
      .filter((a) => a.time > s.t)
      .reduce((n, a) => n + a.children, 0);
    expect(byCar).toBeGreaterThan(0);
    expect(inside(s) + byCar + onFoot + notHereYet).toBe(334);
  });

  it("gives the same run for the same seed and sliders", () => {
    const a = runAll(initialState(334, 0.2, SEED));
    const b = runAll(initialState(334, 0.2, SEED));
    expect(JSON.stringify(a)).toBe(JSON.stringify(b));
  });
});
