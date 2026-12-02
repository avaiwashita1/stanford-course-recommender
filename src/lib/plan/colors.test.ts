import { describe, expect, it } from "vitest";
import { assignColors, colorSlot, COURSE_COLORS } from "./colors";

describe("course colours", () => {
  it("gives a course the same colour every time, ignoring case", () => {
    expect(colorSlot("CS 221")).toBe(colorSlot("CS 221"));
    expect(colorSlot("cs 221")).toBe(colorSlot("CS 221"));
  });

  it("keeps a course's own colour when nothing clashes", () => {
    const alone = assignColors(["CS 221"]).get("CS 221");
    expect(alone).toBe(COURSE_COLORS[colorSlot("CS 221")]);
  });

  it("does not depend on the order courses are listed", () => {
    const a = assignColors(["CS 221", "CS 229", "MATH 51"]);
    const b = assignColors(["MATH 51", "CS 229", "CS 221"]);
    for (const id of a.keys()) expect(a.get(id)).toBe(b.get(id));
  });

  it("gives every course in a quarter a different colour while colours last", () => {
    const ids = Array.from({ length: COURSE_COLORS.length }, (_, i) => `CS ${100 + i}`);
    const colors = assignColors(ids);
    expect(new Set(colors.values()).size).toBe(COURSE_COLORS.length);
  });

  it("still colours every course when there are more courses than colours", () => {
    const ids = Array.from({ length: COURSE_COLORS.length + 3 }, (_, i) => `CS ${200 + i}`);
    expect(assignColors(ids).size).toBe(ids.length);
  });
});
