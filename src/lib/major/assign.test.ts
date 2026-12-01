import { describe, expect, it } from "vitest";
import { assignCourses } from "./assign";
import { SHEETS } from "./sheets/tracks";
import { entry } from "./test-helpers";

const placed = (r: ReturnType<typeof assignCourses>) =>
  Object.fromEntries([...r.placements].map(([slot, p]) => [slot, p.entry.courseId]));

describe("assignCourses", () => {
  it("fills fixed slots and never double counts", () => {
    const r = assignCourses(SHEETS.ai, [entry("CS 221"), entry("CS 107"), entry("MATH 51"), entry("CS 103", { units: 5 })]);
    expect(placed(r)).toMatchObject({ "ai.a": "CS 221", "core.107": "CS 107", "math.elective1": "MATH 51", "math.cs103": "CS 103" });
    const keys = [...r.placements.values()].map((p) => p.entry.key);
    expect(new Set(keys).size).toBe(keys.length);
  });

  it("puts a course in the scarce slot it is needed for (CS 124 to Track B, not a general elective)", () => {
    const r = assignCourses(SHEETS.ai, [entry("CS 124"), entry("CS 229"), entry("CS 144")]);
    expect(Object.values(placed(r)).sort()).toEqual(["CS 124", "CS 144", "CS 229"]);
    expect([r.placements.get("ai.b1")?.entry.courseId, r.placements.get("ai.b2")?.entry.courseId].sort()).toEqual(["CS 124", "CS 229"]);
  });

  it("enforces 'each from a different area' for AI Track B", () => {
    // CS 229 and CS 228 are both AI Methods: only one may count as Track B.
    const r = assignCourses(SHEETS.ai, [entry("CS 229"), entry("CS 228")]);
    const b = [r.placements.get("ai.b1"), r.placements.get("ai.b2")].filter(Boolean);
    expect(b).toHaveLength(1);
    // the other still counts, as Track C or an elective
    expect(Object.values(placed(r))).toContain("CS 228");
  });

  it("picks one Computer Engineering concentration", () => {
    const r = assignCourses(SHEETS.compeng, [entry("CS 144"), entry("CS 140E"), entry("CS 244C"), entry("EE 109")]);
    expect([r.placements.get("ce.c1")?.entry.courseId, r.placements.get("ce.c2")?.entry.courseId, r.placements.get("ce.c3")?.entry.courseId]).toEqual(["CS 140E", "CS 144", "CS 244C"]);
    expect(r.variantLabels["ce.c1"]).toBe("Networking");
    expect(r.unplaced.map((e) => e.courseId)).toEqual(["EE 109"]);
  });

  it("prefers completed courses over planned ones for the same slot", () => {
    const r = assignCourses(SHEETS.systems, [entry("CS 112", { status: "planned" }), entry("CS 140E")]);
    expect(r.placements.get("sy.a")?.entry.courseId).toBe("CS 140E");
  });

  it("honors pins and exclusions", () => {
    const r = assignCourses(SHEETS.ai, [entry("CS 229"), entry("CS 107")], {
      placements: { "CS 229": "ai.e1", "CS 107": "excluded" },
    });
    expect(r.placements.get("ai.e1")).toMatchObject({ how: "pinned", entry: { courseId: "CS 229" } });
    expect(r.placements.get("core.107")).toBeUndefined();
    expect(r.excluded.map((e) => e.courseId)).toEqual(["CS 107"]);
  });

  it("ignores pins to slots that aren't on this track (depth edits are per track)", () => {
    const r = assignCourses(SHEETS.systems, [entry("CS 229")], { placements: { "CS 229": "ai.b1" } });
    expect(r.placements.get("ai.b1")).toBeUndefined();
    expect(Object.values(placed(r))).toContain("CS 229"); // re-auto-filled for this track
  });

  it("uses cross-listings, unit rules and exclusions", () => {
    const r = assignCourses(SHEETS.ai, [entry("STATS 116"), entry("CS 293", { units: 2 }), entry("PHYS 41"), entry("PHYS 21")]);
    expect(Object.values(placed(r))).not.toContain("CS 293"); // needs 3+ units
    expect(r.placements.get("science.elective")).toBeUndefined(); // a second mechanics course can't be the elective
    const x = assignCourses(SHEETS.ai, [entry("STATS 229", { crossListings: ["CS 229"] })]);
    expect(Object.values(placed(x))).toContain("STATS 229");
  });

  it("does not auto-place S/CR courses (but honors a pin)", () => {
    const r = assignCourses(SHEETS.theory, [entry("CS 255", { letterGrade: false })]);
    expect(r.placements.size).toBe(0);
    expect(r.unplaced.map((e) => e.courseId)).toEqual(["CS 255"]);
    const pinned = assignCourses(SHEETS.theory, [entry("CS 255", { letterGrade: false })], { placements: { "CS 255": "th.b" } });
    expect(pinned.placements.get("th.b")?.entry.courseId).toBe("CS 255");
  });

  it("uses external lists (TiS) when provided", () => {
    const r = assignCourses(SHEETS.ai, [entry("PHIL 2")], undefined, { TIS: new Set(["PHIL 2"]) });
    expect(r.placements.get("tis.1")?.entry.courseId).toBe("PHIL 2");
  });
});
