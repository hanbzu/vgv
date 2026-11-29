import type { Story } from "@ladle/react";
import { LABELS, LEGEND_ORDER } from "src/lib/categories";
import type { StatRow } from "src/lib/stats";
import SchoolRanking from ".";

/** Rows from hectares per category, in CSV order */
function rows(hectares: number[]): StatRow[] {
  const total = hectares.reduce((s, v) => s + v, 0);
  return LEGEND_ORDER.map((category, i) => ({
    category,
    label: LABELS[category],
    m2: hectares[i] * 10_000,
    share: hectares[i] / total,
  }));
}

/** Three schools, one in town, one in the woods, one in between */
export const ThreeSchools: Story = () => (
  <SchoolRanking
    currentId="b"
    schools={[
      { id: "a", name: "Escola La Floresta", stats: rows([1.2, 0, 0.8, 22, 3, 0.5]) },
      { id: "b", name: "Escola Joan Maragall", stats: rows([6, 0, 2.9, 1.2, 6.1, 10.9]) },
      { id: "c", name: "Escola Pins del Vallès", stats: rows([5, 0.3, 3, 4, 7, 8]) },
    ]}
  />
);
