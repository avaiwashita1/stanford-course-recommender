// Builds the list of things that can go on a program sheet from the student's record,
// plan and custom entries. Pure function (data loading happens elsewhere).
import type { Course } from "@/lib/catalog/types";
import type { PlannedEntry } from "@/lib/plan/types";
import { COUNTED_STATUSES, type TranscriptCourse } from "@/lib/transcript/parse";
import type { CustomEntry, Overrides, SheetEntry } from "./types";

export interface EntryInputs {
  myCourses: TranscriptCourse[];
  planned: PlannedEntry[];
  catalog: ReadonlyMap<string, Course>;
  custom: CustomEntry[];
  placements: Overrides["placements"];
}

export function buildEntries(input: EntryInputs): { entries: SheetEntry[]; overrides: Overrides } {
  const entries: SheetEntry[] = [];
  const seen = new Set<string>();

  for (const c of input.myCourses) {
    if (!COUNTED_STATUSES.includes(c.status) || seen.has(c.courseId)) continue;
    seen.add(c.courseId);
    const cat = input.catalog.get(c.courseId);
    entries.push({
      key: c.courseId,
      courseId: c.courseId,
      label: `${c.courseId}${c.title || cat?.title ? ` · ${c.title || cat?.title}` : ""}`,
      // Units from the transcript; for courses added by hand, fall back to the catalog's maximum.
      units: c.units ?? cat?.unitsMax ?? null,
      letterGrade: c.letterGrade,
      status: c.status === "in_progress" ? "in_progress" : "completed",
      term: c.term,
      crossListings: cat?.crossListings ?? [],
    });
  }

  for (const p of input.planned) {
    if (seen.has(p.courseId)) continue;
    seen.add(p.courseId);
    entries.push({
      key: p.courseId,
      courseId: p.courseId,
      label: `${p.courseId} · ${p.title}`,
      units: p.unitsMax || null,
      letterGrade: null,
      status: "planned",
      term: `${p.term} (planned)`,
      crossListings: input.catalog.get(p.courseId)?.crossListings ?? [],
    });
  }

  const placements = { ...input.placements };
  for (const c of input.custom) {
    const key = `custom:${c.id}`;
    placements[key] = c.slotId;
    entries.push({
      key,
      courseId: c.courseId ?? null,
      label: c.label,
      units: c.units,
      letterGrade: null,
      status: "custom",
      tag: c.tag,
      term: null,
      crossListings: [],
      alsoCovers: c.alsoCovers ?? [],
    });
  }
  return { entries, overrides: { placements } };
}
