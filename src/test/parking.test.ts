import { describe, it, expect } from "vitest";
import { parkingTags, withParking } from "src/lib/parking";

describe("parkingTags", () => {
  it("assumes parallel parking on both sides of an ordinary street with no parking tags", () => {
    expect(parkingTags({ highway: "residential" })).toEqual({ "parking:lane:both": "parallel" });
    expect(parkingTags({ highway: "tertiary", oneway: "yes" })).toEqual({ "parking:lane:both": "parallel" });
  });

  it("assumes nothing on roads where parking is unusual", () => {
    for (const tags of [
      { highway: "primary" },
      { highway: "living_street" },
      { highway: "pedestrian" },
      { highway: "service" },
      { highway: "residential", junction: "roundabout" },
      { highway: "tertiary_link" },
      { highway: "residential", tunnel: "yes" },
    ])
      expect(parkingTags(tags)).toEqual({});
  });

  it("leaves old-scheme parking tags alone, since osm2streets reads them", () => {
    expect(parkingTags({ highway: "residential", "parking:lane:right": "no_stopping" })).toEqual({});
  });

  it("translates new-scheme parking tags, which osm2streets cannot read", () => {
    expect(
      parkingTags({
        highway: "secondary",
        "parking:right": "lane",
        "parking:right:orientation": "diagonal",
        "parking:left": "no",
      }),
    ).toEqual({ "parking:lane:right": "diagonal", "parking:lane:left": "no" });
    expect(parkingTags({ highway: "residential", "parking:both": "street_side" })).toEqual({
      "parking:lane:both": "parallel",
    });
  });
});

describe("withParking", () => {
  it("adds the tags to the ways in OSM XML and counts the assumed ones", () => {
    const xml = `<osm><way id="1"><nd ref="1"/><tag k="highway" v="residential"/></way><way id="2"><tag k="highway" v="primary"/></way></osm>`;
    const out = withParking(xml);
    expect(out.assumed).toBe(1);
    expect(out.xml).toContain('<tag k="parking:lane:both" v="parallel"/>');
    expect(out.xml.match(/parking:lane/g)).toHaveLength(1);
  });
});
