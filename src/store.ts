import { atom } from "jotai";
import { nextLight, type Light } from "src/lib/light";

/** The current traffic light colour */
export const lightAtom = atom<Light>("red");

/** Advances the traffic light to its next colour */
export const advanceLightAction = atom(null, (get, set) => set(lightAtom, nextLight(get(lightAtom))));
