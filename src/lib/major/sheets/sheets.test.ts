import { describe, expect, it } from "vitest";
import { SHEETS } from "./tracks";

describe("program sheet definitions", () => {
  it("has all nine 2026-2027 tracks", () => {
    expect(Object.keys(SHEETS).sort()).toEqual(["ai", "compbio", "compeng", "hci", "info", "systems", "theory", "unspec", "viscomp"]);
  });

  it("uses unique slot ids within each sheet, and every slot accepts something", () => {
    for (const sheet of Object.values(SHEETS)) {
      const ids = sheet.sections.flatMap((s) => s.slots.map((x) => x.id));
      expect(new Set(ids).size, sheet.track).toBe(ids.length);
      for (const s of sheet.sections.flatMap((x) => x.slots)) {
        expect(s.accepts.length > 0 || Boolean(s.list), `${sheet.track} ${s.id}`).toBe(true);
      }
    }
  });

  it("matches the sheets' unit minimums", () => {
    const min = (t: keyof typeof SHEETS, id: string) => SHEETS[t].sections.find((s) => s.id === id)?.minUnits;
    expect(min("ai", "math")).toBe(26);
    expect(min("compbio", "math")).toBe(20);
    expect(min("compbio", "science")).toBe(12);
    expect(min("compbio", "fundamentals")).toBe(8);
    expect(min("systems", "depth")).toBe(25);
    expect(SHEETS.systems.sections.find((s) => s.id === "depth")?.minCourses).toBe(7);
  });

  it("parses the general elective list including special notes", () => {
    const opt = SHEETS.unspec.sections.find((s) => s.id === "depth")!.slots.find((s) => s.id === "un.opt")!;
    const codes = opt.accepts.map((m) => m.code);
    expect(codes).toContain("PHIL 151");
    expect(codes).toContain("DATASCI 112");
    expect(opt.accepts.find((m) => m.code === "CS 248")?.anySuffix).toBe(true);
    expect(opt.accepts.find((m) => m.code === "CS 293")?.minUnits).toBe(3);
    expect(codes.length).toBe(115); // 114 entries on the sheet + PHIL 151 from "157 (or PHIL 151)"
  });
});
