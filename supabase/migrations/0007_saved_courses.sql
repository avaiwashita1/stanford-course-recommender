-- Saved courses: a planned course can be kept on the list without being in the schedule.
-- in_schedule = true  -> shown in the calendar, counted on the major sheet, used for prerequisites/conflicts
-- in_schedule = false -> "saved for later" only
-- Paste into Supabase → SQL Editor → Run.
alter table public.planned_courses add column if not exists in_schedule boolean not null default true;
