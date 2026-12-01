// Course lists published by the School of Engineering on ughb.stanford.edu, 2026-27 editions.
// Copied from the tables on these pages (retrieved 2026-12-01):
//   https://ughb.stanford.edu/courses/tech-in-society
//   https://ughb.stanford.edu/courses/science
//   https://ughb.stanford.edu/courses/engineering-fundamentals
// Re-check these each academic year: a TiS course only counts if it was on the list the year it was taken.
import type { ExternalLists } from "./assign";
import { list } from "./matchers";

const codes = (...parts: string[]) => new Set(list(...parts).map((m) => m.code));

/** Technology in Society, 2026-27. ENERGY 177A+B must both be taken (3 units each). */
export const TIS_2026_27 = codes(
  "AA 252; ARCHLGY 151; BIOE 131, 177; CEE 102A, 145E; CLASSICS 168; COMM 154, 166",
  "CS 120, 121, 139, 152, 182, 182W, 222, 256, 278, 329X; DATASCI 154; EARTHSYS 125",
  "ENGR 145, 148; ENERGY 177A, 177B; EPS 194; FEMGEN 144, 147; HUMBIO 174; MS&E 179; NBIO 101",
  "POLISCI 114S; PUBLPOL 114, 134; STS 1, 115, 200J",
);

/** SoE Science list, 2026-27 (the CS science elective also requires 3+ units; labs don't qualify). */
export const SOE_SCIENCE_2026_27 = codes(
  "BIO 45, 46, 47, 81, 82, 83, 84, 85, 86, 150; CEE 63, 64, 70",
  "CHEM 31A, 31B, 31E, 33, 121, 123; EARTHSYS 2, 10, 11; GEOPHYS 110; HUMBIO 2A, 3A, 4A",
  "PHYSICS 21, 22, 23, 24, 25, 26, 41, 41E, 42, 43, 44, 45, 46, 61, 61L, 71, 71L, 81, 89L",
);

/** Engineering Fundamentals list, 2026-27 (only one CS class allowed). */
export const ENGR_FUNDAMENTALS_2026_27 = codes(
  "ENGR 10, 14, 15, 20, 21, 40M, 42, 50, 50E, 50M, 55, 60, 62; MS&E 111DS; ENGR 65; EE 65; ENGR 76",
  "CS 106A, 106AX, 106B; ENGR 80; BIOE 80; ENGR 90; CEE 70",
);

export const EXTERNAL_LISTS: ExternalLists = {
  TIS: TIS_2026_27,
  SOE_SCIENCE: SOE_SCIENCE_2026_27,
  ENGR_FUNDAMENTALS: ENGR_FUNDAMENTALS_2026_27,
};

export const EXTERNAL_LIST_SOURCES = {
  TIS: "https://ughb.stanford.edu/courses/tech-in-society",
  SOE_SCIENCE: "https://ughb.stanford.edu/courses/science",
  ENGR_FUNDAMENTALS: "https://ughb.stanford.edu/courses/engineering-fundamentals",
} as const;
