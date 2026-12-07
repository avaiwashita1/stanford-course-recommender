# Stanford Course Recommender

**Live site:** https://stanford-course-recommender.vercel.app (use "Continue as guest", no account needed)

Picking courses at Stanford means checking several things at once, each in a different place:

1. **Can I take it?** Prerequisites are free text in ExploreCourses, checked by hand.
2. **Does it count?** Major and degree requirements live on PDF program sheets.
3. **Does it fit?** Meeting times have to fit around the rest of your schedule.
4. **Do I want it?** You have to find courses you actually care about among 9,000+.

This app brings all four into one tool. Describe what you want to learn in plain English, and you get only courses you can take, that fit your schedule and count toward your major. Each one comes with a short reason why it fits.

Built for CS 193T: Thinking with AI. It covers undergraduates and the 2026–27 academic year; major tracking is for the CS major (all nine tracks).

---

## Features

| Page | What it does |
|---|---|
| **Recommendations** | Type your interests, pick filters (quarter, meeting days, units, "only courses that count toward my CS requirements") and get up to 10 courses with a "Why it fits" explanation. |
| **My courses** | Upload your unofficial transcript (PDF) or add courses by hand. These count toward prerequisites and are never recommended again. |
| **Search courses** | Search the whole catalog, with "Only courses I can take" and "Hide courses that conflict with my schedule" filters, and prerequisite status on every course. |
| **My plan** | A quarter-by-quarter planner with a weekly calendar. Save courses without committing and tick them into your schedule. Overlapping courses are allowed, so you can keep two options while deciding; they show side by side in the calendar with an "Overlaps" label. Each quarter tab shows its unit total, and each course keeps one colour in the list and the calendar. |
| **My major** | An editable digital version of the CS program sheet for your track. Your courses are placed into requirement slots automatically. You can drag them between slots, add AP, transfer or petition credit, see warnings for exceptions, and print the sheet as a PDF. |

Courses you plan for an earlier quarter count toward prerequisites in later quarters. For example, CS 106B in Autumn makes CS 107 eligible in Winter. Only courses ticked into your schedule count toward My major and prerequisites; saved ones don't.

---

## How a recommendation is made

The design rule is **code for the rules, AI for the fuzzy parts.** Anything a student can't negotiate is exact, unit-tested code: prerequisites, time conflicts, units and requirement matching. AI (Claude Sonnet) only matches interests, writes explanations, and reads prerequisite text once.

Here is one real query traced through the pipeline (`src/lib/recommend/pipeline.ts`). The student is a sophomore on the AI track who has taken CS 106A, CS 106B, CS 103, CS 107, CS 109, MATH 19, MATH 20, MATH 21, MATH 51 and PHYSICS 41.

| Step | Done by | What happens | In the example |
|---|---|---|---|
| 1. Your courses | Code | The transcript is read **in your browser**. Only course codes, quarters and units are saved, never grades. | The 10 courses above. |
| 2. Interests → search phrases | AI | Claude turns the interests text into search phrases. | *"I'm interested in AI for healthcare and robotics. I'd like something hands-on with a final project, not too theory-heavy."* with Winter ticked became 12 phrases, including *artificial intelligence, healthcare ai, medical imaging, robotics, computer vision, human robot interaction…* |
| 3. Search | Code | Postgres full-text search over the 9,024 courses in the 2026–27 catalog, within the filters. | 134 Winter courses match at least one phrase. |
| 4. Filter | Code | Drops courses you've taken or can't take yet (prerequisites, units, days), and courses that clash with your schedule unless you tick "Include courses that conflict with my schedule". | 7 removed: MATH 51 and CS 109 (already taken); BMDS 271 *Foundation Models for Healthcare* (needs CS 229, CS 231N or CS 224N); AA 229 (needs CS 221 or CS 238); CS 121 (needs PWR 1 and 2); and 2 more. That leaves 127 eligible, and the 60 best text matches go to Claude. |
| 5. Rank and explain | AI + code | Claude picks the top 10 and writes "Why it fits". Code then throws out any pick that wasn't in the eligible list. | Top pick: SYMSYS 161A *Building Frontier Healthcare AI Applications*. |

![Recommendation form with interests and filters](docs/screenshots/recommend-form.jpg)
![Recommendation result with "Why it fits"](docs/screenshots/recommend-results.jpg)

Only the interests text and public catalog data go to the AI, never your course list. Each request costs roughly 3–5¢ and takes about 20 seconds.

### Prerequisites

Course prerequisites are written as free text ("CS 107 or equivalent; recommended: CS 109"). Claude converted each course's prerequisite text **once** into a structured rule: all of these groups, any one option per group. These rules are cached in `prereqs/rules.json`. Deterministic code then cleans them up and does all checking:

- "Recommended" preparation and corequisites are never enforced.
- "Or consent of instructor", "or equivalent", knowledge requirements, courses not offered this year and ambiguous text are marked **unclear**. These courses are shown with a "? Check prerequisites" label, never hidden.
- A course is hidden only when a clear course requirement is missing.

### Major requirements

Each CS track's program sheet is defined as data (`src/lib/major/sheets/`). A matching engine (`src/lib/major/assign.ts`) places courses into slots with no double counting and applies track rules such as "two different areas" and "one concentration". Search and recommendations show where a course would count ("Counts toward your major: Track Requirement B"). They work this out by simulating adding the course to your sheet with the same engine.

![My plan: quarter tabs, saved courses and weekly calendar](docs/screenshots/my-plan.jpg)
![My major: editable CS program sheet](docs/screenshots/my-major.jpg)

---

## Privacy

- Transcript PDFs are parsed **in your browser**; the file is never uploaded.
- Only course codes, titles, quarters, units and whether a course was letter-graded are stored. No grades, name or student ID.
- Your course list is never sent to an AI model.
- Each student can only read their own data (Supabase Row Level Security).
- `*.pdf` files are git-ignored, so real transcripts can't be committed by accident.

---

## Tech stack

All on free tiers.

- **Next.js 16** (TypeScript, App Router, Tailwind) hosted on **Vercel**
- **Supabase**: Postgres with full-text search, and sign-in (email codes and guest mode)
- **Claude Sonnet** through the Hopscotch API, for search phrases, ranking and explanations, and the one-time prerequisite reading
- **ExploreCourses** public XML feed for the catalog, re-synced every 3 days by GitHub Actions
- **Vitest** for unit tests, and **dnd-kit** for drag and drop

---

## Project structure

The files most worth reading:

```
src/lib/                      All logic. Every hard rule here has unit tests (*.test.ts) next to it.
  recommend/pipeline.ts         The recommendation pipeline (steps 2–5 above)
  recommend/ai.ts, prompts.ts   The two Claude calls and their prompts
  prereqs/evaluate.ts           Checks a student against a prerequisite rule
  prereqs/normalize.ts          Cleans up AI-parsed rules (corequisites, cross-listings, course families)
  prereqs/annotate.ts           Per-course eligibility, quarters that fit, and section choices
  plan/conflicts.ts             Time-conflict detection
  plan/validate.ts              Checks run before adding or ticking a course in the plan
  plan/colors.ts                Consistent colour per course
  major/sheets/                 The 9 CS track program sheets, as data
  major/assign.ts               Places courses into requirement slots (matching, track rules)
  major/progress.ts             Per-section progress and exception warnings
  major/impact.ts               "Counts toward your major" for search and recommendations
  transcript/                   Unofficial-transcript PDF parser (runs in the browser)
  catalog/                      Catalog XML parsing, filters, search

src/app/(app)/                Pages
  recommend/  courses/  plan/  major/  my-courses/

src/app/login/                Sign-in (email code or guest)
src/proxy.ts                  Runs before every request: refreshes the session, redirects signed-out users

scripts/sync-catalog.ts       Downloads ExploreCourses → data/catalog.json → Supabase
scripts/parse-prereqs.ts      One-time AI pass over prerequisite text → prereqs/rules.json → Supabase
prereqs/rules.json            Cached AI prerequisite output (committed, so re-runs only send new text)
supabase/migrations/          Database tables, run in order in the Supabase SQL Editor
.github/workflows/            Catalog sync every 3 days (this also keeps Supabase from pausing)
```

---

## Running it yourself

```bash
npm install
cp .env.example .env.local   # fill in the values (see below)
npm run dev                  # http://localhost:3000
```

Before committing, run:

```bash
npm test && npx tsc --noEmit && npm run lint
```

### Setup steps

1. **Supabase:** create a free project at https://supabase.com. Copy the Project URL and the publishable key (Project Settings → API Keys) into `.env.local`. Also add the **secret** key as `SUPABASE_SECRET_KEY`; it's server-only, so never expose it to the browser or commit it.
2. **Database:** in Supabase → SQL Editor, run each file in `supabase/migrations/` in order (`0001` … `0007`).
3. **Sign-in:**
   - **Guest mode:** enable Authentication → Sign In / Providers → *Allow anonymous sign-ins*. Set `ALLOW_GUEST=false` to turn it off.
   - **Email codes:** edit the *Magic Link* and *Confirm signup* email templates to show `{{ .Token }}` rather than a link. University mail scanners "pre-click" links and use them up.
   - `ALLOWED_EMAIL_DOMAIN` limits email sign-in to one domain (default `stanford.edu`).
4. **Catalog:** run `npm run sync-catalog -- --upload` (~30 seconds, ~9,000 courses).
5. **Prerequisites:** set `HOPSCOTCH_API_KEY`, then run `npm run parse-prereqs -- --upload`. Cached rules are reused, so only new or changed text is sent.
6. **Recommendations:**
   - They need `HOPSCOTCH_API_KEY` on the server.
   - `RECOMMEND_MODEL` defaults to `anthropic/claude-sonnet-5`.
   - `RECOMMEND_DAILY_LIMIT` caps requests per student (default 20 per 24 hours).
7. **Deploy:**
   - Import the repo at https://vercel.com/new and add the same environment variables. Mark the secret ones as server-only.
   - For the scheduled catalog sync, add the repository secrets `SUPABASE_URL` and `SUPABASE_SECRET_KEY` (GitHub → Settings → Secrets and variables → Actions → Repository secrets).

**Offline development:** run `npm run sync-catalog` without `--upload`, then set `CATALOG_SOURCE=local` and `DEV_SKIP_AUTH=true` to browse without Supabase. Both only work under `npm run dev`.

**Google sign-in (optional):** create an OAuth client in Google Cloud (a personal Gmail account works). Add it under Supabase → Authentication → Providers → Google, then set `NEXT_PUBLIC_GOOGLE_AUTH_ENABLED=true`.

### Yearly upkeep

- The Technology in Society (TiS), School of Engineering Science and Engineering Fundamentals lists in `src/lib/major/external-lists.ts` come from ughb.stanford.edu; update them each academic year.
- If a course's prerequisite text changes, it shows "? Check prerequisites" until you re-run `npm run parse-prereqs -- --upload`.

---

## Limitations and future work

- Only the lecture or seminar time is checked for clashes, not discussion or lab sections. Sections with times "TBA" never count as conflicts.
- The program sheet is a planning aid; your official sheet is approved by the CS department.
- **Planned:** course evaluations (ratings, workload) with the Registrar's permission; more majors and minors, and multi-year plans; Stanford Google sign-in; a user study with CS students.
