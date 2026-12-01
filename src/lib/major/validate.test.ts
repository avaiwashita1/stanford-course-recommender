import { describe, expect, it } from "vitest";
import { isEntryKey, isPlacementTarget, isTrack, parseCustomEntry } from "./validate";

describe("major edit validation", () => {
  it("accepts known tracks, keys and slots only", () => {
    expect(isTrack("ai")).toBe(true);
    expect(isTrack("art")).toBe(false);
    expect(isEntryKey("CS 229")).toBe(true);
    expect(isEntryKey("custom:ab12")).toBe(true);
    expect(isEntryKey("cs229")).toBe(false); // must already be normalized
    expect(isEntryKey("<script>")).toBe(false);
    expect(isPlacementTarget("math.19")).toBe(true);
    expect(isPlacementTarget("excluded")).toBe(true);
    expect(isPlacementTarget("nope")).toBe(false);
  });

  it("validates custom entries", () => {
    expect(parseCustomEntry({ label: "AP Calculus BC", units: "10", tag: "ap", slotId: "math.19" }, "x1")).toEqual({
      id: "x1", label: "AP Calculus BC", units: 10, tag: "ap", slotId: "math.19", courseId: null,
    });
    expect(parseCustomEntry({ label: "", units: 3, tag: "ap", slotId: "math.19" }, "x")).toHaveProperty("error");
    expect(parseCustomEntry({ label: "X", units: 99, tag: "ap", slotId: "math.19" }, "x")).toHaveProperty("error");
    expect(parseCustomEntry({ label: "X", units: 3, tag: "bogus", slotId: "math.19" }, "x")).toHaveProperty("error");
    expect(parseCustomEntry({ label: "X", units: 3, tag: "transfer", slotId: "math.19", courseId: "math 51" }, "x")).toMatchObject({ courseId: "MATH 51" });
    expect(parseCustomEntry({ label: "AP", units: 10, tag: "ap", slotId: "math.19", alsoCovers: ["math.20"] }, "x")).toMatchObject({ alsoCovers: ["math.20"] });
    expect(parseCustomEntry({ label: "AP", units: 10, tag: "ap", slotId: "math.19", alsoCovers: ["nope"] }, "x")).toHaveProperty("error");
  });
});
