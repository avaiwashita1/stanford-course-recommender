import { describe, expect, it } from "vitest";
import { course, meeting, section } from "@/lib/catalog/test-helpers";
import { checkAddToPlan, checkScheduleToggle, overlapNote, scheduleOverlaps } from "./validate";
import type { PlannedEntry } from "./types";

const c = course({ id: "CS 107", terms: ["Winter"], sections: [section({ classId: 5, term: "Winter" })] });
const clash: PlannedEntry = { courseId: "MATH 51", title: "", term: "Winter", classId: 1, meetings: [meeting()], unitsMin: 5, unitsMax: 5, sectionLabel: null, inSchedule: true };

describe("checkAddToPlan", () => {
  it("accepts a valid section", () => {
    expect(checkAddToPlan(c, "Winter", 5, [])).toEqual({ ok: true, overlaps: [] });
  });
  it("rejects bad courses, terms and sections", () => {
    expect(checkAddToPlan(undefined, "Winter", 5, [])).toMatchObject({ ok: false });
    expect(checkAddToPlan(c, "Autumn", 5, [])).toMatchObject({ ok: false, message: "CS 107 isn't offered in Autumn." });
    expect(checkAddToPlan(c, "Winter", 99, [])).toMatchObject({ ok: false });
    expect(checkAddToPlan(c, "Winter", null, [])).toMatchObject({ ok: false, message: "Please choose a section." });
  });
  it("allows overlapping courses in the schedule and reports the overlap", () => {
    expect(checkAddToPlan(c, "Winter", 5, [clash])).toEqual({ ok: true, overlaps: ["MATH 51"] });
  });
  it("reports no overlap when just saving, or against saved (unchecked) courses", () => {
    expect(checkAddToPlan(c, "Winter", 5, [clash], false)).toEqual({ ok: true, overlaps: [] });
    expect(checkAddToPlan(c, "Winter", 5, [{ ...clash, inSchedule: false }])).toEqual({ ok: true, overlaps: [] });
  });
  it("allows courses without listed sections", () => {
    const tba = course({ terms: ["Spring"], sections: [] });
    expect(checkAddToPlan(tba, "Spring", null, [])).toEqual({ ok: true, overlaps: [] });
  });
});

describe("checkScheduleToggle", () => {
  const saved: PlannedEntry = { ...clash, courseId: "CS 107", inSchedule: false };
  it("lets a saved course into the schedule even when it overlaps, and says so", () => {
    expect(checkScheduleToggle(saved, [clash, saved])).toEqual({ ok: true, overlaps: ["MATH 51"] });
  });
  it("ignores saved courses and other quarters", () => {
    expect(scheduleOverlaps(saved, [{ ...clash, inSchedule: false }, saved])).toEqual([]);
    expect(scheduleOverlaps(saved, [{ ...clash, term: "Spring" }, saved])).toEqual([]);
  });
  it("rejects a course that isn't in the plan", () => {
    expect(checkScheduleToggle(undefined, [])).toMatchObject({ ok: false });
  });
});

describe("overlapNote", () => {
  it("lists overlapping courses", () => {
    expect(overlapNote([])).toBe("");
    expect(overlapNote(["CS 177"])).toBe(" It overlaps CS 177.");
    expect(overlapNote(["CS 177", "CS 238", "MATH 51"])).toBe(" It overlaps CS 177, CS 238 and MATH 51.");
  });
});
