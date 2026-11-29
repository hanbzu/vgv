import { changesFor, type ChangeStatus, type ScenarioId } from "src/lib/scenarios";
import styles from "./index.module.css";

type Props = { changes: ChangeStatus[]; scenario: ScenarioId; school: string; heading?: string };

const WHO = { ajuntament: "Compromís de l'Ajuntament", revolta: "Petició" } as const;

/** The changes behind the scenario on the map, each with its source, due date and whether OSM shows it done */
export default function ChangeList({ changes, scenario, school, heading = "Canvis aplicats al mapa" }: Props) {
  const shown = changesFor(changes, school, scenario);
  if (!shown.length) return null;
  return (
    <section className={styles.list}>
      <h3 className={styles.heading}>{heading}</h3>
      <ul>
        {shown.map((c, i) => (
          <li key={i}>
            <strong>{c.carrer}</strong>{" "}
            <span className={c.problems.length ? styles.problem : c.done ? styles.done : styles.pending}>
              {c.problems.length ? "no quadra amb OSM" : c.done ? "fet" : "pendent"}
            </span>
            {c.vies && (
              <span className={styles.meta}>
                {" "}
                (tram: {c.vies.length} {c.vies.length === 1 ? "via" : "vies"})
              </span>
            )}
            <div className={styles.meta}>
              {WHO[c.qui]}
              {c.termini && `, termini ${c.termini}`}. {c.font}
            </div>
            {c.nota && <div className={styles.meta}>{c.nota}</div>}
            {c.problems.map((p) => (
              <div key={p} className={styles.problemText}>
                {p}
              </div>
            ))}
            <code className={styles.tags}>
              {Object.entries(c.canvis)
                .map(([k, v]) => (v === null ? `−${k}` : `${k}=${v}`))
                .join(" ")}
            </code>
          </li>
        ))}
      </ul>
    </section>
  );
}
