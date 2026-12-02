import Link from "next/link";
import { formatMeeting } from "@/lib/catalog/format";
import { TERMS } from "@/lib/catalog/types";
import { planConflicts } from "@/lib/plan/conflicts";
import { getMyPlan } from "@/lib/plan/repository";
import { PlanRow } from "./PlanRow";
import { WeekGrid } from "./WeekGrid";

const MAX_UNITS = 20; // Stanford's usual per-quarter maximum without petition
const units = (min: number, max: number) => (min === max ? `${min}` : `${min}–${max}`);

export default async function PlanPage() {
  const plan = await getMyPlan();
  const scheduled = plan.filter((p) => p.inSchedule);
  const conflicts = planConflicts(scheduled);

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold">My plan · 2026–27</h1>
        <p className="text-gray-600">
          Check a course to put it in your schedule; uncheck it to keep it saved for later. Only checked courses appear in the
          calendar, count on My major and toward prerequisites, and are used to avoid time conflicts.
        </p>
      </div>

      {plan.length === 0 && (
        <p className="rounded-md bg-gray-100 p-3 text-sm text-gray-700">
          Nothing planned yet. Use <span className="font-medium">+ Add to plan</span> on{" "}
          <Link href="/recommend" className="underline">Recommendations</Link> or{" "}
          <Link href="/courses" className="underline">Search courses</Link>.
        </p>
      )}

      {conflicts.length > 0 && (
        <p className="rounded-md bg-red-50 p-3 text-sm text-red-700">
          Time conflicts (the catalog may have changed): {conflicts.map(([a, b]) => `${a} ↔ ${b}`).join("; ")}.
        </p>
      )}

      {TERMS.map((term) => {
        const entries = plan.filter((p) => p.term === term);
        if (entries.length === 0) return null;
        const on = entries.filter((e) => e.inSchedule);
        const min = on.reduce((s, e) => s + e.unitsMin, 0);
        const max = on.reduce((s, e) => s + e.unitsMax, 0);
        const savedCount = entries.length - on.length;
        return (
          <section key={term} className="space-y-3 rounded-xl border border-gray-200 bg-white p-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="font-semibold">{term}</h2>
              <span className={`text-sm ${min > MAX_UNITS ? "text-red-700" : "text-gray-600"}`}>
                {units(min, max)} units in schedule{min > MAX_UNITS ? ` (over ${MAX_UNITS})` : ""}
                {savedCount > 0 && <span className="text-gray-400"> · {savedCount} saved</span>}
              </span>
            </div>
            <ul className="divide-y divide-gray-100 text-sm">
              {[...on, ...entries.filter((e) => !e.inSchedule)].map((e) => (
                <PlanRow
                  key={e.courseId}
                  courseId={e.courseId}
                  title={e.title}
                  inSchedule={e.inSchedule}
                  details={`${e.sectionLabel ? `${e.sectionLabel} · ` : ""}${e.meetings.length ? e.meetings.map(formatMeeting).join(", ") : "Time TBA"} · ${units(e.unitsMin, e.unitsMax)} units`}
                />
              ))}
            </ul>
            <WeekGrid entries={on} />
          </section>
        );
      })}
    </div>
  );
}
