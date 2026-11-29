import { useState, type FormEvent } from "react";
import { useAtom } from "jotai";
import { Select } from "@base-ui/react/select";
import { Input } from "@base-ui/react/input";
import { Button } from "@base-ui/react/button";
import { PLACES, parseLatLon, type Place } from "src/lib/places";
import { placeAtom } from "src/store";
import styles from "./index.module.css";

/** Chooses the centre of the study area: a public school or typed coordinates */
export default function PlacePicker() {
  const [place, setPlace] = useAtom(placeAtom);
  const [coords, setCoords] = useState("");
  const [coordsError, setCoordsError] = useState(false);

  const places = PLACES.some((p) => p.id === place.id) ? PLACES : [...PLACES, place];
  const items = places.map((p) => ({ value: p.id, label: p.name }));

  /** Moves the study area to the coordinates typed in the box */
  function goToCoords(e: FormEvent) {
    e.preventDefault();
    const c = parseLatLon(coords);
    setCoordsError(!c);
    if (c) setPlace({ ...c, id: `${c.lat},${c.lon}`, name: `${c.lat}, ${c.lon}` } satisfies Place);
  }

  return (
    <div className={styles.picker}>
      <div className={styles.field}>
        <span className={styles.caption}>Lloc</span>
        <Select.Root
          items={items}
          value={place.id}
          onValueChange={(id) => {
            const next = places.find((p) => p.id === id);
            if (next) setPlace(next);
          }}
        >
          <Select.Trigger className={styles.select} aria-label="Lloc">
            <Select.Value />
            <Select.Icon className={styles.caret}>▾</Select.Icon>
          </Select.Trigger>
          <Select.Portal>
            <Select.Positioner className={styles.positioner} sideOffset={4}>
              <Select.Popup className={styles.popup}>
                <Select.List>
                  {items.map((it) => (
                    <Select.Item key={it.value} value={it.value} className={styles.item}>
                      <Select.ItemIndicator className={styles.indicator}>✓</Select.ItemIndicator>
                      <Select.ItemText>{it.label}</Select.ItemText>
                    </Select.Item>
                  ))}
                </Select.List>
              </Select.Popup>
            </Select.Positioner>
          </Select.Portal>
        </Select.Root>
      </div>

      <form className={styles.field} onSubmit={goToCoords}>
        <span className={styles.caption}>O coordenades</span>
        <div className={styles.row}>
          <Input
            className={styles.input}
            placeholder="41.4739, 2.0792"
            value={coords}
            aria-invalid={coordsError}
            aria-label="Coordenades (latitud, longitud)"
            onValueChange={(v) => setCoords(v)}
          />
          <Button className={styles.button} type="submit">
            Anar-hi
          </Button>
        </div>
      </form>
    </div>
  );
}
