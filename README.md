# Stanford Course Recommender

Personalized, prerequisite-checked Stanford course recommendations and a conflict-free quarter planner.

**Stack:** Next.js (TypeScript, App Router) · Supabase (Postgres + email/Google sign-in) · Vercel (hosting) · Claude via the Hopscotch API (interest matching and explanations).

**Design rule:** hard constraints (prerequisites, time conflicts, units, days) are checked by plain, tested code. AI is used only for interest matching and explanations, and for a one-time conversion of catalog prerequisite text into structured rules.

## Status

| Step | What | Status |
|---|---|---|
| 0 | Project setup + sign-in (email code; Google optional) | ✅ |
| 1 | Catalog sync (ExploreCourses) + search with unit/day/quarter filters | ✅ code done; load data into Supabase (below) |
| 2 | Transcript upload (parsed in the browser) + editable course list | ✅ run `0003_completed_courses.sql` |
| 3 | Prerequisite parsing + eligibility checker | ✅ run `0004_prereq_rules.sql`, then `npm run parse-prereqs -- --upload` |
| 4 | AI recommendations with explanations | ✅ needs `HOPSCOTCH_API_KEY` in production |
| 5 | Planner + conflict-free recommendations + daily limit | ✅ run `0005_plan_and_limits.sql`; deploy below |

## Local setup

```bash
npm install
cp .env.example .env.local   # then fill in the values (see below)
npm run dev                  # http://localhost:3000
npm test                     # unit tests
```

### 1. Supabase (free database + auth)
1. Create a free account at https://supabase.com and a new project (any region near you; save the database password).
2. Project Settings → **API Keys**: copy the **Project URL** and the **publishable** key into `.env.local`.

### 2. Email sign-in codes (default)
Students enter their @stanford.edu email, get a one-time code by email, and type it in. (Codes instead of links: university mail scanners often "pre-click" sign-in links and use them up, and links break when opened in a different browser.)

One-time setup in Supabase → **Authentication → Emails → Templates**. Edit both **Magic Link** and **Confirm signup** so the email shows the code, for example:
```html
<h2>Your Course Recommender sign-in code</h2>
<p>Enter this code on the sign-in page:</p>
<p style="font-size:28px;font-weight:bold;letter-spacing:4px">{{ .Token }}</p>
<p>It expires in 1 hour. If you didn't ask for it, ignore this email.</p>
```
Code length (6–10 digits) is set under Authentication → Sign In / Providers → Email → *Email OTP Length*. Also set Site URL and add `https://YOUR-URL/auth/callback` to Redirect URLs (Authentication → URL Configuration); this is only used by Google sign-in.

Supabase's free email service only sends a few emails per hour, which is fine for a demo.

### 2b. Google sign-in (optional)
Use a **personal Gmail account** if your Stanford account can't use Google Cloud.
1. In https://console.cloud.google.com create a project → **APIs & Services → OAuth consent screen**: choose *External*, fill in app name and your email.
2. **Credentials → Create credentials → OAuth client ID** → *Web application*.
   - Authorized redirect URI: `https://YOUR-PROJECT.supabase.co/auth/v1/callback` (shown in Supabase → Authentication → Sign In / Providers → Google).
3. Copy the Client ID and Client Secret into Supabase → Authentication → Sign In / Providers → **Google**, and enable it.
4. Set `NEXT_PUBLIC_GOOGLE_AUTH_ENABLED=true` to show the button.

### 3. Course catalog
1. Supabase → **SQL Editor** → New query → paste all of `supabase/migrations/0001_catalog.sql` → **Run**. (If you ran an earlier version of that file, also run `0002_catalog_grants.sql`.)
2. Add `SUPABASE_SECRET_KEY` (Project Settings → API Keys → Secret keys) to `.env.local`. It's server-only: never expose it to the browser or commit it.
3. Download the catalog and upload it:
   ```bash
   npm run sync-catalog -- --upload
   ```
   This fetches every department from ExploreCourses (~30 seconds, ~9,000 courses), saves `data/catalog.json`, and upserts it into the `courses` table. Re-run it whenever schedules change.

### 4. Student course lists
Supabase → SQL Editor → run `supabase/migrations/0003_completed_courses.sql`. This creates the `completed_courses` table (course codes, titles and quarters only), with Row Level Security so each student sees only their own rows.

### 5. Prerequisite rules
1. Supabase → SQL Editor → run `supabase/migrations/0004_prereq_rules.sql`.
2. `npm run parse-prereqs -- --upload` (needs `HOPSCOTCH_API_KEY` and `data/catalog.json`).

How it works: an AI model (Claude Sonnet 5, one time) turns each course's prerequisite sentence into a rule ("all of these groups; any one option per group"). Its raw output is cached in `prereqs/rules.json` (committed), so re-runs only send new or changed text (~$3 for the whole catalog). Deterministic code then cleans the rules up (`src/lib/prereqs/normalize.ts`) and does all checking (`src/lib/prereqs/evaluate.ts`):
- "recommended" preparation and corequisites are never enforced
- "or consent of instructor", "or equivalent", knowledge requirements → **unverified** (shown with a label, never hidden)
- requirements on courses not offered this year, stale rules, and ambiguous text → unverified
- a course is hidden only when a clear course requirement is missing

### 6. Recommendations
Set `HOPSCOTCH_API_KEY` (server-side only; also in Vercel's environment variables). `RECOMMEND_MODEL` defaults to `anthropic/claude-sonnet-5`.

Pipeline (`src/lib/recommend/pipeline.ts`): AI turns the interests text into search phrases → Postgres full-text search with the student's filters → code drops courses already taken or with missing prerequisites (max 60 left) → AI ranks up to 10 and writes "why it fits" → code discards any pick that isn't in the eligible list. Only the interests text and public catalog data are sent to the AI, never the student's course list. Roughly 3–5¢ and ~20 seconds per request.

### 7. Planner
Supabase → SQL Editor → run `supabase/migrations/0005_plan_and_limits.sql`. Students add courses (with a chosen lecture/seminar section) from search or recommendations. Code (`src/lib/plan/`, `src/lib/prereqs/annotate.ts`) then:
- blocks sections that overlap a planned course in the same quarter (server re-checks on save)
- counts courses planned in **earlier** quarters toward prerequisites (CS 106B in Autumn → CS 107 eligible in Winter)
- hides planned and clashing courses from "Only courses I can take" and recommendations
- limits recommendation requests per student (`RECOMMEND_DAILY_LIMIT`, default 20 per 24 hours)

Not yet handled: discussion/lab sections (only the lecture/seminar time is checked), and sections whose times are TBA (they never count as conflicts).

### Keeping the catalog fresh (and Supabase awake)
`.github/workflows/sync-catalog.yml` re-runs `npm run sync-catalog -- --upload` every 3 days. Besides picking up newly published class times, this keeps the free Supabase project from pausing after 7 days of inactivity. Add repository secrets `SUPABASE_URL` and `SUPABASE_SECRET_KEY` (GitHub → Settings → Secrets and variables → Actions), then run it once from the Actions tab. Prerequisite rules are not re-parsed automatically: if a course's prerequisite text changes, it shows as "check prerequisites" until you run `npm run parse-prereqs -- --upload`.

### 9. Major requirements (CS)
Supabase → SQL Editor → run `supabase/migrations/0006_major_progress.sql`. Then re-upload transcripts so saved courses get units.

The **My major** tab is a digital, editable version of the 2026-2027 CS program sheets (all nine tracks, `src/lib/major/sheets/`). Code places courses into slots automatically (`src/lib/major/assign.ts`: max matching, no double counting, track rules like "two different areas" and "one concentration"), and `progress.ts` computes per-section progress and warnings. Students can switch tracks, drag/move/remove courses, and add AP/transfer/petition/humanities credit; edits are saved in `major_progress`. Planned courses are shown in blue and counted separately.

**Print / Save PDF** on My major prints a version laid out like the official program sheet (`src/app/(app)/major/PrintSheet.tsx`); grades, name and SUID are left blank to fill in by hand.

Search and recommendations show where a course would count ("Counts toward your major: Track Requirement B · Depth") and can be filtered to courses that fill remaining requirements. `src/lib/major/impact.ts` answers this by simulating adding the course to the student's sheet with the same engine, so track rules and no-double-counting always apply. The AI ranking step sees this as `countsToward` and may mention it.

The TiS, SoE Science and Engineering Fundamentals lists come from ughb.stanford.edu (2026-27 editions) and live in `src/lib/major/external-lists.ts`, with their source URLs. Update them each academic year.

**Offline development:** after `npm run sync-catalog` (without `--upload`), set `CATALOG_SOURCE=local` and `DEV_SKIP_AUTH=true` in `.env.local` to browse the catalog with `npm run dev` without Supabase. Both settings are ignored in production builds (`DEV_SKIP_AUTH` only works under `npm run dev`).

### 8. Vercel (free hosting)
Import this GitHub repo at https://vercel.com/new, add the same environment variables, deploy, then add the Vercel URL to Supabase's Redirect URLs.

## Privacy
- Transcript PDFs are parsed **in your browser**; the file is never uploaded.
- Only course codes and quarters are stored — no grades, name or student ID.
- Transcript contents are never sent to an AI model.
- `*.pdf` files are git-ignored so real transcripts can't be committed by accident.

## Project layout
```
src/proxy.ts                 runs before every request: refreshes session, redirects signed-out users
src/lib/supabase/            Supabase clients for browser, server and proxy
src/lib/auth/                email-domain check (+ tests)
src/lib/catalog/             catalog parsing, filters, search (+ tests)
scripts/sync-catalog.ts      downloads ExploreCourses → data/catalog.json → Supabase
supabase/migrations/         SQL to paste into the Supabase SQL Editor
src/lib/transcript/          transcript PDF → course list (runs in the browser) (+ tests)
src/lib/prereqs/             prerequisite rules: AI prompt, clean-up, eligibility checker (+ tests)
scripts/parse-prereqs.ts     one-time AI pass over prerequisite text → prereqs/rules.json → Supabase
src/lib/ai/                  Claude client (via Hopscotch)
src/lib/recommend/           recommendation pipeline + prompts (+ tests)
src/app/(app)/recommend/     recommendations page
src/lib/plan/                time conflicts, plan validation, plan data (+ tests)
src/app/(app)/plan/          My plan page, Add-to-plan control
src/lib/major/               CS program sheets, placement engine, progress + warnings (+ tests)
src/app/(app)/major/         My major tab
src/app/(app)/courses/       course search page
src/app/(app)/my-courses/    transcript upload + editable completed-course list
src/app/login/               sign-in page
src/app/auth/callback/       where Google redirects back after sign-in
```
