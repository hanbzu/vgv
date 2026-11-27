import { describe, it, expect } from "vitest";
import { nextLight } from "src/lib/light";

describe("nextLight", () => {
  it("cycles red → green → yellow → red", () => {
    expect(nextLight("red")).toBe("green");
    expect(nextLight("green")).toBe("yellow");
    expect(nextLight("yellow")).toBe("red");
  });
});
