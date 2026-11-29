import { describe, it, expect } from "vitest";
import { parseBlocks } from "src/lib/catastro";

/** A minimal Catastro WFS answer with the given zonings ({levelName, rings as "lat lon lat lon…"}) */
function wfs(zonings: { level: string; exterior: string; interiors?: string[] }[]): string {
  const members = zonings
    .map(
      (z) => `<member><cp:CadastralZoning>
        <cp:geometry><gml:MultiSurface><gml:surfaceMember><gml:Surface><gml:patches><gml:PolygonPatch>
          <gml:exterior><gml:LinearRing><gml:posList>${z.exterior}</gml:posList></gml:LinearRing></gml:exterior>
          ${(z.interiors ?? []).map((r) => `<gml:interior><gml:LinearRing><gml:posList>${r}</gml:posList></gml:LinearRing></gml:interior>`).join("")}
        </gml:PolygonPatch></gml:patches></gml:Surface></gml:surfaceMember></gml:MultiSurface></cp:geometry>
        <cp:levelName><gmd:LocalisedCharacterString locale="esp">${z.level}</gmd:LocalisedCharacterString></cp:levelName>
      </cp:CadastralZoning></member>`,
    )
    .join("");
  return `<?xml version="1.0"?><FeatureCollection xmlns:gml="http://www.opengis.net/gml/3.2"
    xmlns:cp="http://inspire.ec.europa.eu/schemas/cp/4.0" xmlns:gmd="http://www.isotc211.org/2005/gmd">${members}</FeatureCollection>`;
}

describe("parseBlocks", () => {
  it("reads lat-lon position lists into lon-lat rings, holes included", () => {
    const xml = wfs([
      { level: "MANZANA ", exterior: "41 2 41 3 42 3 41 2", interiors: ["41.1 2.1 41.1 2.2 41.2 2.2 41.1 2.1"] },
    ]);
    expect(parseBlocks(xml)).toEqual([
      [
        [
          [2, 41],
          [3, 41],
          [3, 42],
          [2, 41],
        ],
        [
          [2.1, 41.1],
          [2.2, 41.1],
          [2.2, 41.2],
          [2.1, 41.1],
        ],
      ],
    ]);
  });

  it("keeps urban blocks and drops rural polygons, which also cover roads", () => {
    const xml = wfs([
      { level: "MANZANA ", exterior: "41 2 41 3 42 3 41 2" },
      { level: "POLIGONO ", exterior: "40 2 40 3 41 3 40 2" },
    ]);
    expect(parseBlocks(xml)).toHaveLength(1);
  });
});
