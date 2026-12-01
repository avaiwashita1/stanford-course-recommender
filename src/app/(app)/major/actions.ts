"use server";

import { revalidatePath } from "next/cache";
import { getMajorSettings, saveMajorSettings } from "@/lib/major/repository";
import { SHEETS } from "@/lib/major/sheets/tracks";
import { isEntryKey, isPlacementTarget, isTrack, MAX_CUSTOM, MAX_PLACEMENTS, parseCustomEntry } from "@/lib/major/validate";

export type MajorActionResult = { ok: boolean; message?: string };

async function update(fn: (s: Awaited<ReturnType<typeof getMajorSettings>>) => string | void): Promise<MajorActionResult> {
  try {
    const settings = await getMajorSettings();
    const error = fn(settings);
    if (error) return { ok: false, message: error };
    if (Object.keys(settings.placements).length > MAX_PLACEMENTS) return { ok: false, message: "Too many edits." };
    await saveMajorSettings(settings);
    revalidatePath("/major");
    return { ok: true };
  } catch (err) {
    console.error("major action failed", err);
    return { ok: false, message: "Couldn't save that change. Please try again." };
  }
}

export async function setTrack(track: string): Promise<MajorActionResult> {
  if (!isTrack(track)) return { ok: false, message: "Unknown track." };
  return update((s) => void (s.track = track));
}

/** Pin a course to a slot, keep it off the sheet ("excluded"), or return it to automatic (null). */
export async function placeEntry(key: string, target: string | null): Promise<MajorActionResult> {
  if (!isEntryKey(key)) return { ok: false, message: "Unknown course." };
  if (target !== null && !isPlacementTarget(target)) return { ok: false, message: "Unknown slot." };
  return update((s) => {
    if (key.startsWith("custom:")) {
      const c = s.customEntries.find((x) => `custom:${x.id}` === key);
      if (!c) return "Unknown entry.";
      if (target === null || target === "excluded") return "Use Delete to remove a custom entry.";
      for (const [k, v] of Object.entries(s.placements)) if (v === target) delete s.placements[k];
      c.slotId = target;
      return;
    }
    if (target === null) delete s.placements[key];
    else {
      // Whatever was pinned in that slot goes back to automatic placement.
      if (target !== "excluded") for (const [k, v] of Object.entries(s.placements)) if (v === target) delete s.placements[k];
      s.placements[key] = target;
    }
  });
}

export async function addCustomEntry(input: unknown): Promise<MajorActionResult> {
  const id = crypto.randomUUID().slice(0, 12);
  const entry = parseCustomEntry(input, id);
  if ("error" in entry) return { ok: false, message: entry.error };
  return update((s) => {
    if (s.customEntries.length >= MAX_CUSTOM) return `At most ${MAX_CUSTOM} custom entries.`;
    for (const [k, v] of Object.entries(s.placements)) if (v === entry.slotId) delete s.placements[k];
    s.customEntries.push(entry);
  });
}

export async function deleteCustomEntry(id: string): Promise<MajorActionResult> {
  return update((s) => {
    const before = s.customEntries.length;
    s.customEntries = s.customEntries.filter((c) => c.id !== id);
    if (s.customEntries.length === before) return "Unknown entry.";
  });
}

/** Clears manual placements on this track's sheet (custom entries are kept). */
export async function resetSheet(track: string): Promise<MajorActionResult> {
  if (!isTrack(track)) return { ok: false, message: "Unknown track." };
  const slotIds = new Set(SHEETS[track].sections.flatMap((s) => s.slots.map((x) => x.id)));
  return update((s) => {
    for (const [k, v] of Object.entries(s.placements)) if (v === "excluded" || slotIds.has(v)) delete s.placements[k];
  });
}
