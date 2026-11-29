import { Toggle } from "@base-ui/react/toggle";
import { ToggleGroup } from "@base-ui/react/toggle-group";
import { SCENARIOS, type ScenarioId } from "src/lib/scenarios";
import styles from "./index.module.css";

type Props = { value: ScenarioId; available: readonly ScenarioId[]; onChange: (id: ScenarioId) => void };

/** Switches the map between today, the council's commitments and what we ask */
export default function ScenarioToggle({ value, available, onChange }: Props) {
  return (
    <div className={styles.field}>
      <span className={styles.caption}>Escenari</span>
      <ToggleGroup
        className={styles.group}
        value={[value]}
        onValueChange={(v) => v[0] && onChange(v[0] as ScenarioId)}
        aria-label="Escenari"
      >
        {SCENARIOS.map((s) => (
          <Toggle key={s.id} value={s.id} className={styles.option} disabled={!available.includes(s.id)}>
            {s.name}
          </Toggle>
        ))}
      </ToggleGroup>
    </div>
  );
}
