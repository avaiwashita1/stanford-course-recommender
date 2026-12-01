import { describe, expect, it } from "vitest";
import { codeMatches, parseList } from "./matchers";

describe("parseList", () => {
  it("parses departments, bare numbers and notes like the program sheets", () => {
    expect(parseList("112, 157 (or PHIL 151), 195 (max 4 units), 247 (any suffix), 293 (for 3+ units); CEE 342; EE 108, 180")).toEqual([
      { code: "CS 112" },
      { code: "CS 157" },
      { code: "PHIL 151" },
      { code: "CS 195" },
      { code: "CS 247", anySuffix: true },
      { code: "CS 293", minUnits: 3 },
      { code: "CEE 342" },
      { code: "EE 108" },
      { code: "EE 180" },
    ]);
  });
  it("handles explicit departments, odd spacing and 'three or more' notes", () => {
    expect(parseList("Math 51, 52; CS. 157; CS131, 231N; Stats 315A; 377 (any suffix for three or more units)")).toEqual([
      { code: "MATH 51" },
      { code: "MATH 52" },
      { code: "CS 157" },
      { code: "CS 131" },
      { code: "CS 231N" },
      { code: "STATS 315A" },
      { code: "STATS 377", anySuffix: true, minUnits: 3 }, // bare numbers inherit the last department
    ]);
  });

  it("maps sheet department names to catalog names", () => {
    expect(parseList("PHYS 41; BIOMEDIN 214")).toEqual([{ code: "PHYSICS 41" }, { code: "BIOMEDIN 214" }, { code: "BMDS 214" }]);
  });
});

describe("codeMatches", () => {
  it("matches exact codes, suffixes and cross-listings", () => {
    expect(codeMatches(["CS 247B"], { code: "CS 247", anySuffix: true })).toBe(true);
    expect(codeMatches(["CS 2470"], { code: "CS 247", anySuffix: true })).toBe(false);
    expect(codeMatches(["CS 247B"], { code: "CS 247" })).toBe(false);
    expect(codeMatches(["STATS 229", "CS 229"], { code: "CS 229" })).toBe(true);
  });
});
