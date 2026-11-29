import type { Story } from "@ladle/react";
import { useRef } from "react";
import ColourMap from "src/components/ColourMap";
import { compose } from "src/lib/compose";
import { studySquare } from "src/lib/geo";
import type { MapResult } from "src/lib/pipeline";
import { computeStats } from "src/lib/stats";
import ExportBar from ".";

const layers = compose(
  [
    {
      category: "red",
      polygon: [
        [
          [-150, -10],
          [150, -10],
          [150, 10],
          [-150, 10],
          [-150, -10],
        ],
      ],
    },
  ],
  [studySquare(300)],
);

const result: MapResult = {
  center: { lat: 41.47387, lon: 2.07917 },
  area: [studySquare(300)],
  xml: "<osm/>",
  osm: { live: true },
  lanes: { type: "FeatureCollection", features: [] },
  layers,
  stats: computeStats(layers),
  pieceCount: { streets: 1, areas: 0 },
  blocks: { count: 0 },
  assumedParking: 0,
};

export const Default: Story = () => {
  const ref = useRef<SVGSVGElement>(null);
  return (
    <div style={{ width: 300, display: "grid", gap: 12 }}>
      <ColourMap ref={ref} layers={layers} area={[studySquare(300)]} />
      <ExportBar result={result} svgRef={ref} basename="vgv-exemple" />
    </div>
  );
};
