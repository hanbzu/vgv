import { describeRule, type Axis } from "src/lib/taxonomy";
import styles from "./index.module.css";

type Props<L extends string> = { axis: Axis<L> };

/**
 * One axis of the street taxonomy as a table: each level, what it looks like
 * on the ground and the OSM tags that put a street there, spelled out from
 * the rules themselves (so the guide always says what the map does).
 */
export default function TaxonomyTable<L extends string>({ axis }: Props<L>) {
  return (
    <table className={styles.table}>
      <thead>
        <tr>
          <th>Nivell</th>
          <th>Sobre el terreny</th>
          <th>Etiquetes a OSM (la primera que encaixa mana)</th>
        </tr>
      </thead>
      <tbody>
        {axis.levels.map((level) => {
          const rules = axis.rules.filter((r) => r.level === level.id);
          return (
            <tr key={level.id}>
              <th scope="row">
                {level.id} {level.name}
              </th>
              <td>{level.onTheGround}</td>
              <td>
                {level.id === axis.otherwise && !rules.length ? (
                  "La resta: no cal etiquetar res de nou"
                ) : (
                  <ul className={styles.rules}>
                    {rules.map((r, i) => (
                      <li key={i}>
                        <code>{describeRule(r).replaceAll("|", "|\u200b")}</code>
                      </li>
                    ))}
                  </ul>
                )}
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
