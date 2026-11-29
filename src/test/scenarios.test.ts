import { describe, it, expect } from "vitest";
import { applyChanges, availableScenarios, changesFor, type Change } from "src/lib/scenarios";

const OSM = `<osm>
  <way id="1"><nd ref="10"/><nd ref="11"/><tag k="highway" v="residential"/><tag k="name" v="Carrer A"/><tag k="access" v="yes"/></way>
  <way id="2"><nd ref="11"/><nd ref="12"/><tag k="highway" v="residential"/><tag k="name" v="Carrer A"/></way>
  <way id="3"><tag k="highway" v="living_street"/><tag k="name" v="Carrer B"/></way>
  <way id="4"><tag k="building" v="yes"/><tag k="name" v="Carrer A"/></way>
</osm>`;

const change = (over: Partial<Change>): Change => ({
  escola: "1",
  qui: "ajuntament",
  carrer: "Carrer A",
  canvis: {},
  font: "",
  ...over,
});

/** The tags of a way in OSM XML */
function tagsOf(xml: string, id: string): Record<string, string> {
  const way = new DOMParser().parseFromString(xml, "application/xml").querySelector(`way[id="${id}"]`)!;
  return Object.fromEntries([...way.querySelectorAll("tag")].map((t) => [t.getAttribute("k"), t.getAttribute("v")]));
}

describe("changesFor", () => {
  const all = [
    change({ qui: "revolta", carrer: "R" }),
    change({ carrer: "C" }),
    change({ escola: "2", carrer: "other" }),
  ];

  it("gives nothing for today, the council's for the commitment, and both for the request, council first", () => {
    expect(changesFor(all, "1", "ara")).toEqual([]);
    expect(changesFor(all, "1", "compromis").map((c) => c.carrer)).toEqual(["C"]);
    expect(changesFor(all, "1", "demanem").map((c) => c.carrer)).toEqual(["C", "R"]);
  });
});

describe("applyChanges", () => {
  it("sets, replaces and removes tags on every street way with that name, and nothing else", () => {
    const { xml, status } = applyChanges(OSM, [
      change({ canvis: { highway: "living_street", motor_vehicle: "destination", access: null } }),
    ]);
    for (const id of ["1", "2"])
      expect(tagsOf(xml, id)).toEqual({ highway: "living_street", name: "Carrer A", motor_vehicle: "destination" });
    expect(tagsOf(xml, "4")).toEqual({ building: "yes", name: "Carrer A" });
    expect(status[0]).toMatchObject({ ways: 2, done: false });
  });

  it("marks a change done when OSM already has it", () => {
    const { status } = applyChanges(OSM, [change({ carrer: "Carrer B", canvis: { highway: "living_street" } })]);
    expect(status[0]).toMatchObject({ ways: 1, done: true });
  });

  it("reports a street name it cannot find", () => {
    const { status } = applyChanges(OSM, [change({ carrer: "Carrer Z", canvis: { highway: "pedestrian" } })]);
    expect(status[0]).toMatchObject({ ways: 0, done: false, problems: ["no hi ha cap carrer «Carrer Z» a OSM"] });
  });

  it("changes only the listed ways of a stretch, and writes down their end points", () => {
    const { xml, status, ends } = applyChanges(OSM, [change({ vies: [2], canvis: { highway: "pedestrian" } })]);
    expect(tagsOf(xml, "1").highway).toBe("residential");
    expect(tagsOf(xml, "2").highway).toBe("pedestrian");
    expect(status[0]).toMatchObject({ ways: 1, problems: [] });
    expect(ends).toEqual({ "2": ["11", "12"] });
  });

  it("finds a problem when a listed way is gone, is another street, or was cut", () => {
    const { status, ends } = applyChanges(OSM, [change({ vies: [9, 3, 2], canvis: { highway: "pedestrian" } })], {
      "2": ["11", "13"],
    });
    expect(status[0].problems).toEqual([
      "la via 9 ja no és a OSM",
      "la via 3 no és cap tram de «Carrer A»",
      "la via 2 s'ha tallat o allargat a OSM",
    ]);
    expect(status[0]).toMatchObject({ ways: 0, done: false });
    expect(ends).toEqual({ "2": ["11", "13"] });
  });

  it("lets a later change override an earlier one", () => {
    const { xml } = applyChanges(OSM, [
      change({ canvis: { highway: "living_street" } }),
      change({ qui: "revolta", canvis: { highway: "pedestrian" } }),
    ]);
    expect(tagsOf(xml, "1").highway).toBe("pedestrian");
  });

  it("judges each change against today's OSM, not against earlier changes", () => {
    const { status } = applyChanges(OSM, [
      change({ canvis: { highway: "living_street" } }),
      change({ canvis: { highway: "living_street" } }),
    ]);
    expect(status.map((s) => s.done)).toEqual([false, false]);
  });
});

describe("availableScenarios", () => {
  it("offers a scenario only when some change is behind it", () => {
    expect(availableScenarios([])).toEqual(["ara"]);
    expect(availableScenarios([change({ qui: "revolta" })])).toEqual(["ara", "demanem"]);
    expect(availableScenarios([change({})])).toEqual(["ara", "compromis", "demanem"]);
  });
});
