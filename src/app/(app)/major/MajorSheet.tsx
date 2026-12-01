"use client";

import { useState, useTransition } from "react";
import type { SectionView, SheetProgress, SlotView } from "@/lib/major/progress";
import { EXTERNAL_LIST_SOURCES } from "@/lib/major/external-lists";
import { TRACK_OPTIONS } from "@/lib/major/sheets/tracks";
import type { SheetEntry } from "@/lib/major/types";
import { addCustomEntry, deleteCustomEntry, placeEntry, resetSheet, setTrack, type MajorActionResult } from "./actions";

const CHIP: Record<SheetEntry["status"], string> = {
  completed: "border-gray-300 bg-white text-gray-900",
  in_progress: "border-amber-300 bg-amber-50 text-amber-900",
  planned: "border-blue-300 bg-blue-50 text-blue-900",
  custom: "border-purple-300 bg-purple-50 text-purple-900",
};
const TAG_LABEL = { ap: "AP credit", transfer: "Transfer", petition: "Petition", humanities: "Humanities" } as const;
const DRAG_TYPE = "text/x-course-key";

type Run = (fn: () => Promise<MajorActionResult>) => void;

export function MajorSheet({ progress }: { progress: SheetProgress }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const run: Run = (fn) =>
    start(async () => {
      const r = await fn();
      setError(r.ok ? null : (r.message ?? "Something went wrong."));
    });

  const allSlots = progress.sections.flatMap((s) => s.slots.map((x) => ({ section: s.section.title, slot: x.slot })));
  const doneSections = progress.sections.filter((s) => s.complete).length;

  return (
    <div className={`space-y-4 ${pending ? "opacity-70" : ""}`}>
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-gray-200 bg-white p-4">
        <label className="flex items-center gap-2 text-sm">
          <span className="font-medium">Track</span>
          <select
            value={progress.sheet.track}
            onChange={(e) => run(() => setTrack(e.target.value))}
            className="rounded-md border border-gray-300 px-2 py-1"
          >
            {TRACK_OPTIONS.map((t) => (
              <option key={t.id} value={t.id}>{t.name}</option>
            ))}
          </select>
        </label>
        <div className="text-sm text-gray-700">
          {doneSections} of {progress.sections.length} sections complete
          {progress.complete ? " · ✓ all requirements met" : progress.completeWithPlan ? " · ✓ complete with your plan" : ""}
        </div>
        <div className="flex gap-2">
          <button onClick={() => window.print()} className="rounded-md border border-gray-300 px-2.5 py-1 text-xs hover:bg-gray-50">
            Print / Save PDF
          </button>
          <button
            onClick={() => confirm("Undo your manual moves on this track's sheet? Custom entries are kept.") && run(() => resetSheet(progress.sheet.track))}
            className="rounded-md border border-gray-300 px-2.5 py-1 text-xs hover:bg-gray-50"
          >
            Reset my edits
          </button>
        </div>
      </div>

      <Legend />
      {error && <p className="rounded-md bg-red-50 p-2 text-sm text-red-700">{error}</p>}
      {progress.warnings.map((w) => (
        <p key={w} className="rounded-md bg-amber-50 p-2 text-sm text-amber-900">⚠ {w}</p>
      ))}

      {progress.sections.map((s) => (
        <Section key={s.section.id} view={s} allSlots={allSlots} run={run} />
      ))}

      <section className="rounded-xl border border-gray-200 bg-white p-4">
        <h2 className="font-semibold">Totals</h2>
        <ul className="mt-2 space-y-1 text-sm">
          {progress.totals.map((t) => (
            <li key={t.label} className="flex justify-between gap-3">
              <span>{t.label}</span>
              <span className={t.done >= t.minUnits ? "text-green-700" : "text-gray-700"}>
                {fmt(t.done)}{t.withPlan > t.done ? ` (+${fmt(t.withPlan - t.done)} planned)` : ""} / {t.minUnits} units
              </span>
            </li>
          ))}
        </ul>
      </section>

      <NotCounted progress={progress} allSlots={allSlots} run={run} />
    </div>
  );
}

const fmt = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(1));

function Legend() {
  return (
    <div className="flex flex-wrap gap-2 text-xs text-gray-600">
      <span className={`rounded border px-1.5 py-0.5 ${CHIP.completed}`}>Completed</span>
      <span className={`rounded border px-1.5 py-0.5 ${CHIP.in_progress}`}>In progress</span>
      <span className={`rounded border px-1.5 py-0.5 ${CHIP.planned}`}>Planned</span>
      <span className={`rounded border px-1.5 py-0.5 ${CHIP.custom}`}>AP / transfer / petition</span>
      <span className="hidden sm:inline">· Drag courses between slots, or use each course&apos;s menu.</span>
    </div>
  );
}

function Section({ view, allSlots, run }: { view: SectionView; allSlots: SlotList; run: Run }) {
  const { section, done, withPlan } = view;
  const goal = section.minUnits;
  const pct = (n: number) => (goal ? Math.min(100, (n / goal) * 100) : 0);
  return (
    <section className="rounded-xl border border-gray-200 bg-white">
      <header className="space-y-2 border-b border-gray-100 p-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-semibold">
            {section.title} {view.complete ? <span className="text-green-700">✓</span> : view.completeWithPlan ? <span className="text-blue-700">✓ with plan</span> : null}
          </h2>
          <span className="text-sm text-gray-600">
            {goal !== undefined && <>{fmt(done.units)}{withPlan.units > done.units ? ` (+${fmt(withPlan.units - done.units)} planned)` : ""} / {goal} units</>}
            {goal !== undefined && section.minCourses !== undefined && " · "}
            {section.minCourses !== undefined && <>{done.courses} / {section.minCourses} courses</>}
            {goal === undefined && section.minCourses === undefined && <>{done.requiredFilled} / {view.requiredSlots} filled</>}
          </span>
        </div>
        {goal !== undefined && (
          <div className="relative h-2 overflow-hidden rounded bg-gray-100" aria-hidden>
            <div className="absolute inset-y-0 left-0 bg-blue-200" style={{ width: `${pct(withPlan.units)}%` }} />
            <div className="absolute inset-y-0 left-0 bg-green-500" style={{ width: `${pct(done.units)}%` }} />
          </div>
        )}
        <Remaining view={view} />
      </header>
      <ul className="divide-y divide-gray-100">
        {view.slots.map((s) => (
          <Slot
            key={s.slot.id}
            view={s}
            allSlots={allSlots}
            run={run}
            siblings={view.slots.filter((x) => x.slot.id !== s.slot.id && !x.entry && !x.slot.optional)}
          />
        ))}
      </ul>
      {(view.warnings.length > 0 || section.notes?.length) && (
        <div className="space-y-1 border-t border-gray-100 p-3 text-sm">
          {view.warnings.map((w) => (
            <p key={w} className="rounded bg-amber-50 p-2 text-amber-900">⚠ {w}</p>
          ))}
          {section.notes?.length ? (
            <details className="text-xs text-gray-500">
              <summary className="cursor-pointer">Fine print from the program sheet</summary>
              <ul className="mt-1 list-disc space-y-0.5 pl-4">
                {section.notes.map((n) => <li key={n}>{n}</li>)}
              </ul>
            </details>
          ) : null}
        </div>
      )}
    </section>
  );
}

function Remaining({ view }: { view: SectionView }) {
  if (view.complete) return null;
  const parts: string[] = [];
  const open = view.requiredSlots - view.done.requiredFilled;
  if (open > 0) parts.push(`${open} required slot${open === 1 ? "" : "s"}`);
  if (view.section.minUnits !== undefined && view.done.units < view.section.minUnits) parts.push(`${fmt(view.section.minUnits - view.done.units)} units`);
  if (view.section.minCourses !== undefined && view.done.courses < view.section.minCourses) parts.push(`${view.section.minCourses - view.done.courses} courses`);
  return parts.length ? <p className="text-xs text-gray-600">Still needed: {parts.join(" · ")}</p> : null;
}

type SlotList = { section: string; slot: SlotView["slot"] }[];

function Slot({ view, allSlots, run, siblings }: { view: SlotView; allSlots: SlotList; run: Run; siblings: SlotView[] }) {
  const [over, setOver] = useState(false);
  const [adding, setAdding] = useState(false);
  const e = view.entry;
  return (
    <li
      data-slot-id={view.slot.id}
      onDragOver={(ev) => {
        if (ev.dataTransfer.types.includes(DRAG_TYPE)) {
          ev.preventDefault();
          setOver(true);
        }
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(ev) => {
        ev.preventDefault();
        setOver(false);
        const key = ev.dataTransfer.getData(DRAG_TYPE);
        if (key) run(() => placeEntry(key, view.slot.id));
      }}
      className={`px-4 py-2.5 ${over ? "bg-blue-50 ring-2 ring-inset ring-blue-300" : ""}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-sm text-gray-700">
          {view.slot.label}
          {view.slot.optional && <span className="ml-1 text-xs text-gray-400">(optional)</span>}
          {view.variantLabel && <span className="ml-1 text-xs text-gray-500">· {view.variantLabel}</span>}
          {view.slot.list && (
            <a href={EXTERNAL_LIST_SOURCES[view.slot.list]} target="_blank" rel="noreferrer" className="ml-1 text-xs text-gray-400 underline hover:text-gray-700">
              2026-27 list
            </a>
          )}
        </span>
        {e && view.cover ? (
          <span className={`rounded border px-2 py-0.5 text-xs ${CHIP.custom}`}>Covered by {e.label}</span>
        ) : e ? (
          <Chip entry={e} units={view.countedUnits} pinned={view.how === "pinned"} allSlots={allSlots} run={run} />
        ) : (
          <button onClick={() => setAdding((a) => !a)} className="text-xs text-gray-400 hover:text-[#8C1515]">
            {adding ? "Cancel" : "Empty · + AP / transfer / petition"}
          </button>
        )}
      </div>
      {adding && !e && (
        <CustomForm
          slotId={view.slot.id}
          humanities={Boolean(view.slot.humanitiesAllowed)}
          siblings={siblings}
          run={run}
          onDone={() => setAdding(false)}
        />
      )}
      {view.warnings.map((w) => (
        <p key={w} className="mt-1 text-xs text-amber-800">⚠ {w}</p>
      ))}
    </li>
  );
}

function Chip({ entry, units, pinned, allSlots, run }: { entry: SheetEntry; units: number | null; pinned: boolean; allSlots: SlotList; run: Run }) {
  const custom = entry.status === "custom";
  return (
    <span className="flex flex-wrap items-center gap-1.5">
      <span
        draggable
        onDragStart={(ev) => ev.dataTransfer.setData(DRAG_TYPE, entry.key)}
        data-entry-key={entry.key}
        title="Drag to another slot"
        className={`cursor-grab rounded border px-2 py-0.5 text-sm ${CHIP[entry.status]}`}
      >
        {entry.label}
        <span className="ml-1 text-xs opacity-70">
          {units !== null ? `${fmt(units)}u` : "?u"}
          {entry.status === "planned" && entry.term ? ` · ${entry.term}` : ""}
          {entry.status === "in_progress" ? " · in progress" : ""}
          {custom && entry.tag ? ` · ${TAG_LABEL[entry.tag]}` : ""}
          {pinned && !custom ? " · moved by you" : ""}
        </span>
      </span>
      <MoveMenu entry={entry} allSlots={allSlots} run={run} />
      {pinned && !custom && (
        <button onClick={() => run(() => placeEntry(entry.key, null))} className="text-xs text-gray-500 hover:text-gray-900" title="Let the app place it">
          Auto
        </button>
      )}
      {custom ? (
        <button onClick={() => run(() => deleteCustomEntry(entry.key.replace("custom:", "")))} className="text-xs text-gray-500 hover:text-red-700">
          Delete
        </button>
      ) : (
        <button onClick={() => run(() => placeEntry(entry.key, "excluded"))} className="text-xs text-gray-500 hover:text-red-700" title="Don't count this course on the sheet">
          Remove
        </button>
      )}
    </span>
  );
}

function MoveMenu({ entry, allSlots, run, label = "Move…" }: { entry: SheetEntry; allSlots: SlotList; run: Run; label?: string }) {
  const sections = [...new Set(allSlots.map((s) => s.section))];
  return (
    <select
      value=""
      onChange={(ev) => ev.target.value && run(() => placeEntry(entry.key, ev.target.value))}
      className="max-w-[7rem] rounded border border-gray-300 px-1 py-0.5 text-xs text-gray-600"
      aria-label={`Move ${entry.label}`}
    >
      <option value="">{label}</option>
      {sections.map((sec) => (
        <optgroup key={sec} label={sec}>
          {allSlots.filter((s) => s.section === sec).map((s) => (
            <option key={s.slot.id} value={s.slot.id}>{s.slot.label}</option>
          ))}
        </optgroup>
      ))}
    </select>
  );
}

function CustomForm({
  slotId,
  humanities,
  siblings,
  run,
  onDone,
}: {
  slotId: string;
  humanities: boolean;
  siblings: SlotView[];
  run: Run;
  onDone: () => void;
}) {
  return (
    <form
      onSubmit={(ev) => {
        ev.preventDefault();
        const f = new FormData(ev.currentTarget);
        run(async () => {
          const r = await addCustomEntry({
            label: f.get("label"),
            units: f.get("units"),
            tag: f.get("tag"),
            courseId: f.get("courseId"),
            slotId,
            alsoCovers: f.getAll("alsoCovers"),
          });
          if (r.ok) onDone();
          return r;
        });
      }}
      className="mt-2 grid gap-2 rounded-lg bg-gray-50 p-3 text-sm sm:grid-cols-[1fr_5rem_8rem_7rem_auto]"
    >
      <input name="label" required maxLength={100} placeholder="e.g. AP Calculus BC" className="rounded border border-gray-300 px-2 py-1" />
      <input name="units" required type="number" min={0} max={30} step={0.5} placeholder="Units" className="rounded border border-gray-300 px-2 py-1" />
      <select name="tag" className="rounded border border-gray-300 px-2 py-1">
        <option value="ap">AP credit</option>
        <option value="transfer">Transfer</option>
        <option value="petition">Petition</option>
        {humanities && <option value="humanities">Humanities</option>}
      </select>
      <input name="courseId" maxLength={20} placeholder="Code (optional)" className="rounded border border-gray-300 px-2 py-1" />
      <button className="rounded bg-[#8C1515] px-3 py-1 font-medium text-white hover:bg-[#6f1010]">Add</button>
      {siblings.length > 0 && (
        <fieldset className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-gray-600 sm:col-span-5">
          <legend className="mb-1">Also counts for (e.g. AP Calculus BC covers MATH 19 and 20):</legend>
          {siblings.slice(0, 6).map((s) => (
            <label key={s.slot.id} className="flex items-center gap-1">
              <input type="checkbox" name="alsoCovers" value={s.slot.id} />
              {s.slot.label}
            </label>
          ))}
        </fieldset>
      )}
    </form>
  );
}

function NotCounted({ progress, allSlots, run }: { progress: SheetProgress; allSlots: SlotList; run: Run }) {
  const [over, setOver] = useState(false);
  const items = [...progress.unplaced.map((e) => ({ e, removed: false })), ...progress.excluded.map((e) => ({ e, removed: true }))];
  return (
    <section
      onDragOver={(ev) => {
        if (ev.dataTransfer.types.includes(DRAG_TYPE)) {
          ev.preventDefault();
          setOver(true);
        }
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(ev) => {
        ev.preventDefault();
        setOver(false);
        const key = ev.dataTransfer.getData(DRAG_TYPE);
        if (key && !key.startsWith("custom:")) run(() => placeEntry(key, "excluded"));
      }}
      className={`rounded-xl border border-dashed border-gray-300 bg-white p-4 ${over ? "ring-2 ring-blue-300" : ""}`}
    >
      <h2 className="font-semibold">Not counted on this sheet ({items.length})</h2>
      <p className="text-xs text-gray-500">Courses that don&apos;t fit an open slot, that were taken S/CR, or that you removed. Drag one into a slot to use it anyway.</p>
      <ul className="mt-2 flex flex-wrap gap-2">
        {items.map(({ e, removed }) => (
          <li key={e.key} className="flex items-center gap-1">
            <span
              draggable
              onDragStart={(ev) => ev.dataTransfer.setData(DRAG_TYPE, e.key)}
              data-entry-key={e.key}
              className={`cursor-grab rounded border px-2 py-0.5 text-sm ${CHIP[e.status]} ${removed ? "line-through opacity-60" : ""}`}
              title={e.letterGrade === false ? "Taken S/CR: the program sheet requires a letter grade" : undefined}
            >
              {e.courseId ?? e.label}
              {e.letterGrade === false && <span className="ml-1 text-xs">S/CR</span>}
              {e.status === "planned" && <span className="ml-1 text-xs">planned</span>}
            </span>
            {removed && e.status !== "custom" ? (
              <button onClick={() => run(() => placeEntry(e.key, null))} className="text-xs text-gray-500 hover:text-gray-900">Restore</button>
            ) : (
              <MoveMenu entry={e} allSlots={allSlots} run={run} label="Place…" />
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
