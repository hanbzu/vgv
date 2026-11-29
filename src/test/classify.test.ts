import { describe, it, expect } from "vitest";
import { classifyArea, classifyIntersection, classifyLane } from "src/lib/classify";

describe("classifyLane", () => {
  it("drops lanes in tunnels", () => {
    expect(classifyLane("Driving", { highway: "primary", tunnel: "yes" })).toBeNull();
    expect(classifyLane("LightRail", { railway: "rail", layer: "-1" })).toBeNull();
  });

  it("lets the street type override the lane type", () => {
    expect(classifyLane("Driving", { highway: "living_street" })).toBe("shared");
    expect(classifyLane("Driving", { highway: "pedestrian" })).toBe("yellow");
  });

  it("counts a living street open only to residents as people's space", () => {
    expect(classifyLane("Driving", { highway: "living_street", motor_vehicle: "destination" })).toBe("yellow");
    expect(classifyLane("Driving", { highway: "living_street", access: "private" })).toBe("yellow");
    expect(classifyLane("Driving", { highway: "living_street", access: "destination", motor_vehicle: "yes" })).toBe(
      "shared",
    );
    expect(classifyArea({ highway: "living_street", area: "yes", vehicle: "permit" })).toBe("yellow");
  });

  it("keeps sidewalks people's on a living street, and colours the carriageway from the taxonomy", () => {
    expect(classifyLane("Sidewalk", { highway: "living_street" })).toBe("yellow");
    expect(classifyLane("Driving", { highway: "residential", motor_vehicle: "destination" })).toBe("yellow");
    expect(classifyLane("Driving", { highway: "residential" }, [{ traffic_calming: "table" }])).toBe("red");
  });

  it("splits car lanes from people lanes on an ordinary street", () => {
    expect(classifyLane("Driving", { highway: "residential" })).toBe("red");
    expect(classifyLane("Sidewalk", { highway: "residential" })).toBe("yellow");
    expect(classifyLane("Biking", { highway: "residential" })).toBe("yellow");
  });
});

describe("classifyIntersection", () => {
  it("is car space if any car lane meets there", () => {
    expect(classifyIntersection(["yellow", "red", null])).toBe("red");
  });

  it("is people space where only footways meet", () => {
    expect(classifyIntersection(["yellow", "yellow"])).toBe("yellow");
  });

  it("is unknown where nothing classified meets", () => {
    expect(classifyIntersection([null])).toBeNull();
  });
});

describe("classifyArea", () => {
  it("treats any building as gray, unless it is underground", () => {
    expect(classifyArea({ building: "school" })).toBe("gray");
    expect(classifyArea({ building: "yes", location: "underground" })).toBeNull();
  });

  it("separates surface car parks from underground ones", () => {
    expect(classifyArea({ amenity: "parking" })).toBe("red");
    expect(classifyArea({ amenity: "parking", parking: "underground" })).toBeNull();
  });

  it("reads street areas by their highway type", () => {
    expect(classifyArea({ "area:highway": "footway" })).toBe("yellow");
    expect(classifyArea({ "area:highway": "primary" })).toBe("red");
  });

  it("ignores land use that says nothing about who uses the ground", () => {
    expect(classifyArea({ landuse: "residential" })).toBeNull();
  });
});

describe("classifyArea on open ground (access × ground)", () => {
  it("counts green only where people can get in", () => {
    expect(classifyArea({ leisure: "park" })).toBe("green");
    expect(classifyArea({ leisure: "park", opening_hours: "08:00-21:00" })).toBe("green");
    expect(classifyArea({ landuse: "grass", access: "no" })).toBe("closed");
    expect(classifyArea({ leisure: "garden", access: "private" })).toBe("closed");
  });

  it("counts paved open ground people can use as people's space", () => {
    expect(classifyArea({ place: "square" })).toBe("yellow");
    expect(classifyArea({ leisure: "playground" })).toBe("yellow");
  });

  it("lets the surface decide between living ground and hard ground", () => {
    expect(classifyArea({ leisure: "pitch", surface: "grass" })).toBe("green");
    expect(classifyArea({ leisure: "park", surface: "paving_stones" })).toBe("yellow");
  });

  it("treats school yards and farmland as off-limits unless tagged open", () => {
    expect(classifyArea({ leisure: "schoolyard" })).toBe("closed");
    expect(classifyArea({ leisure: "schoolyard", opening_hours: "Sa,Su 10:00-14:00" })).toBe("yellow");
    expect(classifyArea({ landuse: "farmland" })).toBe("closed");
    expect(classifyArea({ landuse: "forest" })).toBe("green");
  });
});
