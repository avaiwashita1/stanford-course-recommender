"use client";

import { useState, useTransition } from "react";
import type { TermOption } from "@/lib/prereqs/annotate";
import { addToPlan, removeFromPlan, toggleInSchedule } from "./actions";

type Result = { ok: boolean; message: string };

export function AddToPlan({
  courseId,
  options,
  plannedTerm,
  savedTerm,
}: {
  courseId: string;
  options: TermOption[];
  /** Quarter it's in the schedule for. */
  plannedTerm: string | null;
  /** Quarter it's saved for (not in the schedule). */
  savedTerm: string | null;
}) {
  const [open, setOpen] = useState(false);
  const [inSchedule, setInSchedule] = useState(true);
  const [message, setMessage] = useState<Result | null>(null);
  const [pending, start] = useTransition();

  const run = (fn: () => Promise<Result>) =>
    start(async () => {
      const r = await fn();
      setMessage(r);
      if (r.ok) setOpen(false);
    });

  const small = "text-xs text-gray-500 hover:text-gray-900 disabled:opacity-50";

  if (plannedTerm || savedTerm) {
    return (
      <div className="space-y-2 text-sm">
        <div className="flex flex-wrap items-center gap-2">
          {plannedTerm ? (
            <span className="rounded bg-blue-100 px-1.5 py-0.5 text-xs font-medium text-blue-800">In your schedule · {plannedTerm}</span>
          ) : (
            <span className="rounded bg-gray-100 px-1.5 py-0.5 text-xs font-medium text-gray-700">☆ Saved · {savedTerm}</span>
          )}
          {plannedTerm ? (
            <button disabled={pending} onClick={() => run(() => toggleInSchedule(courseId, false))} className={small}>
              Take out of schedule (keep saved)
            </button>
          ) : (
            <button disabled={pending} onClick={() => run(() => toggleInSchedule(courseId, true))} className="text-xs font-medium text-[#8C1515] hover:underline disabled:opacity-50">
              Add to schedule
            </button>
          )}
          <button onClick={() => setOpen((o) => !o)} className={small}>
            {open ? "Cancel" : "Change section"}
          </button>
          <button disabled={pending} onClick={() => run(() => removeFromPlan(courseId))} className="text-xs text-gray-500 hover:text-red-700 disabled:opacity-50">
            Remove
          </button>
        </div>
        {open && <Options keepInSchedule={Boolean(plannedTerm)} />}
        {message && <p className={`text-xs ${message.ok ? "text-green-700" : "text-red-700"}`}>{message.message}</p>}
      </div>
    );
  }

  return (
    <div className="space-y-2 text-sm">
      <button
        onClick={() => setOpen((o) => !o)}
        className="rounded-md border border-gray-300 px-2.5 py-1 text-xs font-medium hover:border-[#8C1515] hover:text-[#8C1515]"
      >
        {open ? "Cancel" : "+ Add to plan"}
      </button>
      {open && (
        <div className="space-y-2 rounded-lg border border-gray-200 bg-gray-50 p-2">
          <label className="flex items-center gap-2 text-xs text-gray-700">
            <input type="checkbox" checked={inSchedule} onChange={(e) => setInSchedule(e.target.checked)} />
            Show in my schedule (uncheck to just save it for later)
          </label>
          <Options keepInSchedule={inSchedule} />
        </div>
      )}
      {message && <p className={`text-xs ${message.ok ? "text-green-700" : "text-red-700"}`}>{message.message}</p>}
    </div>
  );

  function Options({ keepInSchedule }: { keepInSchedule: boolean }) {
    if (options.length === 0) return <p className="text-xs text-gray-500">Not offered in the selected quarters.</p>;
    return (
      <div className="w-full space-y-2">
        {options.map((t) => (
          <div key={t.term}>
            <p className="text-xs font-medium text-gray-700">
              {t.term}
              {t.eligibility === "missing" && <span className="ml-2 text-red-700">missing prerequisites this quarter</span>}
            </p>
            <div className="mt-1 flex flex-wrap gap-1.5">
              {t.sections.map((s) => {
                // Overlaps are allowed (students may keep two courses while deciding); just flag them.
                const overlap = keepInSchedule && s.conflictsWith.length > 0;
                return (
                  <button
                    key={`${t.term}-${s.classId}`}
                    disabled={pending}
                    onClick={() => run(() => addToPlan(courseId, t.term, s.classId, keepInSchedule))}
                    title={overlap ? `Overlaps ${s.conflictsWith.join(", ")} in your schedule` : keepInSchedule ? "Add to your schedule" : "Save for later"}
                    className={`rounded border bg-white px-2 py-1 text-left text-xs hover:border-[#8C1515] disabled:cursor-not-allowed disabled:opacity-50 ${overlap ? "border-amber-300" : "border-gray-300"}`}
                  >
                    {s.label && <span className="font-medium">{s.label} · </span>}
                    {s.schedule}
                    {overlap && <span className="text-amber-700"> · overlaps {s.conflictsWith.join(", ")}</span>}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    );
  }
}
