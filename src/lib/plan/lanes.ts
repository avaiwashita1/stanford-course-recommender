// Side-by-side layout for overlapping calendar blocks (like Oncourse): blocks that overlap in
// time share the day's width, each in its own lane.

export interface Interval {
  start: number; // minutes since midnight
  end: number;
}

export interface Lane {
  /** 0-based column within its overlap group. */
  lane: number;
  /** Number of columns in its overlap group (1 when it overlaps nothing). */
  lanes: number;
}

/** Returns one Lane per input interval, in input order. */
export function layoutLanes(intervals: readonly Interval[]): Lane[] {
  const order = intervals.map((_, i) => i).sort((a, b) => intervals[a].start - intervals[b].start || intervals[a].end - intervals[b].end);
  const out: Lane[] = intervals.map(() => ({ lane: 0, lanes: 1 }));

  let group: number[] = [];
  let laneEnds: number[] = []; // end time of the last block in each lane of the current group
  let groupEnd = -Infinity;
  const closeGroup = () => {
    for (const i of group) out[i].lanes = laneEnds.length;
    group = [];
    laneEnds = [];
  };

  for (const i of order) {
    const { start, end } = intervals[i];
    if (start >= groupEnd) closeGroup(); // touches nothing still running: start a new group
    let lane = laneEnds.findIndex((e) => e <= start);
    if (lane === -1) lane = laneEnds.push(end) - 1;
    else laneEnds[lane] = end;
    out[i].lane = lane;
    group.push(i);
    groupEnd = Math.max(start >= groupEnd ? end : groupEnd, end);
  }
  closeGroup();
  return out;
}
