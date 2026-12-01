import { describe, expect, it } from "vitest";
import { computeProgress } from "./progress";
import { SHEETS } from "./sheets/tracks";
import { entry } from "./test-helpers";

const section = (p: ReturnType<typeof computeProgress>, id: string) => p.sections.find((s) => s.section.id === id)!;

describe("computeProgress", () => {
  it("tallies units and courses, separating planned courses", () => {
    const p = computeProgress(SHEETS.systems, [entry("CS 107", { units: 5 }), entry("CS 111", { units: 5 }), entry("CS 161", { units: 5, status: "planned" })]);
    const core = section(p, "core");
    expect(core.done).toEqual({ units: 10, courses: 2, requiredFilled: 2 });
    expect(core.withPlan).toEqual({ units: 15, courses: 3, requiredFilled: 3 });
    expect(core.complete).toBe(false);
    expect(core.completeWithPlan).toBe(true);
    expect(p.totals.find((t) => t.label.startsWith("CS Core"))).toMatchObject({ done: 10, withPlan: 15, minUnits: 43 });
  });

  it("warns about S/CR courses and 5-unit requirements", () => {
    const p = computeProgress(SHEETS.theory, [entry("CS 255", { letterGrade: false }), entry("CS 161", { units: 4 })], {
      placements: { "CS 255": "th.b" }, // only shown on the sheet if the student puts it there
    });
    const all = p.sections.flatMap((s) => s.slots.flatMap((x) => x.warnings));
    expect(all.some((w) => w.includes("CS 255 was taken S/CR"))).toBe(true);
    expect(all).toContain("CS 161 must be taken for 5 units (you have 4).");
  });

  it("warns when CS 157 and PHIL 151 are both used as Math electives", () => {
    const p = computeProgress(SHEETS.ai, [entry("CS 157"), entry("PHIL 151")], {
      placements: { "CS 157": "math.elective1", "PHIL 151": "math.elective2" },
    });
    expect(section(p, "math").warnings[0]).toContain("CS 157 + PHIL 151");
  });

  it("caps MATH 51 + CME 100 at 8 units together", () => {
    const p = computeProgress(SHEETS.ai, [entry("MATH 51", { units: 5 }), entry("CME 100", { units: 5 })]);
    const math = section(p, "math");
    expect(math.done.units).toBe(8);
    expect(math.warnings.some((w) => w.includes("only 8 units"))).toBe(true);
  });

  it("caps CS 195 at 4 units", () => {
    const p = computeProgress(SHEETS.unspec, [entry("CS 195", { units: 6 })]);
    const slot = p.sections.flatMap((s) => s.slots).find((s) => s.entry?.courseId === "CS 195")!;
    expect(slot.countedUnits).toBe(4);
    expect(slot.warnings).toContain("CS 195 counts for at most 4 units.");
  });

  it("warns when a student drags two same-area courses into AI Track B", () => {
    const p = computeProgress(SHEETS.ai, [entry("CS 229"), entry("CS 228")], { placements: { "CS 229": "ai.b1", "CS 228": "ai.b2" } });
    expect(section(p, "depth").warnings).toContain("Track Requirement B needs two courses from different areas; both of yours are AI Methods.");
  });

  it("warns when a pinned course isn't on the slot's list, and when concentrations are mixed", () => {
    const p = computeProgress(SHEETS.compeng, [entry("CS 229"), entry("EE 109"), entry("CS 144")], {
      placements: { "CS 229": "ce.a1", "EE 109": "ce.c1", "CS 144": "ce.c2" },
    });
    const a1 = p.sections.flatMap((s) => s.slots).find((s) => s.slot.id === "ce.a1")!;
    expect(a1.warnings[0]).toBe("CS 229 isn't on the approved list for this slot. You'll need an approved petition for it to count.");
    expect(section(p, "depth").warnings).toContain("Track Requirement C courses must all come from one concentration.");
  });

  it("explains the TiS year rule instead of asking for a petition", () => {
    const p = computeProgress(SHEETS.ai, [entry("PHIL 2")], { placements: { "PHIL 2": "tis.1" } }, { TIS: new Set(["CS 182"]) });
    const tis = p.sections.find((s) => s.section.id === "tis")!.slots[0];
    expect(tis.warnings).toEqual(["PHIL 2 isn't on the 2026-27 TiS list. It still counts if it was on the TiS list the year you took it."]);
  });

  it("allows one humanities replacement, warns about a second", () => {
    const h = (id: string) => entry(`custom:${id}`, { courseId: null, status: "custom", tag: "humanities", label: id });
    const p = computeProgress(SHEETS.theory, [h("a"), h("b")], { placements: { "custom:a": "th.e1", "custom:b": "th.e2" } });
    expect(p.warnings).toContain("Only one track elective may be replaced with a Humanities course.");
  });

  it("lets AP credit cover several slots, counting its units once", () => {
    const ap = entry("custom:ap", { courseId: null, status: "custom", tag: "ap", label: "AP Calculus BC", units: 10, alsoCovers: ["math.20"] });
    const p = computeProgress(SHEETS.ai, [ap, entry("MATH 21", { units: 4 })], { placements: { "custom:ap": "math.19" } });
    const math = section(p, "math");
    expect(math.slots.filter((s) => s.entry?.key === "custom:ap").map((s) => [s.slot.id, s.cover, s.countedUnits])).toEqual([
      ["math.19", false, 10],
      ["math.20", true, 0],
    ]);
    expect(math.done.units).toBe(14);
    expect(math.done.courses).toBe(2);
  });

  it("warns about mixing BIO and HUMBIO in Computational Biology", () => {
    const p = computeProgress(SHEETS.compbio, [entry("BIO 82"), entry("HUMBIO 2A")], {
      placements: { "BIO 82": "cb.bio1", "HUMBIO 2A": "cb.bio2" },
    });
    expect(section(p, "science").warnings[0]).toContain("not a mix");
  });
});
