// Server-side validation of edits to the student's program sheet.
import { normalizeCourseCode } from "@/lib/catalog/code";
import { SHEETS } from "./sheets/tracks";
import type { CustomEntry, CustomTag, TrackId } from "./types";

export const ALL_SLOT_IDS = new Set(Object.values(SHEETS).flatMap((s) => s.sections.flatMap((x) => x.slots.map((y) => y.id))));
const TAGS: CustomTag[] = ["ap", "transfer", "petition", "humanities"];
export const MAX_PLACEMENTS = 300;
export const MAX_CUSTOM = 30;

export function isTrack(value: unknown): value is TrackId {
  return typeof value === "string" && value in SHEETS;
}

/** Entry keys are course codes ("CS 229") or custom ids ("custom:abc123"). */
export function isEntryKey(value: unknown): value is string {
  if (typeof value !== "string" || value.length > 60) return false;
  return /^custom:[a-z0-9-]{4,40}$/.test(value) || normalizeCourseCode(value) === value;
}

export function isPlacementTarget(value: unknown): value is string {
  return value === "excluded" || (typeof value === "string" && ALL_SLOT_IDS.has(value));
}

export function parseCustomEntry(input: unknown, id: string): CustomEntry | { error: string } {
  const raw = (input ?? {}) as Record<string, unknown>;
  const label = String(raw.label ?? "").trim().slice(0, 100);
  const units = Number(raw.units);
  const tag = raw.tag as CustomTag;
  const slotId = String(raw.slotId ?? "");
  const code = String(raw.courseId ?? "").trim();
  if (!label) return { error: "Give the entry a name (e.g. AP Calculus BC)." };
  if (!Number.isFinite(units) || units < 0 || units > 30) return { error: "Units must be between 0 and 30." };
  if (!TAGS.includes(tag)) return { error: "Choose what kind of credit this is." };
  if (!ALL_SLOT_IDS.has(slotId)) return { error: "Unknown slot." };
  const courseId = code ? normalizeCourseCode(code) : null;
  if (code && !courseId) return { error: `"${code}" doesn't look like a course code.` };
  const covers = Array.isArray(raw.alsoCovers) ? raw.alsoCovers.map(String) : [];
  if (covers.length > 4 || covers.some((c) => !ALL_SLOT_IDS.has(c) || c === slotId)) return { error: "Unknown extra slot." };
  return { id, label, units, tag, slotId, courseId, ...(covers.length ? { alsoCovers: [...new Set(covers)] } : {}) };
}
