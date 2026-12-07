"use client";

import { useState, useTransition } from "react";
import { removeFromPlan, toggleInSchedule } from "./actions";

/** One course on My plan: checkbox = in the schedule; unchecked = saved for later. */
export function PlanRow({
  courseId,
  title,
  details,
  inSchedule,
  swatch,
  overlaps = [],
}: {
  courseId: string;
  title: string;
  details: string;
  inSchedule: boolean;
  /** Colour class matching this course's block in the calendar. */
  swatch: string;
  /** Scheduled courses in the same quarter this one overlaps (allowed; just shown). */
  overlaps?: string[];
}) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  return (
    <li className={`py-2 ${pending ? "opacity-60" : ""}`}>
      <div className="flex items-center justify-between gap-3">
        <label className="flex flex-1 cursor-pointer items-start gap-3">
          <input
            type="checkbox"
            className="mt-1 h-4 w-4 accent-[#8C1515]"
            checked={inSchedule}
            disabled={pending}
            aria-label={`Show ${courseId} in my schedule`}
            onChange={(e) => {
              const on = e.target.checked;
              start(async () => {
                const r = await toggleInSchedule(courseId, on);
                setError(r.ok ? null : r.message);
              });
            }}
          />
          <span
            aria-hidden
            className={`mt-1 h-4 w-1.5 shrink-0 rounded-full ${inSchedule ? swatch : "bg-gray-200"}`}
          />
          <span className={inSchedule ? "" : "text-gray-500"}>
            <span className={`font-medium ${inSchedule ? "text-[#8C1515]" : ""}`}>{courseId}</span> · {title}
            {!inSchedule && <span className="ml-2 rounded bg-gray-100 px-1.5 py-0.5 text-xs text-gray-600">Saved</span>}
            {overlaps.length > 0 && (
              <span className="ml-2 rounded bg-amber-50 px-1.5 py-0.5 text-xs text-amber-800">
                {inSchedule ? "Overlaps" : "Would overlap"} {overlaps.join(", ")}
              </span>
            )}
            <span className="block text-xs text-gray-500">{details}</span>
          </span>
        </label>
        <button
          disabled={pending}
          onClick={() => start(async () => void (await removeFromPlan(courseId)))}
          className="text-gray-400 hover:text-red-700"
          aria-label={`Remove ${courseId}`}
        >
          ✕
        </button>
      </div>
      {error && <p className="ml-7 mt-1 text-xs text-red-700">{error}</p>}
    </li>
  );
}
