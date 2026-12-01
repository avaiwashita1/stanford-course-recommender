import { describe, expect, it } from "vitest";
import { course } from "@/lib/catalog/test-helpers";
import { courseImpacts, shortLabel, type MajorContext } from "./impact";
import { SHEETS } from "./sheets/tracks";
import { entry } from "./test-helpers";

const ctx = (track: keyof typeof SHEETS, entries = [entry("CS 124", { units: 4 })]): MajorContext => ({
  sheet: SHEETS[track],
  entries,
  overrides: { placements: {} },
  lists: {},
  trackChosen: true,
});

describe("courseImpacts", () => {
  it("finds the requirement a course would fill", () => {
    const m = courseImpacts(ctx("ai"), [course({ id: "CS 221" }), course({ id: "CS 229" })]);
    expect(m.get("CS 221")).toMatchObject({ slotLabel: "CS 221 AI: Principles and Techniques", fillsRequired: true, helps: true });
    expect(m.get("CS 229")).toMatchObject({ sectionTitle: "Depth: Track and Electives", fillsRequired: true });
  });

  it("labels a second-area course as Track B (the scarce slot), not Track C", () => {
    const m = courseImpacts(ctx("ai"), [course({ id: "CS 131" })]);
    expect(m.get("CS 131")?.slotLabel).toBe("Track Requirement B");
  });

  it("respects 'different areas': a second NLP course can't fill Track B but still counts as Track C", () => {
    const m = courseImpacts(ctx("ai"), [course({ id: "CS 224N" })]);
    expect(m.get("CS 224N")?.slotLabel).toBe("Track Requirement C");
  });

  it("returns nothing for courses that don't fit the track or are already on the sheet", () => {
    const m = courseImpacts(ctx("ai"), [course({ id: "ARTSTUDI 170" }), course({ id: "CS 124" }), course({ id: "LING 284", crossListings: ["CS 124"] })]);
    expect(m.size).toBe(0);
  });

  it("does not claim to help when the only open spot is optional and the section is already full", () => {
    // Fill every required Theory depth slot + units, then test an extra general elective.
    // (Not CS 157: it would rightly be used as a Math elective instead.)
    const full = ["CS 154", "CS 168", "CS 255", "CS 261", "CS 143", "CS 151", "CS 149"].map((c) => entry(c, { units: 4 }));
    const m = courseImpacts(ctx("theory", full), [course({ id: "CS 144", unitsMax: 4 })]);
    // (The engine may swap it with another elective; either way nothing new is filled.)
    expect(m.get("CS 144")).toMatchObject({ fillsRequired: false, helps: false });
  });
});

describe("shortLabel", () => {
  it("removes sheet note references", () => {
    expect(shortLabel("Track Requirement B (note 4)")).toBe("Track Requirement B");
    expect(shortLabel("CS 124 From Languages to Information (Track Requirement A)")).toBe("CS 124 From Languages to Information");
  });
});
