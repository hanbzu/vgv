import { atom } from "jotai";
import { DEFAULT_PLACE, type Place } from "src/lib/places";
import type { ScenarioId } from "src/lib/scenarios";
import {
  DEFAULT_CAR_SHARE,
  DEFAULT_CHILDREN,
  DEFAULT_ZONE_CARS,
  DWELL_S,
  THROUGH_PER_HOUR,
} from "src/lib/petoIAdeu/constants";

/** The school on screen */
export const placeAtom = atom<Place>(DEFAULT_PLACE);

/** The scenario chosen: today, the council's commitments, or what we ask */
export const scenarioAtom = atom<ScenarioId>("ara");

/** Petó i adéu simulation: children arriving at 9:00 */
export const childrenAtom = atom(DEFAULT_CHILDREN);

/** Petó i adéu simulation: share of children who come by car (0–1) */
export const carShareAtom = atom(DEFAULT_CAR_SHARE);

/** Petó i adéu simulation: cars that fit in the drop-off zone */
export const zoneCarsAtom = atom(DEFAULT_ZONE_CARS);

/** Petó i adéu simulation: seconds a car stays stopped to drop off */
export const dwellSAtom = atom(DWELL_S);

/** Petó i adéu simulation: through cars per hour */
export const throughPerHourAtom = atom(THROUGH_PER_HOUR);
