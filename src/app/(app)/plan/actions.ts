"use server";

import { revalidatePath } from "next/cache";
import { normalizeCourseCode } from "@/lib/catalog/code";
import { getCoursesByIds } from "@/lib/catalog/repository";
import { deletePlanned, getMyPlan, setInSchedule, upsertPlanned } from "@/lib/plan/repository";
import { checkAddToPlan, checkScheduleToggle, overlapNote } from "@/lib/plan/validate";

export type PlanActionResult = { ok: boolean; message: string };

/** Add a course with a chosen section, either to the schedule or just saved for later. */
export async function addToPlan(courseId: string, term: string, classId: number | null, inSchedule = true): Promise<PlanActionResult> {
  try {
    const id = normalizeCourseCode(String(courseId));
    if (!id) return { ok: false, message: "Invalid course." };
    const [courses, planned] = await Promise.all([getCoursesByIds([id]), getMyPlan()]);
    const course = courses.get(id);
    const schedule = inSchedule !== false;
    const check = checkAddToPlan(course, String(term), classId === null ? null : Number(classId), planned, schedule);
    if (!check.ok) return check;
    await upsertPlanned({ course_id: id, term: term as never, class_id: classId, title: course!.title, in_schedule: schedule });
    revalidatePath("/", "layout");
    return { ok: true, message: schedule ? `Added ${id} to your ${term} schedule.${overlapNote(check.overlaps)}` : `Saved ${id} for ${term}.` };
  } catch (err) {
    console.error("addToPlan failed", err);
    return { ok: false, message: "Couldn't update your plan. Please try again." };
  }
}

export async function removeFromPlan(courseId: string): Promise<PlanActionResult> {
  try {
    const id = normalizeCourseCode(String(courseId));
    if (!id) return { ok: false, message: "Invalid course." };
    await deletePlanned(id);
    revalidatePath("/", "layout");
    return { ok: true, message: `Removed ${id}.` };
  } catch (err) {
    console.error("removeFromPlan failed", err);
    return { ok: false, message: "Couldn't update your plan. Please try again." };
  }
}

/** Check or uncheck a course on My plan (in the schedule vs. saved for later). */
export async function toggleInSchedule(courseId: string, on: boolean): Promise<PlanActionResult> {
  try {
    const id = normalizeCourseCode(String(courseId));
    if (!id) return { ok: false, message: "Invalid course." };
    let note = "";
    if (on) {
      const planned = await getMyPlan();
      const check = checkScheduleToggle(planned.find((p) => p.courseId === id), planned);
      if (!check.ok) return check;
      note = overlapNote(check.overlaps);
    }
    await setInSchedule(id, Boolean(on));
    revalidatePath("/", "layout");
    return { ok: true, message: on ? `${id} is in your schedule.${note}` : `${id} is saved for later.` };
  } catch (err) {
    console.error("toggleInSchedule failed", err);
    return { ok: false, message: "Couldn't update your plan. Please try again." };
  }
}
