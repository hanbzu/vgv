import {
  CAR_ARRIVAL_EARLIEST,
  CAR_ARRIVAL_LATEST,
  CAR_ARRIVAL_PEAK,
  CHILDREN_PER_CAR,
  PARENTS_PER_WALKING_CHILD,
  SIM_END,
  SIM_START,
  THROUGH_PER_HOUR,
  WALK_FROM_LEFT_SHARE,
  WALK_OPPOSITE_SHARE,
  WALK_ARRIVAL_EARLIEST,
  WALK_ARRIVAL_LATEST,
  WALK_ARRIVAL_PEAK,
  WALK_GROUP_SIZE,
} from "./constants";
import { mulberry32, triangular } from "./random";

/** A car due to enter the street at the left edge: a family's, or one driving through (no children) */
export type CarArrival = { id: number; time: number; children: number; through: boolean };

/** A group of children on foot due to appear at one end of the school-side pavement, or of the opposite one */
export type WalkerArrival = { id: number; time: number; children: number; fromLeft: boolean; opposite: boolean };

/** A parent due to walk to the door and back to the edge they came from */
export type ParentArrival = { id: number; time: number; fromLeft: boolean; opposite: boolean };

/** How the children split between car and foot */
export function split(children: number, carShare: number) {
  const byCar = Math.round(children * carShare);
  return { byCar, onFoot: children - byCar };
}

/** Splits a number of children into groups of 1 or 2 with the given mean; the last group takes the remainder */
function groups(children: number, mean: number, rand: () => number): number[] {
  const shareOfTwos = mean - 1;
  const sizes: number[] = [];
  for (let left = children; left > 0;) {
    const size = Math.min(left, rand() < shareOfTwos ? 2 : 1);
    sizes.push(size);
    left -= size;
  }
  return sizes;
}

/** Arrival times of cars driving through, at random at a steady rate (a Poisson process) over the whole run */
function throughTimes(perHour: number, rand: () => number): number[] {
  const times: number[] = [];
  if (perHour <= 0) return times;
  for (
    let t = SIM_START - Math.log(1 - rand()) * (3600 / perHour);
    t < SIM_END;
    t -= Math.log(1 - rand()) * (3600 / perHour)
  )
    times.push(t);
  return times;
}

/** Every car (families' and through traffic's) and walking group of a run, sorted by arrival time */
export function makeArrivals(
  children: number,
  carShare: number,
  seed: number,
  throughPerHour = THROUGH_PER_HOUR,
): { cars: CarArrival[]; walkers: WalkerArrival[]; parents: ParentArrival[] } {
  const rand = mulberry32(seed);
  const carTime = () => triangular(rand(), CAR_ARRIVAL_EARLIEST, CAR_ARRIVAL_PEAK, CAR_ARRIVAL_LATEST);
  const walkTime = () => triangular(rand(), WALK_ARRIVAL_EARLIEST, WALK_ARRIVAL_PEAK, WALK_ARRIVAL_LATEST);
  const { byCar, onFoot } = split(children, carShare);
  const byTime = (a: { time: number }, b: { time: number }) => a.time - b.time;
  const families = groups(byCar, CHILDREN_PER_CAR, rand).map((n) => ({ time: carTime(), children: n, through: false }));
  // Through traffic draws from its own generator, so it doesn't change the families' and walkers' draws
  const through = throughTimes(throughPerHour, mulberry32(seed + 1000)).map((time) => ({
    time,
    children: 0,
    through: true,
  }));
  const cars = [...families, ...through].sort(byTime).map((c, id) => ({ id, ...c }));
  const walkers = groups(onFoot, WALK_GROUP_SIZE, rand)
    .map((n) => ({
      time: walkTime(),
      children: n,
      fromLeft: rand() < WALK_FROM_LEFT_SHARE,
      opposite: rand() < WALK_OPPOSITE_SHARE,
    }))
    .sort(byTime)
    .map((w, id) => ({ id, ...w }));
  const parentRand = mulberry32(seed + 2000);
  const parents = Array.from({ length: Math.round(onFoot * PARENTS_PER_WALKING_CHILD) }, () => ({
    time: triangular(parentRand(), WALK_ARRIVAL_EARLIEST, WALK_ARRIVAL_PEAK, WALK_ARRIVAL_LATEST),
    fromLeft: parentRand() < WALK_FROM_LEFT_SHARE,
    opposite: parentRand() < WALK_OPPOSITE_SHARE,
  }))
    .sort(byTime)
    .map((p, id) => ({ id, ...p }));
  return { cars, walkers, parents };
}

/** Expected families' cars arriving in the busiest minute: the triangular distribution's peak, times the number of cars */
export function peakCarsPerMin(childrenByCar: number): number {
  return ((childrenByCar / CHILDREN_PER_CAR) * 2 * 60) / (CAR_ARRIVAL_LATEST - CAR_ARRIVAL_EARLIEST);
}
