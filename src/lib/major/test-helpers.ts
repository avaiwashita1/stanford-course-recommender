import type { SheetEntry } from "./types";

export function entry(courseId: string, partial: Partial<SheetEntry> = {}): SheetEntry {
  return { key: courseId, courseId, label: courseId, units: 4, letterGrade: true, status: "completed", term: null, crossListings: [], ...partial };
}
