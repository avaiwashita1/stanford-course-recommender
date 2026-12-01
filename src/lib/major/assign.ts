// Places a student's courses into program-sheet slots. Deterministic, no AI.
//
// 1. Pinned courses (student's manual edits) and custom entries go where the student put them.
// 2. Group rules ("two areas", "one concentration") are expanded into concrete variants, e.g.
//    AI Track B as (AI Methods, NLP), (AI Methods, Vision), ... and each variant is tried.
// 3. For each variant, a maximum bipartite matching (Kuhn's algorithm) fills required slots
//    first, hardest-to-fill first, preferring completed courses over planned ones.
// 4. The variant that fills the most required slots wins; ties go to the one that fills more of the
//    scarce rule-based slots (e.g. Track B "different areas"), keeping flexible slots open for later,
//    then more slots overall, then more completed courses. No course is ever used twice.
import { codeMatches } from "./matchers";
import type { ExternalList, GroupRule, Matcher, Overrides, SheetDef, SheetEntry, SlotDef } from "./types";

export type ExternalLists = Partial<Record<ExternalList, ReadonlySet<string>>>;

export interface Placement {
  entry: SheetEntry;
  how: "auto" | "pinned";
  /** The entry's units are counted in its main slot; this slot is only marked as satisfied. */
  cover?: boolean;
}

export interface AssignmentResult {
  placements: Map<string, Placement>; // slot id -> placement
  unplaced: SheetEntry[];
  excluded: SheetEntry[];
  /** e.g. { "ce.c1": "Networking" } — which concentration/area each grouped slot ended up using. */
  variantLabels: Record<string, string>;
  /** Pins that couldn't be honored (slot taken by another pin, slot not on this sheet). */
  ignoredPins: { entry: SheetEntry; slotId: string; reason: string }[];
}

const codesOf = (e: SheetEntry) => (e.courseId ? [e.courseId, ...e.crossListings] : []);

function matcherOk(e: SheetEntry, m: Matcher): boolean {
  if (!codeMatches(codesOf(e), m)) return false;
  return m.minUnits === undefined || e.units === null || e.units >= m.minUnits;
}

/** Would this course be allowed in this slot (optionally with a variant's narrowed list)? */
export function slotAccepts(slot: SlotDef, e: SheetEntry, lists: ExternalLists = {}, narrowed?: Matcher[]): boolean {
  if (e.status === "custom" && !e.courseId) return false;
  if (slot.excludes?.some((m) => codeMatches(codesOf(e), m))) return false;
  if (slot.minUnits !== undefined && e.units !== null && e.units < slot.minUnits) return false;
  const accepts = narrowed ?? slot.accepts;
  if (accepts.some((m) => matcherOk(e, m))) return true;
  const ext = slot.list ? lists[slot.list] : undefined;
  return !narrowed && Boolean(ext && codesOf(e).some((c) => ext.has(c)));
}

interface Variant {
  narrowed: Record<string, Matcher[]>;
  labels: Record<string, string>;
}

function expandRule(rule: GroupRule): Variant[] {
  if (rule.type === "distinctAreas") {
    const out: Variant[] = [];
    const [s1, s2] = rule.slotIds;
    for (let i = 0; i < rule.areas.length; i++)
      for (let j = i + 1; j < rule.areas.length; j++)
        out.push({
          narrowed: { [s1]: rule.areas[i].courses, [s2]: rule.areas[j].courses },
          labels: { [s1]: rule.areas[i].name, [s2]: rule.areas[j].name },
        });
    return out;
  }
  return rule.options.map((o) => ({
    narrowed: Object.fromEntries(rule.slotIds.map((id, k) => [id, o.groups[k]])),
    labels: Object.fromEntries(rule.slotIds.map((id) => [id, o.name])),
  }));
}

function variants(sheet: SheetDef): Variant[] {
  let combos: Variant[] = [{ narrowed: {}, labels: {} }];
  for (const rule of sheet.groupRules) {
    const next: Variant[] = [];
    for (const base of combos)
      for (const v of expandRule(rule))
        next.push({ narrowed: { ...base.narrowed, ...v.narrowed }, labels: { ...base.labels, ...v.labels } });
    combos = next;
  }
  return combos;
}

const isDone = (e: SheetEntry) => e.status !== "planned";

export function assignCourses(
  sheet: SheetDef,
  entries: SheetEntry[],
  overrides: Overrides = { placements: {} },
  lists: ExternalLists = {},
): AssignmentResult {
  const slots = sheet.sections.flatMap((s) => s.slots);
  const slotIds = new Set(slots.map((s) => s.id));

  // 1. Pins and exclusions
  const pinned = new Map<string, Placement>();
  const ignoredPins: AssignmentResult["ignoredPins"] = [];
  const excluded: SheetEntry[] = [];
  const free: SheetEntry[] = [];
  const notLetter: SheetEntry[] = [];
  for (const e of entries) {
    const target = overrides.placements[e.key];
    if (target === "excluded") excluded.push(e);
    else if (target && slotIds.has(target)) {
      if (pinned.has(target)) ignoredPins.push({ entry: e, slotId: target, reason: "Another course is already in that slot." });
      else pinned.set(target, { entry: e, how: "pinned" });
    } else if (e.status === "custom") {
      // A custom entry always belongs to a specific slot; if that slot isn't on this sheet, it's unplaced.
      if (target) ignoredPins.push({ entry: e, slotId: target, reason: "That slot isn't on this track's sheet." });
      excluded.push(e);
    } else if (e.letterGrade === false) {
      // S/CR/P courses can't count on the program sheet; only place them if the student does.
      notLetter.push(e);
    } else free.push(e);
  }

  // Custom credit that also satisfies other slots (e.g. AP Calculus BC -> MATH 19 and 20).
  for (const p of [...pinned.values()]) {
    for (const extra of p.entry.alsoCovers ?? []) {
      if (slotIds.has(extra) && !pinned.has(extra)) pinned.set(extra, { entry: p.entry, how: "pinned", cover: true });
    }
  }

  const openSlots = slots.filter((s) => !pinned.has(s.id));
  let best: { result: Map<string, SheetEntry>; score: number; labels: Record<string, string> } | null = null;

  for (const v of variants(sheet)) {
    const eligible = new Map<string, SheetEntry[]>();
    for (const s of openSlots) eligible.set(s.id, free.filter((e) => slotAccepts(s, e, lists, v.narrowed[s.id])));
    const flexibility = new Map(free.map((e) => [e.key, openSlots.filter((s) => eligible.get(s.id)!.includes(e)).length]));
    for (const list of eligible.values())
      list.sort((a, b) => Number(isDone(b)) - Number(isDone(a)) || flexibility.get(a.key)! - flexibility.get(b.key)!);

    const order = [...openSlots].sort(
      (a, b) => Number(Boolean(a.optional)) - Number(Boolean(b.optional)) || eligible.get(a.id)!.length - eligible.get(b.id)!.length,
    );

    const slotOf = new Map<string, string>(); // entry key -> slot id
    const entryIn = new Map<string, SheetEntry>(); // slot id -> entry
    const tryAssign = (slotId: string, seen: Set<string>): boolean => {
      // Prefer a course that isn't placed yet; only reshuffle others when nothing free fits.
      const unplacedFit = eligible.get(slotId)!.find((e) => !slotOf.has(e.key) && !seen.has(e.key));
      if (unplacedFit) {
        slotOf.set(unplacedFit.key, slotId);
        entryIn.set(slotId, unplacedFit);
        return true;
      }
      for (const e of eligible.get(slotId)!) {
        if (seen.has(e.key)) continue;
        seen.add(e.key);
        const current = slotOf.get(e.key);
        if (current === undefined || tryAssign(current, seen)) {
          slotOf.set(e.key, slotId);
          entryIn.set(slotId, e);
          return true;
        }
      }
      return false;
    };
    for (const s of order) tryAssign(s.id, new Set());

    let requiredFilled = 0, filled = 0, done = 0, grouped = 0;
    for (const s of openSlots) {
      const e = entryIn.get(s.id);
      if (!e) continue;
      filled++;
      if (!s.optional) requiredFilled++;
      if (isDone(e)) done++;
      if (v.narrowed[s.id]) grouped++;
    }
    const score = requiredFilled * 1_000_000 + grouped * 10_000 + filled * 100 + done;
    if (!best || score > best.score) best = { result: entryIn, score, labels: v.labels };
  }

  const placements = new Map<string, Placement>(pinned);
  for (const [slotId, entry] of best?.result ?? []) placements.set(slotId, { entry, how: "auto" });
  const used = new Set([...placements.values()].map((p) => p.entry.key));
  return {
    placements,
    unplaced: [...free.filter((e) => !used.has(e.key)), ...notLetter],
    excluded,
    variantLabels: best?.labels ?? {},
    ignoredPins,
  };
}
