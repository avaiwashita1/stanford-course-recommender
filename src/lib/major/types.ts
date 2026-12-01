// Types for CS program sheets ("major requirements") and the student's progress on them.

/** Matches a course code, e.g. { code: "CS 247", anySuffix: true } matches CS 247, CS 247A, CS 247B. */
export interface Matcher {
  code: string;
  anySuffix?: boolean;
  /** Course only counts if taken for at least this many units (e.g. CS 293 "for 3+ units"). */
  minUnits?: number;
}

/** Lists that live outside the program sheet (ughb.stanford.edu); filled in by step C. */
export type ExternalList = "TIS" | "SOE_SCIENCE" | "ENGR_FUNDAMENTALS";

export interface SlotDef {
  id: string; // unique across all sheets, e.g. "math.19" or "ai.depth.b1"
  label: string; // what the program sheet says, e.g. "MATH 19 Calculus"
  accepts: Matcher[];
  /** Also accept anything on this external list. */
  list?: ExternalList;
  /** Optional slots count units but aren't required. */
  optional?: boolean;
  /** One "Humanities replacement" custom entry may go in a slot with this flag. */
  humanitiesAllowed?: boolean;
  /** Minimum units for the course placed here (e.g. senior project, science elective). */
  minUnits?: number;
  /** Matchers that must never fill this slot (e.g. "may not be any CS 106"). */
  excludes?: Matcher[];
}

export interface SectionDef {
  id: string;
  title: string;
  minUnits?: number;
  minCourses?: number;
  slots: SlotDef[];
  /** Fine print shown under the section. */
  notes?: string[];
}

/** Rules that change which courses each slot accepts, decided as a group. */
export type GroupRule =
  | {
      // "Two courses, each from a different area"
      type: "distinctAreas";
      slotIds: string[];
      areas: { name: string; courses: Matcher[] }[];
    }
  | {
      // "Satisfy the requirements of one of the following concentrations"
      type: "concentration";
      slotIds: string[];
      options: { name: string; groups: Matcher[][] }[]; // groups[i] fills slotIds[i]
    };

export interface SheetDef {
  track: TrackId;
  name: string; // "Artificial Intelligence"
  year: string; // "2026-2027"
  sections: SectionDef[];
  /** Cross-section minimums, e.g. "37 units min. Math & Science combined". */
  totals: { label: string; sectionIds: string[]; minUnits: number }[];
  groupRules: GroupRule[];
}

export type TrackId = "ai" | "compbio" | "compeng" | "hci" | "info" | "systems" | "theory" | "unspec" | "viscomp";

/** Something that can be placed on the sheet: a course from the record/plan, or a custom entry. */
export interface SheetEntry {
  key: string; // course code, or "custom:<id>"
  courseId: string | null; // null for custom entries without a real code
  label: string; // "CS 221 · Artificial Intelligence" or "AP Calculus BC"
  units: number | null; // null = unknown
  letterGrade: boolean | null; // null = unknown / not graded yet
  status: "completed" | "in_progress" | "planned" | "custom";
  tag?: CustomTag;
  term?: string | null;
  crossListings: string[];
  /** Custom entries only: extra slots this entry fills (units counted once, in its main slot). */
  alsoCovers?: string[];
}

export type CustomTag = "ap" | "transfer" | "petition" | "humanities";

export interface CustomEntry {
  id: string;
  label: string;
  courseId?: string | null; // optional real code (e.g. transfer course equivalent)
  units: number;
  tag: CustomTag;
  slotId: string;
  /** Other slots this credit also satisfies, e.g. AP Calculus BC covering MATH 19 and 20. Units count once. */
  alsoCovers?: string[];
}

/** The student's manual edits. Keyed by entry key. */
export interface Overrides {
  /** entry key -> slot id it is pinned to, or "excluded" to keep it off the sheet. */
  placements: Record<string, string>;
}
