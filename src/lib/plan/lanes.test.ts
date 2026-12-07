import { describe, expect, it } from "vitest";
import { layoutLanes } from "./lanes";

const t = (h: number, m = 0) => h * 60 + m;

describe("layoutLanes", () => {
  it("gives non-overlapping blocks the full width", () => {
    expect(layoutLanes([{ start: t(9), end: t(10) }, { start: t(10), end: t(11) }])).toEqual([
      { lane: 0, lanes: 1 },
      { lane: 0, lanes: 1 },
    ]);
  });

  it("puts two overlapping blocks side by side", () => {
    expect(layoutLanes([{ start: t(13, 30), end: t(14, 50) }, { start: t(13, 30), end: t(14, 20) }])).toEqual([
      { lane: 1, lanes: 2 },
      { lane: 0, lanes: 2 },
    ]);
  });

  it("reuses a lane once it frees up, and sizes the whole group", () => {
    // A 9–11 overlaps B 9:30–10 and C 10:15–10:45; B and C don't overlap, so they share lane 1.
    expect(layoutLanes([{ start: t(9), end: t(11) }, { start: t(9, 30), end: t(10) }, { start: t(10, 15), end: t(10, 45) }])).toEqual([
      { lane: 0, lanes: 2 },
      { lane: 1, lanes: 2 },
      { lane: 1, lanes: 2 },
    ]);
  });

  it("uses three lanes when three blocks overlap at once", () => {
    const lanes = layoutLanes([{ start: t(9), end: t(10) }, { start: t(9), end: t(10) }, { start: t(9, 30), end: t(10, 30) }]);
    expect(lanes.map((l) => l.lanes)).toEqual([3, 3, 3]);
    expect(new Set(lanes.map((l) => l.lane)).size).toBe(3);
  });

  it("keeps separate groups independent", () => {
    const lanes = layoutLanes([{ start: t(9), end: t(10) }, { start: t(9), end: t(10) }, { start: t(15), end: t(16) }]);
    expect(lanes[2]).toEqual({ lane: 0, lanes: 1 });
  });
});
