import Link from "next/link";
import { getMajorProgress } from "@/lib/major/repository";
import { MajorSheet } from "./MajorSheet";
import { PrintSheet } from "./PrintSheet";

export default async function MajorPage() {
  const { progress, hasCourses } = await getMajorProgress();
  return (
    <>
    <div className="space-y-4 print:hidden">
      <div>
        <h1 className="text-2xl font-semibold">My major · Computer Science</h1>
        <p className="text-gray-600">
          Your {progress.sheet.year} {progress.sheet.name} track program sheet, filled in from your courses and plan. This is a
          planning aid; your official program sheet is approved by the CS department.
        </p>
      </div>
      {!hasCourses && (
        <p className="rounded-md bg-amber-50 p-3 text-sm text-amber-900">
          Add your courses on <Link href="/my-courses" className="underline">My courses</Link> first so they can be placed on the sheet.
        </p>
      )}
      <MajorSheet progress={progress} />
    </div>
    <PrintSheet
      progress={progress}
      generatedOn={new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric", timeZone: "America/Los_Angeles" })}
    />
    </>
  );
}
