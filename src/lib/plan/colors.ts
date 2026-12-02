// Fixed colour per course, shared by the My plan list and the weekly calendar.
// A course keeps its colour wherever it appears; if two courses in the same quarter
// land on the same colour, the later one (by code) moves to the next free colour.

export const COURSE_COLORS = [
  { block: "bg-red-100 border-red-300 text-red-950", swatch: "bg-red-300" },
  { block: "bg-blue-100 border-blue-300 text-blue-950", swatch: "bg-blue-300" },
  { block: "bg-green-100 border-green-300 text-green-950", swatch: "bg-green-300" },
  { block: "bg-amber-100 border-amber-300 text-amber-950", swatch: "bg-amber-300" },
  { block: "bg-purple-100 border-purple-300 text-purple-950", swatch: "bg-purple-300" },
  { block: "bg-teal-100 border-teal-300 text-teal-950", swatch: "bg-teal-300" },
  { block: "bg-pink-100 border-pink-300 text-pink-950", swatch: "bg-pink-300" },
  { block: "bg-sky-100 border-sky-300 text-sky-950", swatch: "bg-sky-300" },
] as const;

export type CourseColor = (typeof COURSE_COLORS)[number];

/** Stable slot for a course code (FNV-1a hash). */
export function colorSlot(courseId: string): number {
  let h = 0x811c9dc5;
  for (const ch of courseId.toUpperCase()) {
    h ^= ch.charCodeAt(0);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h % COURSE_COLORS.length;
}

/** Colours for one quarter's courses: each course's own slot, moved along only on a clash. */
export function assignColors(courseIds: readonly string[]): Map<string, CourseColor> {
  const out = new Map<string, CourseColor>();
  const used = new Set<number>();
  for (const id of [...new Set(courseIds)].sort()) {
    let slot = colorSlot(id);
    for (let i = 0; i < COURSE_COLORS.length && used.has(slot); i++) slot = (slot + 1) % COURSE_COLORS.length;
    used.add(slot);
    out.set(id, COURSE_COLORS[slot]);
  }
  return out;
}
