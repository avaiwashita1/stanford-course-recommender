import { describe, expect, it } from "vitest";
import { computeProgress } from "./progress";
import { EXTERNAL_LISTS, ENGR_FUNDAMENTALS_2026_27, SOE_SCIENCE_2026_27, TIS_2026_27 } from "./external-lists";
import { SHEETS } from "./sheets/tracks";
import { entry } from "./test-helpers";

const slotOf = (p: ReturnType<typeof computeProgress>, courseId: string) =>
  p.sections.flatMap((s) => s.slots).find((s) => s.entry?.courseId === courseId)?.slot.id;

describe("ughb.stanford.edu lists (2026-27)", () => {
  it("contains the expected courses", () => {
    expect(TIS_2026_27.size).toBe(37); // 36 table rows; ENERGY 177A+B is two codes
    expect(TIS_2026_27.has("CS 182")).toBe(true);
    expect(TIS_2026_27.has("PHIL 2")).toBe(false);
    expect(SOE_SCIENCE_2026_27.has("CHEM 31A")).toBe(true);
    expect(ENGR_FUNDAMENTALS_2026_27.has("ENGR 40M")).toBe(true);
  });

  it("fills TiS and the science elective automatically", () => {
    const p = computeProgress(SHEETS.ai, [entry("CS 182", { units: 5 }), entry("CHEM 31A", { units: 5 }), entry("PHYSICS 41"), entry("PHYSICS 43")], undefined, EXTERNAL_LISTS);
    expect(slotOf(p, "CS 182")).toBe("tis.1");
    expect(slotOf(p, "CHEM 31A")).toBe("science.elective");
  });

  it("keeps the science elective rules (3+ units, no second mechanics/E&M)", () => {
    const p = computeProgress(SHEETS.ai, [entry("PHYSICS 42", { units: 1 }), entry("PHYSICS 41"), entry("PHYSICS 21")], undefined, EXTERNAL_LISTS);
    expect(slotOf(p, "PHYSICS 42")).toBeUndefined();
    expect(slotOf(p, "PHYSICS 21")).toBeUndefined();
  });

  it("CompBio's fundamentals elective excludes CS 106 courses", () => {
    const p = computeProgress(SHEETS.compbio, [entry("CS 106B", { units: 5 }), entry("CS 106A", { units: 5 }), entry("ENGR 40M", { units: 5 })], undefined, EXTERNAL_LISTS);
    expect(slotOf(p, "CS 106A")).toBeUndefined();
    expect(slotOf(p, "ENGR 40M")).toBe("cb.fund.elective");
  });
});
