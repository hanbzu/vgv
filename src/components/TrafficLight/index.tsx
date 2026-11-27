import { useAtomValue, useSetAtom } from "jotai";
import { lightAtom, advanceLightAction } from "src/store";
import styles from "./index.module.css";

/** A clickable traffic light that cycles red → green → yellow */
export default function TrafficLight() {
  const light = useAtomValue(lightAtom);
  const advance = useSetAtom(advanceLightAction);
  return (
    <button className={styles.light} onClick={advance} aria-label={`Semàfor: ${light}`}>
      {(["red", "yellow", "green"] as const).map((c) => (
        <span key={c} className={styles.bulb} data-color={c} data-on={c === light} />
      ))}
    </button>
  );
}
