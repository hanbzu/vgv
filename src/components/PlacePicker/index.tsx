import type { ReactNode } from "react";
import { useAtom } from "jotai";
import { Select } from "@base-ui/react/select";
import { PLACES } from "src/lib/places";
import { placeAtom } from "src/store";
import styles from "./index.module.css";

/** Chooses the school to show; `children` are more controls on the same row */
export default function PlacePicker({ children }: { children?: ReactNode }) {
  const [place, setPlace] = useAtom(placeAtom);
  const items = PLACES.map((p) => ({ value: p.id, label: p.name }));

  return (
    <div className={styles.picker}>
      <div className={styles.field}>
        <span className={styles.caption}>Escola</span>
        <Select.Root
          items={items}
          value={place.id}
          onValueChange={(id) => {
            const next = PLACES.find((p) => p.id === id);
            if (next) setPlace(next);
          }}
        >
          <Select.Trigger className={styles.select} aria-label="Escola">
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
      {children}
    </div>
  );
}
