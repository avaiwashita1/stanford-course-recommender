// Turns an assignment into what the "My major" tab shows: per-section progress and warnings.
import { assignCourses, slotAccepts, type AssignmentResult, type ExternalLists } from "./assign";
import { codeMatches } from "./matchers";
import { CB_AREAS } from "./sheets/tracks";
import type { Overrides, SectionDef, SheetDef, SheetEntry, SlotDef } from "./types";

export interface SlotView {
  slot: SlotDef;
  entry: SheetEntry | null;
  how: "auto" | "pinned" | null;
  /** Units this course counts for on the sheet (after caps like CS 195 ≤ 4). */
  countedUnits: number | null;
  /** e.g. "Networking" for a concentration slot, or the area of a Track B course. */
  variantLabel?: string;
  /** Satisfied by credit placed in another slot (units counted there). */
  cover: boolean;
  warnings: string[];
}

export interface Tally {
  units: number;
  courses: number;
  requiredFilled: number;
}

export interface SectionView {
  section: SectionDef;
  slots: SlotView[];
  requiredSlots: number;
  /** Completed + in-progress + custom entries. */
  done: Tally;
  /** Also including planned courses. */
  withPlan: Tally;
  complete: boolean;
  completeWithPlan: boolean;
  warnings: string[];
}

export interface TotalView {
  label: string;
  minUnits: number;
  done: number;
  withPlan: number;
}

export interface SheetProgress {
  sheet: SheetDef;
  sections: SectionView[];
  totals: TotalView[];
  unplaced: SheetEntry[];
  excluded: SheetEntry[];
  warnings: string[];
  complete: boolean;
  completeWithPlan: boolean;
}

const FIVE_UNIT_COURSES = ["CS 103", "CS 106B", "CS 107", "CS 107E", "CS 109", "CS 111", "CS 161"];
const codesOf = (e: SheetEntry) => (e.courseId ? [e.courseId, ...e.crossListings] : []);
const has = (e: SheetEntry | null, code: string) => Boolean(e && codesOf(e).includes(code));
const counts = (e: SheetEntry) => e.status !== "planned";

export function computeProgress(
  sheet: SheetDef,
  entries: SheetEntry[],
  overrides: Overrides = { placements: {} },
  lists: ExternalLists = {},
): SheetProgress {
  const result: AssignmentResult = assignCourses(sheet, entries, overrides, lists);
  const sheetWarnings: string[] = result.ignoredPins.map(
    (p) => `${p.entry.label} couldn't be placed where you put it: ${p.reason}`,
  );
  const all = [...result.placements.values()].map((p) => p.entry);

  const sections: SectionView[] = sheet.sections.map((section) => {
    const warnings: string[] = [];
    const slots: SlotView[] = section.slots.map((slot) => {
      const p = result.placements.get(slot.id);
      const e = p?.entry ?? null;
      const w: string[] = [];
      const cover = Boolean(p?.cover);
      let countedUnits = cover ? 0 : (e?.units ?? null);
      if (e && !cover) {
        if (e.letterGrade === false) w.push(`${e.courseId ?? e.label} was taken S/CR; courses on the program sheet must be taken for a letter grade.`);
        if (e.courseId && FIVE_UNIT_COURSES.some((c) => has(e, c)) && e.units !== null && e.units < 5)
          w.push(`${e.courseId} must be taken for 5 units (you have ${e.units}).`);
        if (has(e, "CS 195") && e.units !== null && e.units > 4) {
          countedUnits = 4;
          w.push("CS 195 counts for at most 4 units.");
        }
        if (p?.how === "pinned" && e.status !== "custom" && !slotAccepts(slot, e, lists)) {
          w.push(
            slot.list === "TIS"
              ? `${e.courseId} isn't on the 2026-27 TiS list. It still counts if it was on the TiS list the year you took it.`
              : `${e.courseId} isn't on the approved list for this slot. You'll need an approved petition for it to count.`,
          );
        }
        if (e.status === "custom" && e.tag === "humanities" && !slot.humanitiesAllowed) {
          w.push("A Humanities replacement can only replace a track elective.");
        }
        if (slot.minUnits !== undefined && e.units !== null && e.units < slot.minUnits) {
          w.push(`This slot needs a course of at least ${slot.minUnits} units.`);
        }
      }
      return { slot, entry: e, how: p?.how ?? null, countedUnits, variantLabel: result.variantLabels[slot.id], cover, warnings: w };
    });

    // --- Section-level exception rules ---
    const inSection = slots.map((s) => s.entry);
    if (section.id === "math") {
      const electives = slots.filter((s) => s.slot.id.includes("elective")).map((s) => s.entry);
      if (electives.some((e) => has(e, "CS 157")) && electives.some((e) => has(e, "PHIL 151")))
        warnings.push("CS 157 + PHIL 151 may not be used in combination to satisfy the Math electives requirement.");
      const m51 = slots.find((s) => has(s.entry, "MATH 51"));
      const cme = slots.find((s) => has(s.entry, "CME 100"));
      if (m51 && cme) {
        const total = (m51.countedUnits ?? 0) + (cme.countedUnits ?? 0);
        if (total > 8) cme.countedUnits = Math.max(0, 8 - (m51.countedUnits ?? 0));
        warnings.push("You've taken both MATH 51 and CME 100, so together they count for only 8 units (overlapping material).");
      }
    }
    if (sheet.track === "compbio" && section.id === "science") {
      const bio = inSection.filter(Boolean) as SheetEntry[];
      if (bio.some((e) => e.courseId?.startsWith("BIO ")) && bio.some((e) => e.courseId?.startsWith("HUMBIO ")))
        warnings.push("Biology must be either the BIO sequence or the HUMBIO sequence, not a mix.");
    }
    if (sheet.track === "compbio" && section.id === "depth") {
      const r5 = slots.find((s) => s.slot.id === "cb.r5")?.entry;
      const r6 = slots.find((s) => s.slot.id === "cb.r6")?.entry;
      const area = (e: SheetEntry | null | undefined) => (e ? CB_AREAS.find((a) => a.courses.some((m) => codeMatches(codesOf(e), m)))?.name : undefined);
      if (area(r5) && area(r5) === area(r6)) warnings.push(`Quant Tools can't be from the same AI area as your AI elective (${area(r5)}).`);
    }
    for (const rule of sheet.groupRules) {
      const ruled = slots.filter((s) => rule.slotIds.includes(s.slot.id) && s.entry);
      if (ruled.length < 2) continue;
      if (rule.type === "distinctAreas") {
        const areaOf = (e: SheetEntry) => rule.areas.filter((a) => a.courses.some((m) => codeMatches(codesOf(e), m))).map((a) => a.name);
        const [a, b] = ruled.map((s) => areaOf(s.entry!));
        if (a.length && b.length && !a.some((x) => b.some((y) => x !== y)))
          warnings.push(`Track Requirement B needs two courses from different areas; both of yours are ${a[0]}.`);
      } else {
        const fits = rule.options.some((o) => {
          const groups = [...o.groups];
          return ruled.every((s) => {
            const i = groups.findIndex((g) => g.some((m) => codeMatches(codesOf(s.entry!), m)));
            if (i < 0) return false;
            groups.splice(i, 1);
            return true;
          });
        });
        if (!fits) warnings.push("Track Requirement C courses must all come from one concentration.");
      }
    }
    if (slots.some((s) => s.slot.id === "hci.a3" && s.entry && (has(s.entry, "COMM 254") || has(s.entry, "COMM 224"))))
      warnings.push("Using COMM 254/224 instead of CS 347 also requires an additional HCI elective from note 5 or 6.");

    const tally = (include: (e: SheetEntry) => boolean): Tally => {
      const filled = slots.filter((s) => s.entry && include(s.entry));
      return {
        units: filled.reduce((sum, s) => sum + (s.countedUnits ?? 0), 0),
        courses: filled.filter((s) => !s.cover).length,
        requiredFilled: filled.filter((s) => !s.slot.optional).length,
      };
    };
    const done = tally(counts);
    const withPlan = tally(() => true);
    const requiredSlots = slots.filter((s) => !s.slot.optional).length;
    const isComplete = (t: Tally) =>
      t.requiredFilled >= requiredSlots &&
      (section.minUnits === undefined || t.units >= section.minUnits) &&
      (section.minCourses === undefined || t.courses >= section.minCourses);

    return { section, slots, requiredSlots, done, withPlan, complete: isComplete(done), completeWithPlan: isComplete(withPlan), warnings };
  });

  // Only one Humanities replacement per sheet.
  if (all.filter((e) => e.tag === "humanities").length > 1) sheetWarnings.push("Only one track elective may be replaced with a Humanities course.");

  const totals: TotalView[] = sheet.totals.map((t) => {
    const ss = sections.filter((s) => t.sectionIds.includes(s.section.id));
    return { label: t.label, minUnits: t.minUnits, done: ss.reduce((a, s) => a + s.done.units, 0), withPlan: ss.reduce((a, s) => a + s.withPlan.units, 0) };
  });

  const complete = sections.every((s) => s.complete) && totals.every((t) => t.done >= t.minUnits);
  const completeWithPlan = sections.every((s) => s.completeWithPlan) && totals.every((t) => t.withPlan >= t.minUnits);
  return { sheet, sections, totals, unplaced: result.unplaced, excluded: result.excluded, warnings: sheetWarnings, complete, completeWithPlan };
}
