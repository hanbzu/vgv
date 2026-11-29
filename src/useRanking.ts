import { useEffect, useState } from "react";
import { useStore } from "jotai";
import { PLACES, type Place } from "src/lib/places";
import type { StatRow } from "src/lib/stats";
import { placeAtom } from "src/store";
import { buildPlace } from "src/useColourMap";

export type RankedSchool = { place: Place; stats: StatRow[] };

/**
 * Builds every preset school, one after another (the school on screen
 * first, so it shares its build with the map), and returns the stats as
 * they arrive. Schools that fail are listed by name.
 */
export function useRanking() {
  const store = useStore();
  const [schools, setSchools] = useState<RankedSchool[]>([]);
  const [failed, setFailed] = useState<string[]>([]);

  useEffect(() => {
    let live = true;
    const current = store.get(placeAtom);
    const order = [...PLACES].sort((a, b) => Number(b.id === current.id) - Number(a.id === current.id));
    (async () => {
      for (const place of order) {
        try {
          const { stats } = await buildPlace(place, place.id);
          if (live) setSchools((s) => [...s, { place, stats }]);
        } catch {
          if (live) setFailed((f) => [...f, place.name]);
        }
        if (!live) return;
      }
    })();
    return () => {
      live = false;
    };
  }, [store]);

  return { schools, failed, done: schools.length + failed.length === PLACES.length };
}
