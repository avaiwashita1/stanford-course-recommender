import Link from "next/link";
import { formatMeeting } from "@/lib/catalog/format";
import { TERMS, type Term } from "@/lib/catalog/types";
import { assignColors } from "@/lib/plan/colors";
import { getMyPlan } from "@/lib/plan/repository";
import type { PlannedEntry } from "@/lib/plan/types";
import { scheduleOverlaps } from "@/lib/plan/validate";
import { PlanRow } from "./PlanRow";
import { WeekGrid } from "./WeekGrid";

const MAX_UNITS = 20; // Stanford's usual per-quarter maximum without petition
const units = (min: number, max: number) => (min === max ? `${min}` : `${min}–${max}`);
const total = (entries: PlannedEntry[]) => ({
  min: entries.reduce((s, e) => s + e.unitsMin, 0),
  max: entries.reduce((s, e) => s + e.unitsMax, 0),
});

export default async function PlanPage({ searchParams }: PageProps<"/plan">) {
  const plan = await getMyPlan();
  const scheduled = plan.filter((p) => p.inSchedule);

  // One quarter at a time: ?term=, else the first quarter with something in it.
  const asked = (await searchParams).term;
  const term: Term =
    TERMS.find((t) => t === asked) ??
    TERMS.find((t) => scheduled.some((p) => p.term === t)) ??
    TERMS.find((t) => plan.some((p) => p.term === t)) ??
    "Autumn";
  const i = TERMS.indexOf(term);
  const prev = TERMS[i - 1];
  const next = TERMS[i + 1];

  const entries = plan.filter((p) => p.term === term);
  const on = entries.filter((e) => e.inSchedule);
  const saved = entries.filter((e) => !e.inSchedule);
  const inSchedule = total(on);
  const withSaved = total(entries);
  const colors = assignColors(on.map((e) => e.courseId));

  const arrow = "rounded-lg border border-gray-300 px-3 py-1.5 text-sm hover:bg-gray-50";
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold">My plan · 2026–27</h1>
        <p className="text-gray-600">
          Check a course to put it in your schedule; uncheck it to keep it saved for later. Only checked courses appear in the
          calendar and count on My major and toward prerequisites. Overlapping courses are allowed (handy while you decide) and shown side by side.
        </p>
      </div>

      {/* Quarter switcher: arrows plus a tab per quarter showing its scheduled units. */}
      <nav aria-label="Quarter" className="flex items-center gap-2">
        {prev ? (
          <Link href={`/plan?term=${prev}`} className={arrow} aria-label={`Previous quarter (${prev})`}>‹</Link>
        ) : (
          <span className={`${arrow} cursor-default opacity-40`} aria-hidden>‹</span>
        )}
        <div className="grid flex-1 grid-cols-4 gap-1 rounded-xl bg-gray-100 p-1">
          {TERMS.map((t) => {
            const tOn = plan.filter((p) => p.term === t && p.inSchedule);
            const tSaved = plan.filter((p) => p.term === t && !p.inSchedule).length;
            const u = total(tOn);
            const active = t === term;
            return (
              <Link
                key={t}
                href={`/plan?term=${t}`}
                aria-current={active ? "page" : undefined}
                data-term-tab={t}
                className={`rounded-lg px-2 py-1.5 text-center text-sm ${active ? "bg-white font-semibold text-[#8C1515] shadow-sm" : "text-gray-600 hover:bg-white/60"}`}
              >
                {t}
                <span className={`block text-xs ${u.min > MAX_UNITS ? "text-red-700" : "text-gray-500"} font-normal`}>
                  {tOn.length ? `${units(u.min, u.max)} units` : "—"}
                  {tSaved > 0 && ` · ${tSaved} saved`}
                </span>
              </Link>
            );
          })}
        </div>
        {next ? (
          <Link href={`/plan?term=${next}`} className={arrow} aria-label={`Next quarter (${next})`}>›</Link>
        ) : (
          <span className={`${arrow} cursor-default opacity-40`} aria-hidden>›</span>
        )}
      </nav>

      <section className="space-y-3 rounded-xl border border-gray-200 bg-white p-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-semibold">{term}</h2>
          <span className="text-sm text-gray-600" data-units>
            <span className={inSchedule.min > MAX_UNITS ? "text-red-700" : ""}>
              <span className="font-medium">{units(inSchedule.min, inSchedule.max)} units</span> in schedule
              {inSchedule.min > MAX_UNITS ? ` (over ${MAX_UNITS})` : ""}
            </span>
            {saved.length > 0 && (
              <span className="text-gray-400">
                {" "}· {units(withSaved.min, withSaved.max)} with {saved.length} saved
              </span>
            )}
          </span>
        </div>

        {on.some((e) => scheduleOverlaps(e, on).length > 0) && (
          <p className="rounded-md bg-amber-50 p-2 text-sm text-amber-900">
            Some courses in your {term} schedule overlap. That&apos;s fine while you decide; they&apos;re shown side by side in the calendar.
          </p>
        )}

        {entries.length === 0 ? (
          <p className="text-sm text-gray-500">
            Nothing planned for {term} yet. Use <span className="font-medium">+ Add to plan</span> on{" "}
            <Link href="/recommend" className="underline">Recommendations</Link> or{" "}
            <Link href="/courses" className="underline">Search courses</Link>.
          </p>
        ) : (
          <ul className="divide-y divide-gray-100 text-sm">
            {[...on, ...saved].map((e) => (
              <PlanRow
                key={e.courseId}
                courseId={e.courseId}
                title={e.title}
                inSchedule={e.inSchedule}
                swatch={colors.get(e.courseId)?.swatch ?? "bg-gray-200"}
                overlaps={scheduleOverlaps(e, on)}
                details={`${e.sectionLabel ? `${e.sectionLabel} · ` : ""}${e.meetings.length ? e.meetings.map(formatMeeting).join(", ") : "Time TBA"} · ${units(e.unitsMin, e.unitsMax)} units`}
              />
            ))}
          </ul>
        )}
        <WeekGrid entries={on} colors={colors} />
      </section>
    </div>
  );
}
