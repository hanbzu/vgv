import { describe, it, expect } from "vitest";
import { carLevel, speedLevel, streetColour, describeRule, CARS } from "src/lib/taxonomy";

const street = (tags: Record<string, string>, nodes: Record<string, string>[] = []) => ({ tags, nodes });

describe("carLevel", () => {
  it("reads pedestrian streets and streets closed to motor vehicles as no cars", () => {
    expect(carLevel(street({ highway: "pedestrian" }))).toBe("C0");
    expect(carLevel(street({ highway: "residential", motor_vehicle: "no" }))).toBe("C0");
  });

  it("reads residents-only streets, with the most specific access tag winning", () => {
    expect(carLevel(street({ highway: "living_street", motor_vehicle: "destination" }))).toBe("C1");
    expect(carLevel(street({ highway: "living_street", access: "destination", motor_vehicle: "yes" }))).toBe("C3");
  });

  it("reads a bollard on the street or a dead end as no through traffic", () => {
    expect(carLevel(street({ highway: "residential" }, [{ barrier: "bollard" }]))).toBe("C2");
    expect(carLevel(street({ highway: "residential", noexit: "yes" }))).toBe("C2");
  });

  it("leaves everything else as through traffic", () => {
    expect(carLevel(street({ highway: "residential" }))).toBe("C3");
  });
});

describe("speedLevel", () => {
  it("reads single-level streets as walking pace", () => {
    expect(speedLevel(street({ highway: "living_street" }))).toBe("V0");
  });

  it("reads calming on the street, or a narrow carriageway, as calmed", () => {
    expect(speedLevel(street({ highway: "residential" }, [{ highway: "crossing", traffic_calming: "table" }]))).toBe(
      "V1",
    );
    expect(speedLevel(street({ highway: "residential", "width:carriageway": "2.8" }))).toBe("V1");
    expect(speedLevel(street({ highway: "residential", "width:carriageway": "6" }))).toBe("V2");
  });

  it("ignores the speed limit sign", () => {
    expect(speedLevel(street({ highway: "residential", maxspeed: "10" }))).toBe("V2");
  });
});

describe("streetColour", () => {
  it("gives the carriageway its colour from the two levels", () => {
    expect(streetColour("C1", "V2")).toBe("yellow");
    expect(streetColour("C3", "V0")).toBe("shared");
    expect(streetColour("C3", "V1")).toBe("red");
  });
});

describe("describeRule", () => {
  it("spells a rule as the OSM tags a mapper would write", () => {
    const text = CARS.rules.map(describeRule);
    expect(text).toContain("highway=pedestrian");
    expect(text.some((t) => t.includes("barrier=bollard"))).toBe(true);
  });
});
