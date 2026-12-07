import { searchCourses } from "@/lib/catalog/repository";
import { hasAnyCriteria, parseCourseSearch } from "@/lib/catalog/search-params";
import { annotateCourses, canTake, clashesWithSchedule } from "@/lib/prereqs/annotate";
import { getPrereqRules } from "@/lib/prereqs/repository";
import { courseImpacts } from "@/lib/major/impact";
import { getMajorContext } from "@/lib/major/repository";
import { getStudentContext } from "@/lib/plan/repository";
import Link from "next/link";
import { CourseCard } from "./CourseCard";
import { SearchForm } from "./SearchForm";

const PAGE_SIZE = 50;

export default async function CoursesPage({ searchParams }: PageProps<"/courses">) {
  const search = parseCourseSearch(await searchParams);
  const show = hasAnyCriteria(search);

  const [result, student, major] = await Promise.all([show ? searchCourses(search) : null, getStudentContext(), getMajorContext()]);
  const completed = student.completed;

  let annotated = result
    ? annotateCourses(result.courses, await getPrereqRules(result.courses.map((c) => c.id)), student, {
        terms: search.terms,
        days: search.days,
      })
    : [];
  // Overlapping the schedule doesn't make a course untakeable; that's its own checkbox.
  if (search.canTakeOnly) annotated = annotated.filter((a) => canTake(a, { allowConflicts: true }));
  if (search.hideConflicts) annotated = annotated.filter((a) => !clashesWithSchedule(a));
  // Requirement badges: for every match when filtering by them, otherwise just the visible page.
  const impacts = major.trackChosen
    ? courseImpacts(major, (search.fillsOnly ? annotated : annotated.slice(0, PAGE_SIZE)).map((a) => a.course))
    : new Map();
  if (search.fillsOnly && major.trackChosen) annotated = annotated.filter((a) => impacts.get(a.course.id)?.helps);
  const total = annotated.length;
  const visible = annotated.slice(0, PAGE_SIZE);

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">Search courses</h1>
      <SearchForm search={search} trackName={major.trackChosen ? major.sheet.name : null} />

      {completed.size === 0 && (
        <p className="rounded-md bg-amber-50 p-3 text-sm text-amber-900">
          Add your completed courses on <Link href="/my-courses" className="underline">My courses</Link> to see which
          classes you&apos;re eligible for.
        </p>
      )}

      {!show && <p className="text-gray-600">Enter a topic or course code, or pick filters, to see courses.</p>}

      {result && (
        <>
          <p className="text-sm text-gray-600">
            {total === 0
              ? "No courses match. Try fewer filters."
              : `Showing ${visible.length} of ${total}${result.capped ? "+" : ""} matching courses.`}
            {search.days?.length ? " Courses whose meeting days aren't announced yet are hidden by the day filter." : ""}
          </p>
          <div className="space-y-3">
            {visible.map((a) => (
              <CourseCard key={a.course.id} annotated={a} showEligibility={completed.size > 0} impact={impacts.get(a.course.id)} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
