import { STRIPES, type Category } from "src/lib/categories";

const SVG_NS = "http://www.w3.org/2000/svg";

/** Id of a category's stripe pattern inside one SVG (each SVG carries its own, so exports stay whole) */
export const stripeId = (svgName: string, c: Category) => `vgv-${svgName}-${c}-stripes`;

/** The SVG fill of a category: its stripe pattern when it has one, its colour variable otherwise */
export const categoryFill = (svgName: string, c: Category) =>
  STRIPES[c] ? `url(#${stripeId(svgName, c)})` : `var(--color-cat-${c})`;

/**
 * Adds the stripe patterns to an SVG built outside React (Observable Plot):
 * diagonal stripes `width` units wide in total, half of each colour.
 */
export function addStripes(svg: SVGSVGElement, svgName: string, width: number): void {
  const defs = document.createElementNS(SVG_NS, "defs");
  for (const [c, [a, b]] of Object.entries(STRIPES) as [Category, readonly [string, string]][]) {
    const pattern = document.createElementNS(SVG_NS, "pattern");
    pattern.setAttribute("id", stripeId(svgName, c));
    pattern.setAttribute("patternUnits", "userSpaceOnUse");
    pattern.setAttribute("width", String(width));
    pattern.setAttribute("height", String(width));
    pattern.setAttribute("patternTransform", "rotate(45)");
    for (const [w, colour] of [
      [width, b],
      [width / 2, a],
    ] as const) {
      const rect = document.createElementNS(SVG_NS, "rect");
      rect.setAttribute("width", String(w));
      rect.setAttribute("height", String(width));
      rect.setAttribute("fill", `var(${colour})`);
      pattern.append(rect);
    }
    defs.append(pattern);
  }
  svg.prepend(defs);
}
