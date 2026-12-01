// Course lists copied verbatim from the 2026-2027 CS program sheets.
import { list } from "../matchers";

/** Note: "General CS Electives" (identical on every track's sheet). */
export const GENERAL_CS_ELECTIVES = list(
  "112, 123, 124, 131, 137A, 139, 140E, 143, 144, 145, 146J, 146S, 147, 147L, 148, 149, 151, 154, 155, 157 (or PHIL 151), 166, 168, 171, 173A, 177, " +
    "195 (max 4 units), 197, 197C, 205L, 206, 210A, 212, 217, 221, 222, 223A, 224G, 224N, 224R, 224S, 224V, 224W, 225A, 227B, 228, 229, 229B, 229M, 229S, 230, 231A, " +
    "231N, 232, 233, 234, 235, 237A, 237B, 238, 240, 240LX, 242, 243, 244C, 246, 247 (any suffix), 248 (any suffix), 249I, 250, 251, 254, 254B, 255, 256, 257, 258, 259Q, 261, " +
    "263, 264, 265, 269I, 270, 272, 273B, 273C, 274, 275, 278, 279, 281, 293 (for 3+ units), 323, 330, 336, 342, 348 (any suffix), 355, 361, 377G, 448B; CEE 342; CME 108; EE " +
    "108, 180, 267, 282, 364A, 374; ENGR 245; MS&E 244, 265, 296; DATASCI 112",
);

/** Page 1 note (2): Math electives. */
export const MATH_ELECTIVES = list("Math 51, 52, 53, 104, 107, 108, 109, 110, 113; CS 157, 205L; PHIL 151; CME 100, 102, 104; ENGR 108");

/** Senior Project: "At least 3 units of 191, 191W, 194, 194W, or 210B". */
export const SENIOR_PROJECT = list("CS 191, 191W, 194, 194W, 210B");

/** Courses that may not be the science elective ("a second mechanics or E&M course ... unless it is 61 or 81"). */
export const MECHANICS_EM = list("PHYS 21, 23, 41, 41E, 43");
