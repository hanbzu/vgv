import type { Ref } from "react";
import { categoryFill, stripeId } from "src/components/stripes";
import { LABELS, LEGEND_ORDER, STRIPES, type Category } from "src/lib/categories";
import type { Layers } from "src/lib/compose";
import { toPathData, type MultiPolygon } from "src/lib/geo";
import styles from "./index.module.css";

type Props = {
  layers: Layers;
  /** The study area, in local metres; the map is cropped to it and outlined */
  area: MultiPolygon;
  title?: string;
  ref?: Ref<SVGSVGElement>;
};

/** Metres of empty margin around the study area */
const PAD = 10;

/** The colour map: one SVG path per category, in metres, north up, with the area outlined, the centre marked and a scale bar */
export default function ColourMap({ layers, area, title, ref }: Props) {
  const pts = area.flat(2);
  const x0 = Math.min(...pts.map((p) => p[0])) - PAD;
  const y0 = Math.min(...pts.map((p) => p[1])) - PAD;
  const side = Math.max(Math.max(...pts.map((p) => p[0])) + PAD - x0, Math.max(...pts.map((p) => p[1])) + PAD - y0);
  const bar = side >= 600 ? 200 : 100;
  return (
    <svg
      ref={ref}
      className={styles.map}
      viewBox={`${x0} ${y0} ${side} ${side}`}
      role="img"
      aria-label={title ?? "Mapa de colors"}
    >
      {title && <title>{title}</title>}
      <defs>
        {/* Diagonal stripes, 2 m of each colour: shared space (red and yellow), no data (two grays) */}
        {(Object.entries(STRIPES) as [Category, readonly [string, string]][]).map(([c, [a, b]]) => (
          <pattern
            key={c}
            id={stripeId("map", c)}
            patternUnits="userSpaceOnUse"
            width={4}
            height={4}
            patternTransform="rotate(45)"
          >
            <rect width={4} height={4} fill={`var(${b})`} />
            <rect width={2} height={4} fill={`var(${a})`} />
          </pattern>
        ))}
      </defs>
      {LEGEND_ORDER.map((c) => (
        <path
          key={c}
          data-category={c}
          d={toPathData(layers[c] ?? [])}
          fill={categoryFill("map", c)}
          fillRule="evenodd"
        >
          <title>{LABELS[c]}</title>
        </path>
      ))}
      <path d={toPathData(area)} fill="none" stroke="var(--color-text)" strokeWidth={side * 0.003} />
      <circle r={side * 0.008} fill="var(--color-text)" stroke="var(--color-surface)" strokeWidth={side * 0.003}>
        <title>Escola</title>
      </circle>
      <g transform={`translate(${x0 + side * 0.04} ${y0 + side * 0.96})`}>
        <rect
          x={-4}
          y={-side * 0.045}
          width={bar + 8}
          height={side * 0.06}
          fill="var(--color-surface)"
          opacity={0.85}
        />
        <rect x={0} y={-side * 0.012} width={bar} height={side * 0.008} fill="var(--color-text)" />
        <text x={bar / 2} y={-side * 0.02} fontSize={side * 0.025} textAnchor="middle" fill="var(--color-text)">
          {bar} m
        </text>
      </g>
    </svg>
  );
}
