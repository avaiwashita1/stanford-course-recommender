// Loads/saves the student's program-sheet choices, and assembles everything the My major page needs.
import "server-only";
import { getCoursesByIds } from "@/lib/catalog/repository";
import { getMyPlan } from "@/lib/plan/repository";
import { createClient } from "@/lib/supabase/server";
import { getMyCourses } from "@/lib/transcript/repository";
import { buildEntries } from "./entries";
import { EXTERNAL_LISTS } from "./external-lists";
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

/** Everything needed to draw the program sheet for the student's current (or given) track. */
export async function getMajorProgress(trackOverride?: TrackId): Promise<{ settings: MajorSettings & { saved: boolean }; progress: SheetProgress; hasCourses: boolean }> {
  const [settings, myCourses, planned] = await Promise.all([getMajorSettings(), getMyCourses(), getMyPlan()]);
  const ids = [...new Set([...myCourses.map((c) => c.courseId), ...planned.map((p) => p.courseId)])];
  const catalog = await getCoursesByIds(ids);
  const { entries, overrides } = buildEntries({
    myCourses,
    planned,
    catalog,
    custom: settings.customEntries,
    placements: settings.placements,
  });
  const track = trackOverride ?? settings.track;
  return { settings, progress: computeProgress(SHEETS[track], entries, overrides, EXTERNAL_LISTS), hasCourses: myCourses.length > 0 };
}
