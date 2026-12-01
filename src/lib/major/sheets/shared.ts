// Sections that are the same on every CS track's 2026-2027 program sheet (except where a track overrides them).
import { list } from "../matchers";
import type { SectionDef, SheetDef } from "../types";
import { MATH_ELECTIVES, MECHANICS_EM, SENIOR_PROJECT } from "./lists";

export const YEAR = "2026-2027";

const AP_NOTE =
  "MATH 19/20/21 or equivalent (10 units AP BC, or transfer, with placement into MATH 51/CME 100) is acceptable. If 6-8 units AP or IB credit are used, must take Math 21.";

export const MATH: SectionDef = {
  id: "math",
  title: "Mathematics",
  minUnits: 26,
  slots: [
    { id: "math.19", label: "MATH 19 Calculus", accepts: list("MATH 19") },
    { id: "math.20", label: "MATH 20", accepts: list("MATH 20") },
    { id: "math.21", label: "MATH 21", accepts: list("MATH 21") },
    { id: "math.cs103", label: "CS 103 Mathematical Foundations of Computing", accepts: list("CS 103") },
    { id: "math.cs109", label: "CS 109 Introduction to Probability for Computer Scientists", accepts: list("CS 109") },
    { id: "math.elective1", label: "Math elective (note 2)", accepts: MATH_ELECTIVES },
    { id: "math.elective2", label: "Math elective (note 2)", accepts: MATH_ELECTIVES },
  ],
  notes: [
    AP_NOTE,
    "CS 157 + PHIL 151 may not be used in combination to satisfy the Math electives requirement.",
    "Students who have taken both MATH 51 & CME 100 receive only 8 units credit in the major.",
  ],
};

export const SCIENCE: SectionDef = {
  id: "science",
  title: "Science",
  minUnits: 11,
  slots: [
    { id: "science.mech", label: "PHYS 41 Mechanics (or PHYS 21 or 61)", accepts: list("PHYS 41, 21, 61, 41E") },
    { id: "science.em", label: "PHYS 43 Electricity and Magnetism (or PHYS 23 or 81)", accepts: list("PHYS 43, 23, 81") },
    {
      id: "science.elective",
      label: "Science elective (note 3)",
      accepts: list("PSYCH 30, PHYS 61, 81"),
      list: "SOE_SCIENCE",
      minUnits: 3,
      excludes: MECHANICS_EM,
    },
  ],
  notes: [
    "Elective: any course of 3 or more units from the SoE Science List, PSYCH 30, or AP Chemistry. A second mechanics or E&M course may not be used (unless it is 61 or 81).",
  ],
};

export const TIS: SectionDef = {
  id: "tis",
  title: "Technology in Society",
  minCourses: 1,
  slots: [{ id: "tis.1", label: "1 course from the Approved TiS list (the year taken)", accepts: [], list: "TIS" }],
  notes: ["The WiM requirement may be met by taking CS 121, CS 181W, or 182W as TiS, or via Senior Project (CS 191W, 194W, or 210B only)."],
};

export const FUNDAMENTALS: SectionDef = {
  id: "fundamentals",
  title: "Engineering Fundamentals",
  minUnits: 10,
  slots: [
    { id: "fund.cs106b", label: "CS 106B Programming Abstractions", accepts: list("CS 106B") },
    { id: "fund.engr", label: "ENGR 40M or 76", accepts: list("ENGR 40M, 76") },
  ],
};

export const CORE: SectionDef = {
  id: "core",
  title: "Core",
  minUnits: 15,
  slots: [
    { id: "core.107", label: "CS 107 or 107E Computer Organization and Systems", accepts: list("CS 107, 107E") },
    { id: "core.111", label: "CS 111 Operating Systems Principles", accepts: list("CS 111") },
    { id: "core.161", label: "CS 161 Design and Analysis of Algorithms", accepts: list("CS 161") },
  ],
  notes: ["CS 103, 106B, 107, 109, 111 and 161 must be taken for 5 units."],
};

export const SENIOR: SectionDef = {
  id: "senior",
  title: "Senior Project",
  minCourses: 1,
  slots: [{ id: "senior.1", label: "At least 3 units of CS 191, 191W, 194, 194W, or 210B", accepts: SENIOR_PROJECT, minUnits: 3 }],
};

/** Builds a standard sheet: shared page 1 + Core + the track's Depth + Senior Project. */
export function standardSheet(track: SheetDef["track"], name: string, depth: SectionDef, groupRules: SheetDef["groupRules"] = []): SheetDef {
  return {
    track,
    name,
    year: YEAR,
    sections: [MATH, SCIENCE, TIS, FUNDAMENTALS, CORE, depth, SENIOR],
    totals: [
      { label: "Math & Science combined", sectionIds: ["math", "science"], minUnits: 37 },
      { label: "CS Core, Depth and Senior Project", sectionIds: ["core", "depth", "senior"], minUnits: 43 },
    ],
    groupRules,
  };
}
