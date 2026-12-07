// Server-side checks before adding a course to the plan (never trust the browser).
// Time overlaps are allowed: students often keep two clashing courses while deciding
// (like Oncourse). We only report them so the UI can say so.
import { TERMS, type Course, type Term } from "@/lib/catalog/types";
import { conflictingCourses, meetingsOverlap } from "./conflicts";
import type { PlannedEntry } from "./types";

export type AddCheck = { ok: true; overlaps: string[] } | { ok: false; message: string };

/**
 * Validates the quarter and section. When the course goes into the schedule, also lists the
 * scheduled courses it overlaps (not an error).
 */
export function checkAddToPlan(
  course: Course | undefined,
  term: string,
  classId: number | null,
  planned: PlannedEntry[],
  inSchedule = true,
): AddCheck {
  if (!course) return { ok: false, message: "That course isn't in this year's catalog." };
  if (!(TERMS as string[]).includes(term) || !course.terms.includes(term as Term)) {
    return { ok: false, message: `${course.id} isn't offered in ${term}.` };
  }
  const primary = course.sections.filter((s) => s.primary && s.term === term);
  if (classId === null) {
    if (primary.length > 0) return { ok: false, message: "Please choose a section." };
    return { ok: true, overlaps: [] };
  }
  const section = primary.find((s) => s.classId === classId);
  if (!section) return { ok: false, message: "That section doesn't exist." };
  const overlaps = inSchedule ? conflictingCourses(section, planned.filter((p) => p.inSchedule), course.id) : [];
  return { ok: true, overlaps };
}

/** Scheduled courses in the same quarter whose meeting times overlap this entry's. */
export function scheduleOverlaps(entry: PlannedEntry, planned: PlannedEntry[]): string[] {
  return planned
    .filter((p) => p.inSchedule && p.courseId !== entry.courseId && p.term === entry.term)
    .filter((p) => p.meetings.some((m) => entry.meetings.some((n) => meetingsOverlap(m, n))))
    .map((p) => p.courseId);
}

/** Can a saved course be put in the schedule? Always, if it's in the plan; overlaps are reported. */
export function checkScheduleToggle(entry: PlannedEntry | undefined, planned: PlannedEntry[]): AddCheck {
  if (!entry) return { ok: false, message: "That course isn't in your plan." };
  return { ok: true, overlaps: scheduleOverlaps(entry, planned) };
}

/** "It overlaps CS 177." / "It overlaps CS 177 and CS 238." / "" */
export function overlapNote(overlaps: string[]): string {
  if (overlaps.length === 0) return "";
  const list = overlaps.length === 1 ? overlaps[0] : `${overlaps.slice(0, -1).join(", ")} and ${overlaps.at(-1)}`;
  return ` It overlaps ${list}.`;
}
