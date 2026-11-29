import { atom } from "jotai";
import { DEFAULT_PLACE, type Place } from "src/lib/places";
import type { ScenarioId } from "src/lib/scenarios";

/** The school on screen */
export const placeAtom = atom<Place>(DEFAULT_PLACE);

/** The scenario chosen: today, the council's commitments, or what we ask */
export const scenarioAtom = atom<ScenarioId>("ara");
