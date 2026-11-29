import { atom } from "jotai";
import { DEFAULT_PLACE, type Place } from "src/lib/places";

/** The study area's centre: a preset school or coordinates the user typed */
export const placeAtom = atom<Place>(DEFAULT_PLACE);
