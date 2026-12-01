// "Would this course count toward my remaining requirements?" — answered by simulating:
// add the course (as planned) to the student's sheet, re-run the same placement engine,
// and compare with the sheet as it is now. Track rules and no-double-counting apply automatically.
import type { Course } from "@/lib/catalog/types";
import type { ExternalLists } from "./assign";
import { computeProgress, type SheetProgress } from "./progress";
import type { Overrides, SheetDef, SheetEntry } from "./types";

export interface MajorContext {
  sheet: SheetDef;
  entries: SheetEntry[];
  overrides: Overrides;
  lists: ExternalLists;
  /** False until the student has picked a track on My major. */
  trackChosen: boolean;
}

export interface Impact {
  /** e.g. "Track Requirement B" */
  slotLabel: string;
  /** e.g. "Depth: Track and Electives" */
  sectionTitle: string;
  /** Fills a required slot that is open today (counting the plan). */
  fillsRequired: boolean;
  /** True if it fills a required slot or adds units to a section still short of its minimum. */
  helps: boolean;
}

/** Strips sheet references like "(note 4)" so labels read naturally on a badge. */
export function shortLabel(label: string): string {
  return label.replace(/\s*\((?:see )?notes? [^)]*\)/gi, "").replace(/\s*\(Track Requirement [A-Z][^)]*\)/g, "").trim();
}

export function baseProgress(ctx: MajorContext): SheetProgress {
  return computeProgress(ctx.sheet, ctx.entries, ctx.overrides, ctx.lists);
}

export function courseImpact(ctx: MajorContext, base: SheetProgress, course: Course): Impact | null {
  if (ctx.entries.some((e) => e.courseId === course.id || course.crossListings.includes(e.courseId ?? ""))) return null;
  const candidate: SheetEntry = {
    key: `candidate:${course.id}`,
    courseId: course.id,
    label: course.id,
    units: course.unitsMax || null,
    letterGrade: null,
    status: "planned",
    term: null,
    crossListings: course.crossListings,
  };
  const next = computeProgress(ctx.sheet, [...ctx.entries, candidate], ctx.overrides, ctx.lists);

  const sectionIdx = next.sections.findIndex((s) => s.slots.some((x) => x.entry?.key === candidate.key));
  if (sectionIdx < 0) return null;
  const after = next.sections[sectionIdx];
  const before = base.sections[sectionIdx];
  const slot = after.slots.find((x) => x.entry?.key === candidate.key)!;

  const fillsRequired = next.sections.some((s, i) => s.withPlan.requiredFilled > base.sections[i].withPlan.requiredFilled);
  const unitsShort = before.section.minUnits !== undefined && before.withPlan.units < before.section.minUnits;
  const coursesShort = before.section.minCourses !== undefined && before.withPlan.courses < before.section.minCourses;
  const adds = after.withPlan.units > before.withPlan.units || after.withPlan.courses > before.withPlan.courses;

  return {
    slotLabel: shortLabel(slot.slot.label),
    sectionTitle: after.section.title,
    fillsRequired,
    helps: fillsRequired || (adds && (unitsShort || coursesShort)),
  };
}

/** Impacts for many courses at once (base progress computed once). */
export function courseImpacts(ctx: MajorContext, courses: Course[]): Map<string, Impact> {
  const base = baseProgress(ctx);
  const out = new Map<string, Impact>();
  for (const c of courses) {
    const i = courseImpact(ctx, base, c);
    if (i) out.set(c.id, i);
  }
  return out;
}
