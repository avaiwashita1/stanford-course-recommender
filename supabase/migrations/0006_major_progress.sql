-- Major requirements: units + letter-grade flag on saved courses, and each student's program-sheet progress.
-- Paste into Supabase → SQL Editor → Run.

-- Units earned and whether the course was letter-graded (the grade itself is never stored).
alter table public.completed_courses add column if not exists units real;
alter table public.completed_courses add column if not exists letter_grade boolean;

create or replace function public.replace_completed_courses(items jsonb)
returns void
language plpgsql security invoker
set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception 'not signed in';
  end if;
  delete from public.completed_courses where user_id = auth.uid();
  insert into public.completed_courses (user_id, course_id, title, term, status, source, units, letter_grade)
  select auth.uid(), x.course_id, coalesce(x.title, ''), x.term, x.status, x.source, x.units, x.letter_grade
  from jsonb_to_recordset(items) as x(course_id text, title text, term text, status text, source text, units real, letter_grade boolean);
end;
$$;

-- One row per student: chosen track, manual placements, and custom entries (AP/transfer/petition/humanities).
create table if not exists public.major_progress (
  user_id        uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  track          text not null default 'unspec'
                 check (track in ('ai','compbio','compeng','hci','info','systems','theory','unspec','viscomp')),
  placements     jsonb not null default '{}',  -- entry key -> slot id | "excluded"
  custom_entries jsonb not null default '[]',  -- see src/lib/major/types.ts (CustomEntry)
  updated_at     timestamptz not null default now()
);

alter table public.major_progress enable row level security;
drop policy if exists "Students manage own major progress" on public.major_progress;
create policy "Students manage own major progress" on public.major_progress
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
grant select, insert, update, delete on public.major_progress to authenticated;
