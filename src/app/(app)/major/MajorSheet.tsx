"use client";

import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  MouseSensor,
  pointerWithin,
  rectIntersection,
  TouchSensor,
  type CollisionDetection,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import { useState, useTransition } from "react";
import { EXTERNAL_LIST_SOURCES } from "@/lib/major/external-lists";
import type { SectionView, SheetProgress, SlotView } from "@/lib/major/progress";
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
const NOT_COUNTED = "not-counted";

// Drop where the pointer is; fall back to overlap (e.g. keyboard dragging has no pointer).
const collision: CollisionDetection = (args) => {
  const hits = pointerWithin(args);
  return hits.length ? hits : rectIntersection(args);
};

type Run = (fn: () => Promise<MajorActionResult>) => void;
const fmt = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(1));

export function MajorSheet({ progress }: { progress: SheetProgress }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [dragging, setDragging] = useState<SheetEntry | null>(null);
  const run: Run = (fn) =>
    start(async () => {
      const r = await fn();
      setError(r.ok ? null : (r.message ?? "Something went wrong."));
    });

  // Mouse: drag after moving 5px. Touch: press and hold briefly, so normal scrolling still works.
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 5 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 8 } }),
    useSensor(KeyboardSensor),
  );

  const entryByKey = new Map<string, SheetEntry>();
  for (const s of progress.sections) for (const x of s.slots) if (x.entry && !x.cover) entryByKey.set(x.entry.key, x.entry);
  for (const e of [...progress.unplaced, ...progress.excluded]) entryByKey.set(e.key, e);
  const slotOf = new Map<string, string>();
  for (const s of progress.sections) for (const x of s.slots) if (x.entry && !x.cover) slotOf.set(x.entry.key, x.slot.id);

  function onDragStart(ev: DragStartEvent) {
    setDragging(entryByKey.get(String(ev.active.id)) ?? null);
  }
  function onDragEnd(ev: DragEndEvent) {
    setDragging(null);
    const key = String(ev.active.id);
    const target = ev.over ? String(ev.over.id) : null;
    if (!target || target === slotOf.get(key)) return;
    if (target === NOT_COUNTED) {
      if (key.startsWith("custom:")) setError("To remove AP/transfer/petition credit, use its Delete button.");
      else if (slotOf.has(key)) run(() => placeEntry(key, "excluded"));
      return;
    }
    run(() => placeEntry(key, target));
  }

  const doneSections = progress.sections.filter((s) => s.complete).length;

  return (
    <DndContext
      id="major-sheet" // stable id so server and browser render the same accessibility attributes
      sensors={sensors}
      collisionDetection={collision}
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
      onDragCancel={() => setDragging(null)}
    >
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
          <Section key={s.section.id} view={s} run={run} />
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

        <NotCounted progress={progress} run={run} />
      </div>

      <DragOverlay dropAnimation={null}>
        {dragging ? (
          <span className={`inline-block cursor-grabbing rounded border px-2 py-0.5 text-sm shadow-lg ${CHIP[dragging.status]}`}>
            {dragging.courseId ?? dragging.label}
          </span>
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}

function Legend() {
  return (
    <div className="flex flex-wrap items-center gap-2 text-xs text-gray-600">
      <span className={`rounded border px-1.5 py-0.5 ${CHIP.completed}`}>Completed</span>
      <span className={`rounded border px-1.5 py-0.5 ${CHIP.in_progress}`}>In progress</span>
      <span className={`rounded border px-1.5 py-0.5 ${CHIP.planned}`}>Planned</span>
      <span className={`rounded border px-1.5 py-0.5 ${CHIP.custom}`}>AP / transfer / petition</span>
      <span>· Drag a course onto another slot, or onto &quot;Not counted&quot; to remove it. On a phone, press and hold to drag.</span>
    </div>
  );
}

function Section({ view, run }: { view: SectionView; run: Run }) {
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
          <Slot key={s.slot.id} view={s} run={run} siblings={view.slots.filter((x) => x.slot.id !== s.slot.id && !x.entry && !x.slot.optional)} />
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

function Slot({ view, run, siblings }: { view: SlotView; run: Run; siblings: SlotView[] }) {
  const [adding, setAdding] = useState(false);
  const { setNodeRef, isOver, active } = useDroppable({ id: view.slot.id });
  const e = view.entry;
  const highlight = isOver && active && active.id !== e?.key;
  return (
    <li
      ref={setNodeRef}
      data-slot-id={view.slot.id}
      className={`px-4 py-2.5 transition-colors ${highlight ? "bg-blue-50 ring-2 ring-inset ring-blue-300" : active ? "bg-gray-50/60" : ""}`}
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
          <span className="flex flex-wrap items-center gap-1.5">
            <Chip entry={e} units={view.countedUnits} pinned={view.how === "pinned"} />
            {view.how === "pinned" && e.status !== "custom" && (
              <button onClick={() => run(() => placeEntry(e.key, null))} className="text-xs text-gray-500 hover:text-gray-900" title="Let the app place it">
                Auto
              </button>
            )}
            {e.status === "custom" ? (
              <button onClick={() => run(() => deleteCustomEntry(e.key.replace("custom:", "")))} className="text-xs text-gray-500 hover:text-red-700">
                Delete
              </button>
            ) : (
              <button onClick={() => run(() => placeEntry(e.key, "excluded"))} className="text-xs text-gray-500 hover:text-red-700" title="Don't count this course on the sheet">
                Remove
              </button>
            )}
          </span>
        ) : (
          <button onClick={() => setAdding((a) => !a)} className="text-xs text-gray-400 hover:text-[#8C1515]">
            {adding ? "Cancel" : active ? "Drop here" : "Empty · + AP / transfer / petition"}
          </button>
        )}
      </div>
      {adding && !e && (
        <CustomForm slotId={view.slot.id} humanities={Boolean(view.slot.humanitiesAllowed)} siblings={siblings} run={run} onDone={() => setAdding(false)} />
      )}
      {view.warnings.map((w) => (
        <p key={w} className="mt-1 text-xs text-amber-800">⚠ {w}</p>
      ))}
    </li>
  );
}

function Chip({ entry, units, pinned, struck = false }: { entry: SheetEntry; units?: number | null; pinned?: boolean; struck?: boolean }) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({ id: entry.key });
  const custom = entry.status === "custom";
  return (
    <span
      ref={setNodeRef}
      {...listeners}
      {...attributes}
      data-entry-key={entry.key}
      title="Drag to another slot"
      className={`cursor-grab touch-manipulation select-none rounded border px-2 py-0.5 text-sm ${CHIP[entry.status]} ${isDragging ? "opacity-30" : ""} ${struck ? "line-through opacity-60" : ""}`}
    >
      {units === undefined ? (entry.courseId ?? entry.label) : entry.label}
      {units !== undefined && (
        <span className="ml-1 text-xs opacity-70">
          {units !== null ? `${fmt(units)}u` : "?u"}
          {entry.status === "planned" && entry.term ? ` · ${entry.term}` : ""}
          {entry.status === "in_progress" ? " · in progress" : ""}
          {custom && entry.tag ? ` · ${TAG_LABEL[entry.tag]}` : ""}
          {pinned && !custom ? " · moved by you" : ""}
        </span>
      )}
      {units === undefined && entry.letterGrade === false && <span className="ml-1 text-xs">S/CR</span>}
      {units === undefined && entry.status === "planned" && <span className="ml-1 text-xs">planned</span>}
    </span>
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

function NotCounted({ progress, run }: { progress: SheetProgress; run: Run }) {
  const { setNodeRef, isOver, active } = useDroppable({ id: NOT_COUNTED });
  const items = [...progress.unplaced.map((e) => ({ e, removed: false })), ...progress.excluded.map((e) => ({ e, removed: true }))];
  return (
    <section
      ref={setNodeRef}
      data-drop="not-counted"
      className={`rounded-xl border border-dashed bg-white p-4 transition-colors ${isOver && active ? "border-red-300 bg-red-50" : "border-gray-300"}`}
    >
      <h2 className="font-semibold">Not counted on this sheet ({items.length})</h2>
      <p className="text-xs text-gray-500">
        Courses that don&apos;t fit an open slot, were taken S/CR, or that you removed. Drag one into a slot to use it anyway, or drag a
        course here to take it off the sheet.
      </p>
      <ul className="mt-2 flex flex-wrap gap-2">
        {items.map(({ e, removed }) => (
          <li key={e.key} className="flex items-center gap-1">
            <Chip entry={e} struck={removed} />
            {removed && e.status !== "custom" && (
              <button onClick={() => run(() => placeEntry(e.key, null))} className="text-xs text-gray-500 hover:text-gray-900">
                Restore
              </button>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
