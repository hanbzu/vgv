import type { Story } from "@ladle/react";
import { LABELS, LEGEND_ORDER } from "src/lib/categories";
import type { StatRow } from "src/lib/stats";
import AreaTreemap from ".";

/** Rows with the given shares, in CSV order */
function rows(shares: number[]): StatRow[] {
  return LEGEND_ORDER.map((category, i) => ({
    category,
    label: LABELS[category],
    m2: shares[i] * 250_000,
    share: shares[i],
  }));
}

/** A dense town centre (Joan Maragall, 500 m) */
export const TownCentre: Story = () => (
  <div style={{ width: 380 }}>
    <AreaTreemap rows={rows([0.221, 0.001, 0.107, 0.072, 0.248, 0.336, 0.016])} />
  </div>
);

/** Mostly forest (La Floresta, 500 m) */
export const Forest: Story = () => (
  <div style={{ width: 380 }}>
    <AreaTreemap rows={rows([0.037, 0, 0.031, 0.83, 0.095, 0.007, 0])} />
  </div>
);
