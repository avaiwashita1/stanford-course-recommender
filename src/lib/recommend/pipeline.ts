// Recommendation pipeline. AI is used only for (1) turning interests into search phrases and
// (2) ranking/explaining. Eligibility, filters and "already taken" are decided by code, and the
// AI's picks are checked against the eligible candidate list before anything is shown.
import { formatUnits } from "@/lib/catalog/format";
import type { CourseFilters } from "@/lib/catalog/filters";
import type { Course } from "@/lib/catalog/types";
import { annotateCourses, canTake, type AnnotatedCourse } from "@/lib/prereqs/annotate";
import type { StudentContext } from "@/lib/plan/types";
import type { Impact } from "@/lib/major/impact";
import type { StoredPrereqRule } from "@/lib/prereqs/schema";
import type { RankCandidate, Ranked } from "./ai";

export const MAX_CANDIDATES = 60;
export const MAX_RECOMMENDATIONS = 10;
const DESCRIPTION_CHARS = 350;

export interface RecommendInput {
  interests: string;
  filters: CourseFilters;
  student: StudentContext;
  /** Also recommend courses whose every section overlaps the student's schedule (default false). */
  allowConflicts?: boolean;
  /** Optional CS major info: where courses would count, and whether to keep only those that help. */
  requirements?: { impacts(courses: Course[]): Map<string, Impact>; fillsOnly: boolean };
}

export interface RecommendDeps {
  generateKeywords(interests: string): Promise<string[]>;
  /** Returns courses matching any keyword AND the filters, best text match first. */
  searchCandidates(keywords: string[], filters: CourseFilters): Promise<Course[]>;
  getRules(courseIds: string[]): Promise<Map<string, StoredPrereqRule>>;
  rank(interests: string, candidates: RankCandidate[]): Promise<Ranked>;
}

export interface Recommendation extends AnnotatedCourse {
  reason: string;
  impact: Impact | null;
}

export interface RecommendResult {
  recommendations: Recommendation[];
  keywords: string[];
  candidateCount: number;
}

export function cleanKeywords(keywords: string[]): string[] {
  const seen = new Set<string>();
  return keywords
    .map((k) => k.toLowerCase().replace(/[^a-z0-9&+\- ]/g, " ").replace(/\s+/g, " ").trim())
    .filter((k) => k.length >= 2 && k.length <= 40 && !seen.has(k) && seen.add(k))
    .slice(0, 12);
}

export function toRankCandidate(c: Course, impact?: Impact | null): RankCandidate {
  const description = c.description.length > DESCRIPTION_CHARS ? `${c.description.slice(0, DESCRIPTION_CHARS)}…` : c.description;
  const base: RankCandidate = { courseId: c.id, title: c.title, units: formatUnits(c), quarters: c.terms, description };
  if (impact?.helps) base.countsToward = `${impact.slotLabel} (${impact.sectionTitle})`;
  return base;
}

export async function recommend(input: RecommendInput, deps: RecommendDeps): Promise<RecommendResult> {
  const keywords = cleanKeywords(await deps.generateKeywords(input.interests));
  if (keywords.length === 0) return { recommendations: [], keywords, candidateCount: 0 };

  const found = await deps.searchCandidates(keywords, input.filters);
  const rules = await deps.getRules(found.map((c) => c.id));
  let eligible = annotateCourses(found, rules, input.student, { terms: input.filters.terms, days: input.filters.days }).filter(
    (a) => canTake(a, { allowConflicts: input.allowConflicts }),
  );
  const impacts = input.requirements?.impacts(eligible.map((a) => a.course)) ?? new Map<string, Impact>();
  if (input.requirements?.fillsOnly) eligible = eligible.filter((a) => impacts.get(a.course.id)?.helps);
  eligible = eligible.slice(0, MAX_CANDIDATES);
  if (eligible.length === 0) return { recommendations: [], keywords, candidateCount: 0 };

  const ranked = await deps.rank(input.interests, eligible.map((a) => toRankCandidate(a.course, impacts.get(a.course.id))));

  // Never trust the model's list blindly: keep only real, eligible candidates, once each.
  const byId = new Map(eligible.map((a) => [a.course.id, a]));
  const used = new Set<string>();
  const recommendations: Recommendation[] = [];
  for (const r of ranked) {
    const a = byId.get(r.courseId.trim());
    if (!a || used.has(a.course.id)) continue;
    used.add(a.course.id);
    recommendations.push({ ...a, reason: r.reason.trim(), impact: impacts.get(a.course.id) ?? null });
    if (recommendations.length >= MAX_RECOMMENDATIONS) break;
  }
  return { recommendations, keywords, candidateCount: eligible.length };
}
