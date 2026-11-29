import { atom } from "jotai";
import { DEFAULT_PLACE, type Place } from "src/lib/places";

/** The school on screen */
export const placeAtom = atom<Place>(DEFAULT_PLACE);
