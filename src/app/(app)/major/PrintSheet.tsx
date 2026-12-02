// Print-only version of the program sheet (shown when printing / saving as PDF).
// Laid out like the official CS program sheet. Grades, name and SUID are left blank
// to fill in by hand: the app never stores them.
import type { SheetProgress, SlotView } from "@/lib/major/progress";

const STATUS: Record<string, string> = {
  completed: "Completed",
  in_progress: "In progress",
  planned: "Planned",
  custom: "",
};
const TAG: Record<string, string> = { ap: "AP credit", transfer: "Transfer", petition: "Petition", humanities: "Humanities" };
const fmt = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(1));

function row(s: SlotView) {
  const e = s.entry;
  if (!e) return { dept: "", course: "", title: "", units: "", status: "" };
  if (s.cover) return { dept: "", course: "", title: `Covered by ${e.label}`, units: "", status: "" };
  const [dept, ...rest] = (e.courseId ?? "").split(" ");
  const title = e.courseId ? e.label.replace(`${e.courseId} · `, "").replace(e.courseId, "") : e.label;
  const status = e.status === "custom" ? (e.tag ? TAG[e.tag] : "") : `${STATUS[e.status]}${e.status === "planned" && e.term ? ` (${e.term.replace(" (planned)", "")})` : ""}`;
  return { dept: e.courseId ? dept : "", course: rest.join(" "), title: title.trim(), units: s.countedUnits === null ? "?" : fmt(s.countedUnits), status };
}

export function PrintSheet({ progress, generatedOn }: { progress: SheetProgress; generatedOn: string }) {
  const { sheet } = progress;
  return (
    <div className="hidden text-[10.5px] leading-snug text-black print:block">
      <header className="mb-3 text-center">
        <p>Stanford University&apos;s School of Engineering</p>
        <p className="text-base font-bold">Computer Science</p>
        <p className="text-sm font-semibold">{sheet.name} Track</p>
        <p>{sheet.year} Program Sheet</p>
      </header>
      <div className="mb-3 grid grid-cols-2 gap-x-8 gap-y-2">
        <p>Full Name: ____________________________</p>
        <p>SUID #: ______________________</p>
        <p>Stanford Email: ________________________</p>
        <p>Expected Graduation Quarter: ____________</p>
      </div>

      {progress.sections.map((s) => {
        const goal = [
          s.section.minUnits !== undefined ? `${s.section.minUnits} units minimum` : null,
          s.section.minCourses !== undefined ? `${s.section.minCourses} course${s.section.minCourses === 1 ? "" : "s"} minimum` : null,
        ].filter(Boolean).join(", ");
        return (
          <section key={s.section.id} className="mb-3 break-inside-avoid">
            <h2 className="font-bold">
              {s.section.title}
              {goal && ` (${goal})`}
              {s.complete ? "  ✓" : ""}
            </h2>
            <table className="w-full border-collapse">
              <thead>
                <tr className="border-b border-black text-left">
                  <th className="w-[34%] py-0.5 pr-2 font-semibold">Requirement</th>
                  <th className="w-[8%] pr-2 font-semibold">Dept</th>
                  <th className="w-[8%] pr-2 font-semibold">Course</th>
                  <th className="pr-2 font-semibold">Title</th>
                  <th className="w-[6%] pr-2 text-right font-semibold">Units</th>
                  <th className="w-[12%] pr-2 font-semibold">Status</th>
                  <th className="w-[7%] font-semibold">Grade</th>
                </tr>
              </thead>
              <tbody>
                {s.slots.map((slot) => {
                  const r = row(slot);
                  return (
                    <tr key={slot.slot.id} className="border-b border-gray-300 align-top">
                      <td className="py-0.5 pr-2">
                        {slot.slot.label}
                        {slot.slot.optional ? " (optional)" : ""}
                      </td>
                      <td className="pr-2">{r.dept}</td>
                      <td className="pr-2">{r.course}</td>
                      <td className="pr-2">{r.title}</td>
                      <td className="pr-2 text-right">{r.units}</td>
                      <td className="pr-2">{r.status}</td>
                      <td>&nbsp;</td>
                    </tr>
                  );
                })}
                <tr className="font-semibold">
                  <td className="py-0.5 pr-2" colSpan={4}>
                    {s.section.title} total
                  </td>
                  <td className="pr-2 text-right">{fmt(s.done.units)}</td>
                  <td colSpan={2}>{s.withPlan.units > s.done.units ? `+${fmt(s.withPlan.units - s.done.units)} planned` : ""}</td>
                </tr>
              </tbody>
            </table>
            {s.warnings.concat(s.slots.flatMap((x) => x.warnings)).map((w) => (
              <p key={w} className="mt-0.5 italic">⚠ {w}</p>
            ))}
          </section>
        );
      })}

      <section className="mb-3 break-inside-avoid">
        <h2 className="font-bold">Totals</h2>
        {progress.totals.map((t) => (
          <p key={t.label}>
            {t.label}: {fmt(t.done)} units{t.withPlan > t.done ? ` (+${fmt(t.withPlan - t.done)} planned)` : ""} of {t.minUnits} minimum
          </p>
        ))}
        {progress.warnings.map((w) => (
          <p key={w} className="italic">⚠ {w}</p>
        ))}
      </section>

      <section className="break-inside-avoid">
        <h2 className="font-bold">Notes from the program sheet</h2>
        <ul className="list-disc pl-4">
          <li>All courses listed on this form can be included under only one category. There is no double counting.</li>
          <li>All courses listed on this form must be taken for a letter grade.</li>
          {progress.sections.flatMap((s) => s.section.notes ?? []).map((n) => <li key={n}>{n}</li>)}
        </ul>
        <p className="mt-2 text-[9px] text-gray-600">
          Prepared with Course Recommender on {generatedOn}. This is a planning aid, not an official document; the program sheet
          must be approved and signed by the CS department.
        </p>
      </section>
    </div>
  );
}
