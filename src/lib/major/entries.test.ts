import { describe, expect, it } from "vitest";
import { course } from "@/lib/catalog/test-helpers";
import { buildEntries } from "./entries";

describe("buildEntries", () => {
  it("combines record, plan and custom entries without duplicates", () => {
    const { entries, overrides } = buildEntries({
      myCourses: [
        { courseId: "CS 229", title: "Machine Learning", term: "2025-2026 Winter", status: "completed", source: "transcript", units: 4, letterGrade: true },
        { courseId: "CS 106A", title: "", term: null, status: "completed", source: "manual", units: null, letterGrade: null },
        { courseId: "ENGR 1", title: "", term: null, status: "withdrawn", source: "transcript", units: 0, letterGrade: null },
      ],
      planned: [
        { courseId: "CS 229", title: "", term: "Spring", classId: 1, meetings: [], unitsMin: 3, unitsMax: 4, sectionLabel: null, inSchedule: true },
        { courseId: "CS 221", title: "AI", term: "Autumn", classId: 2, meetings: [], unitsMin: 3, unitsMax: 4, sectionLabel: null, inSchedule: true },
      ],
      catalog: new Map([
        ["CS 229", course({ id: "CS 229", crossListings: ["STATS 229"] })],
        ["CS 106A", course({ id: "CS 106A", unitsMax: 5 })],
      ]),
      custom: [{ id: "ap1", label: "AP Calculus BC", units: 10, tag: "ap", slotId: "math.19" }],
      placements: { "CS 229": "ai.b1" },
    });
    expect(entries.map((e) => [e.key, e.status, e.units])).toEqual([
      ["CS 229", "completed", 4],
      ["CS 106A", "completed", 5], // manual: catalog units
      ["CS 221", "planned", 4],
      ["custom:ap1", "custom", 10],
    ]);
    expect(entries[0].crossListings).toEqual(["STATS 229"]);
    expect(overrides.placements).toEqual({ "CS 229": "ai.b1", "custom:ap1": "math.19" });
  });
});
