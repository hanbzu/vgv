import { LABELS, NOT_PUBLIC, STRIPES, type Category } from "src/lib/categories";
import styles from "./index.module.css";

/** A swatch's background: the category's colour, or its two-colour stripes */
function swatch(c: Category): string {
  const stripes = STRIPES[c];
  if (!stripes) return `var(--color-cat-${c})`;
  const [a, b] = stripes;
  return `repeating-linear-gradient(45deg, var(${a}) 0 3px, var(${b}) 3px 6px)`;
}

/**
 * A small legend for the map. By default, the grays the treemap leaves out:
 * what isn't public space (buildings and railways, ground nobody can get into, no data).
 */
export default function MapLegend({ categories = NOT_PUBLIC }: { categories?: readonly Category[] }) {
  return (
    <ul className={styles.legend} aria-label="Llegenda del mapa">
      {categories.map((c) => (
        <li key={c}>
          <span className={styles.swatch} style={{ background: swatch(c) }} />
          {LABELS[c]}
        </li>
      ))}
    </ul>
  );
}
