import type { Story } from "@ladle/react";
import { compose, type Piece } from "src/lib/compose";
import { studySquare } from "src/lib/geo";
import type { Polygon } from "src/lib/geo";
import ColourMap from ".";

/** An axis-aligned rectangle in local metres */
function rect(x0: number, y0: number, x1: number, y1: number): Polygon {
  return [
    [
      [x0, y0],
      [x1, y0],
      [x1, y1],
      [x0, y1],
      [x0, y0],
    ],
  ];
}

/** A made-up block: a road, sidewalks, a living street, a park and two buildings */
const pieces: Piece[] = [
  { category: "red", polygon: rect(-150, -10, 150, 10) },
  { category: "yellow", polygon: rect(-150, -14, 150, -10) },
  { category: "yellow", polygon: rect(-150, 10, 150, 14) },
  { category: "shared", polygon: rect(-6, -150, 6, -14) },
  { category: "green", polygon: rect(30, 40, 120, 120) },
  { category: "gray", polygon: rect(-120, -120, -40, -40) },
  { category: "gray", polygon: rect(-120, 40, -40, 100) },
  { category: "gray", polygon: rect(130, -150, 140, 150) },
];

const layers = compose(pieces, [studySquare(300)]);

export const Default: Story = () => (
  <div style={{ width: 400 }}>
    <ColourMap layers={layers} area={[studySquare(300)]} title="Exemple" />
  </div>
);
