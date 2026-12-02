// Server-side checks before adding a course to the plan (never trust the browser).
import { TERMS, type Course, type Term } from "@/lib/catalog/types";
import { conflictingCourses, meetingsOverlap } from "./conflicts";
import type { PlannedEntry } from "./types";

export type AddCheck = { ok: true } | { ok: false; message: string };

/**
 * @param planned the student's plan; only courses in the schedule are checked for conflicts
 * @param inSchedule whether the course is being added to the schedule (false = just saved, no conflict check)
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
    return { ok: true };
  }
  const section = primary.find((s) => s.classId === classId);
  if (!section) return { ok: false, message: "That section doesn't exist." };
  if (!inSchedule) return { ok: true };
  const clashes = conflictingCourses(section, planned.filter((p) => p.inSchedule), course.id);
  if (clashes.length) return { ok: false, message: `That time conflicts with ${clashes.join(", ")}.` };
  return { ok: true };
}

/** Can a saved course be turned on in the schedule? (It must not clash with scheduled courses.) */
export function checkScheduleToggle(entry: PlannedEntry | undefined, planned: PlannedEntry[]): AddCheck {
  if (!entry) return { ok: false, message: "That course isn't in your plan." };
  const clashes = planned
    .filter((p) => p.inSchedule && p.courseId !== entry.courseId && p.term === entry.term)
    .filter((p) => p.meetings.some((m) => entry.meetings.some((n) => meetingsOverlap(m, n))))
    .map((p) => p.courseId);
  if (clashes.length) {
    return { ok: false, message: `${entry.courseId} clashes with ${clashes.join(", ")} in ${entry.term}. Uncheck ${clashes.length === 1 ? "it" : "them"} first.` };
  }
  return { ok: true };
}
