// Loads/saves the student's program-sheet choices, and assembles everything the My major page needs.
import "server-only";
import { getCoursesByIds } from "@/lib/catalog/repository";
import { getMyPlan } from "@/lib/plan/repository";
import { createClient } from "@/lib/supabase/server";
import { getMyCourses } from "@/lib/transcript/repository";
import { buildEntries } from "./entries";
import { EXTERNAL_LISTS } from "./external-lists";
import type { MajorContext } from "./impact";
import { computeProgress, type SheetProgress } from "./progress";
import { SHEETS } from "./sheets/tracks";
import type { CustomEntry, TrackId } from "./types";

export interface MajorSettings {
  track: TrackId;
  placements: Record<string, string>;
  customEntries: CustomEntry[];
}

const DEFAULTS: MajorSettings = { track: "unspec", placements: {}, customEntries: [] };

async function signedIn() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  return data?.claims ? supabase : null;
}

export async function getMajorSettings(): Promise<MajorSettings & { saved: boolean }> {
  const supabase = await signedIn();
  if (!supabase) return { ...DEFAULTS, saved: false };
  const { data, error } = await supabase.from("major_progress").select("track, placements, custom_entries").maybeSingle();
  if (error) throw new Error(`Couldn't load your major progress: ${error.message}`);
  if (!data) return { ...DEFAULTS, saved: false };
  return {
    track: (data.track in SHEETS ? data.track : "unspec") as TrackId,
    placements: (data.placements ?? {}) as Record<string, string>,
    customEntries: (data.custom_entries ?? []) as CustomEntry[],
    saved: true,
  };
}

export async function saveMajorSettings(settings: MajorSettings): Promise<void> {
  const supabase = await signedIn();
  if (!supabase) throw new Error("Not signed in");
  const { error } = await supabase.from("major_progress").upsert({
    track: settings.track,
    placements: settings.placements,
    custom_entries: settings.customEntries,
    updated_at: new Date().toISOString(),
  });
  if (error) throw new Error(error.message);
}

/** The student's sheet, entries and edits: what requirement checks and badges need. */
export async function getMajorContext(): Promise<MajorContext & { hasCourses: boolean; settings: MajorSettings & { saved: boolean } }> {
  const [settings, myCourses, planned] = await Promise.all([getMajorSettings(), getMyCourses(), getMyPlan()]);
  const scheduled = planned.filter((p) => p.inSchedule); // saved-for-later courses don't count on the sheet
  const ids = [...new Set([...myCourses.map((c) => c.courseId), ...scheduled.map((p) => p.courseId)])];
  const catalog = await getCoursesByIds(ids);
  const { entries, overrides } = buildEntries({
    myCourses,
    planned: scheduled,
    catalog,
    custom: settings.customEntries,
    placements: settings.placements,
  });
  return {
    sheet: SHEETS[settings.track],
    entries,
    overrides,
    lists: EXTERNAL_LISTS,
    trackChosen: settings.saved,
    hasCourses: myCourses.length > 0,
    settings,
  };
}

/** Everything needed to draw the program sheet for the student's current track. */
export async function getMajorProgress(): Promise<{ settings: MajorSettings & { saved: boolean }; progress: SheetProgress; hasCourses: boolean }> {
  const ctx = await getMajorContext();
  return { settings: ctx.settings, progress: computeProgress(ctx.sheet, ctx.entries, ctx.overrides, ctx.lists), hasCourses: ctx.hasCourses };
}
