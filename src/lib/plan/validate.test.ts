import { describe, expect, it } from "vitest";
import { course, meeting, section } from "@/lib/catalog/test-helpers";
import { checkAddToPlan, checkScheduleToggle } from "./validate";
import type { PlannedEntry } from "./types";

const c = course({ id: "CS 107", terms: ["Winter"], sections: [section({ classId: 5, term: "Winter" })] });
const clash: PlannedEntry = { courseId: "MATH 51", title: "", term: "Winter", classId: 1, meetings: [meeting()], unitsMin: 5, unitsMax: 5, sectionLabel: null, inSchedule: true };

describe("checkAddToPlan", () => {
  it("accepts a valid, conflict-free section", () => {
    expect(checkAddToPlan(c, "Winter", 5, [])).toEqual({ ok: true });
  });
  it("rejects bad terms, sections and conflicts", () => {
    expect(checkAddToPlan(undefined, "Winter", 5, [])).toMatchObject({ ok: false });
    expect(checkAddToPlan(c, "Autumn", 5, [])).toMatchObject({ ok: false, message: "CS 107 isn't offered in Autumn." });
    expect(checkAddToPlan(c, "Winter", 99, [])).toMatchObject({ ok: false });
    expect(checkAddToPlan(c, "Winter", null, [])).toMatchObject({ ok: false, message: "Please choose a section." });
    expect(checkAddToPlan(c, "Winter", 5, [clash])).toEqual({ ok: false, message: "That time conflicts with MATH 51." });
  });
  it("doesn't check conflicts when just saving, or against saved (unchecked) courses", () => {
    expect(checkAddToPlan(c, "Winter", 5, [clash], false)).toEqual({ ok: true });
    expect(checkAddToPlan(c, "Winter", 5, [{ ...clash, inSchedule: false }])).toEqual({ ok: true });
  });

  it("blocks turning on a saved course that clashes with the schedule", () => {
    const saved: PlannedEntry = { ...clash, courseId: "CS 107", inSchedule: false };
    expect(checkScheduleToggle(saved, [clash, saved])).toEqual({ ok: false, message: "CS 107 clashes with MATH 51 in Winter. Uncheck it first." });
    expect(checkScheduleToggle(saved, [{ ...clash, inSchedule: false }, saved])).toEqual({ ok: true });
    expect(checkScheduleToggle(saved, [{ ...clash, term: "Spring" }, saved])).toEqual({ ok: true });
  });

  it("allows courses without listed sections", () => {
    const tba = course({ terms: ["Spring"], sections: [] });
    expect(checkAddToPlan(tba, "Spring", null, [])).toEqual({ ok: true });
  });
});
