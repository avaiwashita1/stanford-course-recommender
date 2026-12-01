// The nine 2026-2027 CS track program sheets. Each Depth section is copied from its sheet's notes.
import { list } from "../matchers";
import type { Matcher, SectionDef, SheetDef, SlotDef, TrackId } from "../types";
import { GENERAL_CS_ELECTIVES as GEN } from "./lists";
import { CORE, FUNDAMENTALS, SENIOR, TIS, YEAR, standardSheet } from "./shared";

const union = (...lists: Matcher[][]): Matcher[] => {
  const seen = new Set<string>();
  return lists.flat().filter((m) => {
    const k = `${m.code}|${m.anySuffix ?? ""}|${m.minUnits ?? ""}`;
    return !seen.has(k) && seen.add(k);
  });
};
const slot = (id: string, label: string, accepts: Matcher[], extra: Partial<SlotDef> = {}): SlotDef => ({ id, label, accepts, ...extra });
const depth = (slots: SlotDef[], extra: Partial<SectionDef> = {}): SectionDef => ({
  id: "depth",
  title: "Depth: Track and Electives",
  minUnits: 25,
  minCourses: 7,
  slots,
  ...extra,
});
const HUMANITIES_NOTE = 'Students may replace one track elective with a course from the "Eligible Humanities Electives" section of the CS Bulletin.';

// ---------- Artificial Intelligence ----------
const AI_AREAS = [
  { name: "AI Methods", courses: list("CS 224R, 228, 229, 229M, 234, 238") },
  { name: "Natural Language Processing", courses: list("CS 124, 224N, 224S, 224V") },
  { name: "Vision", courses: list("CS 131, 231A, 231N") },
  { name: "Robotics", courses: list("CS 123, 137A, 223A, 237A") },
];
const AI_B = union(...AI_AREAS.map((a) => a.courses));
const AI_C = union(
  AI_B,
  list("CS 157, 205L, 230, 236, 257; Stats 315A, 315B", "CS 235, 279", "CS 224W", "CS 256", "CS151, 227B", "CS 225A, 327A, 329 (any suffix); ENGR 205", "CS229S", "CS222"),
);
const AI_ELECTIVE = union(
  AI_B,
  AI_C,
  GEN,
  list("CS 325B, 326, 342; EE 263, 278, 364A, 364B; MS&E 252, 355; PHIL 152; PSYCH 204A, 204B, 209; STATS 200, 202, 203, 205, 220, 271; APPPHYS 293"),
);
const ai = standardSheet(
  "ai",
  "Artificial Intelligence",
  depth(
    [
      slot("ai.a", "CS 221 AI: Principles and Techniques (Track Requirement A)", list("CS 221")),
      slot("ai.b1", "Track Requirement B (note 4)", AI_B),
      slot("ai.b2", "Track Requirement B (note 4)", AI_B),
      slot("ai.c", "Track Requirement C (note 5)", AI_C),
      slot("ai.e1", "Elective (note 6)", AI_ELECTIVE, { humanitiesAllowed: true }),
      slot("ai.e2", "Elective (note 6)", AI_ELECTIVE, { humanitiesAllowed: true }),
      slot("ai.e3", "Elective (note 6)", AI_ELECTIVE, { humanitiesAllowed: true }),
      slot("ai.opt", "Optional Elective", AI_ELECTIVE, { optional: true, humanitiesAllowed: true }),
    ],
    { notes: ["Track Requirement B: two courses, each from a different area.", "CS 329 (any suffix) in Track C requires advisor approval.", HUMANITIES_NOTE] },
  ),
  [{ type: "distinctAreas", slotIds: ["ai.b1", "ai.b2"], areas: AI_AREAS }],
);

// ---------- Information ----------
const INFO_AREAS = [
  { name: "Information-based AI applications", courses: list("CS 224N, 224S, 229, 233, 234") },
  { name: "Database and Information Systems", courses: list("CS112, 140E, 147L, 151, 246") },
  { name: "Information Systems in Biology", courses: list("CS 235, 270, 274") },
  { name: "Information Systems on the Web", courses: list("CS 224W") },
];
const INFO_B = union(...INFO_AREAS.map((a) => a.courses));
const INFO_ELECTIVE = union(INFO_B, GEN);
const info = standardSheet(
  "info",
  "Information",
  depth(
    [
      slot("info.a1", "CS 124 From Languages to Information (Track Requirement A)", list("CS 124")),
      slot("info.a2", "CS 145 Introduction to Databases (Track Requirement A)", list("CS 145")),
      slot("info.b1", "Track Requirement B (note 4)", INFO_B),
      slot("info.b2", "Track Requirement B (note 4)", INFO_B),
      slot("info.e1", "Elective (note 5)", INFO_ELECTIVE, { humanitiesAllowed: true }),
      slot("info.e2", "Elective (note 5)", INFO_ELECTIVE, { humanitiesAllowed: true }),
      slot("info.e3", "Elective (note 5)", INFO_ELECTIVE, { humanitiesAllowed: true }),
      slot("info.opt", "Optional Elective", INFO_ELECTIVE, { optional: true, humanitiesAllowed: true }),
    ],
    { notes: ["Track Requirement B: two courses, each from a different area.", HUMANITIES_NOTE] },
  ),
  [{ type: "distinctAreas", slotIds: ["info.b1", "info.b2"], areas: INFO_AREAS }],
);

// ---------- Visual Computing ----------
const VC_CORE = list("CS225A, 248A, 248B, 231N");
const VC_DEPTH = list("CS205L, 223A, 224R, 225A, 231A, 231N, 233, 248A, 248B, 348C, 348K, 348I, 448I; EE267");
const VC_TRACK_ELECTIVE = union(list("CS 123, 131, 148, 149, 221, 224N, 229, 230, 234, 236, 448B, 448Z; EE261"), VC_DEPTH);
const viscomp = standardSheet(
  "viscomp",
  "Visual Computing",
  depth(
    [
      slot("vc.core1", "Visual Computing Core: any one of CS 225A, 248A, 248B, 231N", VC_CORE),
      slot("vc.core2", "Visual Computing Core: any one of CS 225A, 248A, 248B, 231N", VC_CORE),
      slot("vc.d1", "Visual Computing Depth (note 4)", VC_DEPTH),
      slot("vc.d2", "Visual Computing Depth (note 4)", VC_DEPTH),
      slot("vc.d3", "Visual Computing Depth (note 4)", VC_DEPTH),
      slot("vc.te", "Track Elective (note 5)", VC_TRACK_ELECTIVE, { humanitiesAllowed: true }),
      slot("vc.e", "Elective (note 6)", GEN),
      slot("vc.opt", "Optional Elective (note 6)", GEN, { optional: true }),
    ],
    { notes: [HUMANITIES_NOTE] },
  ),
);

// ---------- Unspecialized ----------
const UN_B = list("CS 112, 140E, 143");
const unspec = standardSheet(
  "unspec",
  "Unspecialized",
  depth([
    slot("un.a", "CS 154 Intro Automata and Complexity Theory (Track Requirement A)", list("CS 154")),
    slot("un.b", "One of CS 112, 140E, or 143 (Track Requirement B)", UN_B),
    slot("un.c", "Track Requirement C (note 4)", union(UN_B, list("CS 144, 155, 242, 244C; EE 180"))),
    slot("un.d", "Track Requirement D (note 5)", list("CS 221, 223A, 228, 229, 231A, 238")),
    slot("un.e", "Track Requirement E (note 6)", list("CS 145, 147, 148, 168, 173A, 248A, 248B, 279")),
    slot("un.e1", "Elective (note 7)", GEN),
    slot("un.e2", "Elective (note 7)", GEN),
    slot("un.opt", "Optional Elective (note 7)", GEN, { optional: true }),
  ]),
);

// ---------- Theory ----------
const TH_B = list("CS 168, 255, 261, 265");
const TH_C = union(TH_B, list("CS 143, 151, 155, 157 (or PHIL 151), 166, 205L, 228, 233, 235, 236, 242, 250, 251, 254, 259Q, 263, 264, 269I, 355"));
const TH_ELECTIVE = union(TH_B, TH_C, GEN, list("CS 254B; CME 302; Phil 152"));
const theory = standardSheet(
  "theory",
  "Theory",
  depth(
    [
      slot("th.a", "CS 154 Intro Automata and Complexity Theory (Track Requirement A)", list("CS 154")),
      slot("th.b", "Track Requirement B (note 4)", TH_B),
      slot("th.c1", "Track Requirement C (note 5)", TH_C),
      slot("th.c2", "Track Requirement C (note 5)", TH_C),
      slot("th.e1", "Elective (note 6)", TH_ELECTIVE, { humanitiesAllowed: true }),
      slot("th.e2", "Elective (note 6)", TH_ELECTIVE, { humanitiesAllowed: true }),
      slot("th.e3", "Elective (note 6)", TH_ELECTIVE, { humanitiesAllowed: true }),
      slot("th.opt", "Optional Elective", TH_ELECTIVE, { optional: true, humanitiesAllowed: true }),
    ],
    { notes: [HUMANITIES_NOTE] },
  ),
);

// ---------- Systems ----------
const SY_B = list("CS 143; EE 180");
const SY_C = union(SY_B, list("CS 144, 145, 149, 155, 217, 240, 240LX, 242, 243, 244C; EE 271, 282"));
const SY_ELECTIVE = union(SY_C, GEN, list("CS 241, 295, 340R, 343D, 349D, 349H, 448I; EE 108, 382A, 382C, 384S"));
const systems = standardSheet(
  "systems",
  "Systems",
  depth(
    [
      slot("sy.a", "One of CS 112 or 140E (Track Requirement A)", list("CS 112, 140E")),
      slot("sy.b", "One of CS 143, EE 180 (Track Requirement B)", SY_B),
      slot("sy.c1", "Track Requirement C (note 4)", SY_C),
      slot("sy.c2", "Track Requirement C (note 4)", SY_C),
      slot("sy.e1", "Elective (note 5)", SY_ELECTIVE, { humanitiesAllowed: true }),
      slot("sy.e2", "Elective (note 5)", SY_ELECTIVE, { humanitiesAllowed: true }),
      slot("sy.e3", "Elective (note 5)", SY_ELECTIVE, { humanitiesAllowed: true }),
      slot("sy.opt", "Optional Elective", SY_ELECTIVE, { optional: true, humanitiesAllowed: true }),
    ],
    { notes: [HUMANITIES_NOTE] },
  ),
);

// ---------- Computer Engineering ----------
const CE_CONCENTRATIONS = [
  { name: "Digital Systems", groups: [list("EE 109"), list("EE 271"), list("CS112, CS140E")] },
  { name: "Robotics and Mechatronics", groups: [list("CS 205L"), list("CS 223A"), list("ME 210, CS 225A")] },
  { name: "Networking", groups: [list("CS112, CS140E"), list("CS 144"), list("CS 240, CS240LX, 241, 244C; EE 179")] },
];
const CE_C = union(...CE_CONCENTRATIONS.flatMap((c) => c.groups));
const compeng = standardSheet(
  "compeng",
  "Computer Engineering",
  depth(
    [
      slot("ce.a1", "EE 108 Digital System Design (Track Requirement A)", list("EE 108")),
      slot("ce.a2", "EE 180 Digital Systems Architecture (Track Requirement A)", list("EE 180")),
      slot("ce.b1", "Track Requirement B (note 4)", list("EE 101A, 101B, 102A, 102B")),
      slot("ce.b2", "Track Requirement B (note 4)", list("EE 101A, 101B, 102A, 102B")),
      slot("ce.c1", "Track Requirement C (note 5)", CE_C),
      slot("ce.c2", "Track Requirement C (note 5)", CE_C),
      slot("ce.c3", "Track Requirement C (note 5)", CE_C),
    ],
    { notes: ["Track Requirement C: satisfy the requirements of one concentration (Digital Systems, Robotics and Mechatronics, or Networking)."] },
  ),
  [{ type: "concentration", slotIds: ["ce.c1", "ce.c2", "ce.c3"], options: CE_CONCENTRATIONS }],
);

// ---------- Human-Computer Interaction ----------
const HCI_MEZZ = list("CS 177, 278, 448B");
const HCI_6 = union(list("CS 177, 206, 210A, 222, 224C, 247 (any suffix), 329X, 377 (any suffix for three or more units)"), HCI_MEZZ);
const hci = standardSheet(
  "hci",
  "Human-Computer Interaction",
  depth(
    [
      slot("hci.a1", "CS 147 Introduction to HCI Design (Track Requirement A)", list("CS 147")),
      slot("hci.a2", "CS 247 HCI Design Studio (Track Requirement A, any suffix)", list("CS 247 (any suffix)")),
      slot("hci.a3", "CS 347 HCI: Foundations and Frontiers (Track Requirement A), or COMM 254 / COMM 224 + an HCI elective", list("CS 347; COMM 254, 224")),
      slot("hci.b", "CS 147L or 146J (Track Requirement B)", list("CS 147L, 146J")),
      slot("hci.c", "HCI Mezzanine (Track Requirement C, note 5)", HCI_MEZZ),
      slot("hci.e1", "Elective: note 5 or note 6", HCI_6, { humanitiesAllowed: true }),
      slot("hci.e2", "Elective: note 5, 6 or 7", union(HCI_6, GEN), { humanitiesAllowed: true }),
      slot("hci.opt", "Optional Elective: note 6 or 7", union(HCI_6, GEN), { optional: true, humanitiesAllowed: true }),
    ],
    {
      notes: [
        "Using COMM 254 or 224 instead of CS 347 requires an additional HCI elective from note 5 or 6.",
        "Some HCI project courses are limited enrollment.",
        HUMANITIES_NOTE,
      ],
    },
  ),
);

// ---------- Computational Biology (different page 1) ----------
const CB_3 = list("146J, 147L, 448B; DATASCI 112");
const CB_4 = list("CS 279, 371; BIOMEDIN 210, 214, 215, 217, 219, 222, 260, 273B; IMMUNOL 207");
export const CB_AREAS = [
  { name: "AI Methods", courses: list("224R, 224W, 228, 229, 229S, 234, 238") },
  { name: "Natural Language Processing", courses: list("CS 124, 224N, 224V") },
  { name: "Vision", courses: list("CS131, 231N") },
];
const CB_5 = union(...CB_AREAS.map((a) => a.courses));
const CB_6 = union(
  list("CS 147, 148, 154, 166, 168, 230, 248A; BIO 183, 187; BIOC 241; EE 263, 364A; MS&E 152, 252; STATS 141, 202, 203, 205, 206, 211, 315A, 315B; ChemEng 150; AppPhys 294"),
  CB_3,
  CB_4,
  CB_5,
);
const CB_7 = union(
  list("BIOE 220; BMDS 272; CHEMENG 150, 174; GENE 211; HUMBIO 151R; ME 281; APPPHYS 294; BIO 81, 82, 83, 84, 85, 86, 112, 214, 230; CHEM 31A, 31B, 31E, 33, 141, 143, 171, 181; BIOC 241; DBIO 210; SURG 101"),
  CB_4,
);
const CB_BIO = list("BIO 82, 83, 85, 86; HUMBIO 2A, 3A, 4A");
const compbio: SheetDef = {
  track: "compbio",
  name: "Computational Biology",
  year: YEAR,
  sections: [
    {
      id: "math",
      title: "Mathematics",
      minUnits: 20,
      slots: [
        slot("cb.math.19", "MATH 19 Calculus", list("MATH 19")),
        slot("cb.math.20", "MATH 20", list("MATH 20")),
        slot("cb.math.21", "MATH 21", list("MATH 21")),
        slot("cb.math.cs103", "CS 103 Mathematical Foundations of Computing", list("CS 103")),
        slot("cb.math.cs109", "CS 109 Introduction to Probability for Computer Scientists", list("CS 109")),
      ],
      notes: ["MATH 19/20/21 or equivalent (10 units AP BC, or transfer, with placement into MATH 51/CME 100) is acceptable."],
    },
    {
      id: "science",
      title: "Biology",
      minUnits: 12,
      slots: [
        slot("cb.bio1", "BIO 82/83/85/86 or HUMBIO 2A/3A/4A", CB_BIO),
        slot("cb.bio2", "BIO 82/83/85/86 or HUMBIO 2A/3A/4A", CB_BIO),
        slot("cb.bio3", "BIO 82/83/85/86 or HUMBIO 2A/3A/4A", CB_BIO),
      ],
      notes: ["Take the BIO sequence (any 3 of 82, 83, 85, 86) or the HUMBIO sequence (2A, 3A, 4A)."],
    },
    TIS,
    {
      ...FUNDAMENTALS,
      minUnits: 8,
      slots: [
        FUNDAMENTALS.slots[0],
        slot("cb.fund.elective", "Engineering Fundamentals elective (note 2)", [], { list: "ENGR_FUNDAMENTALS", excludes: list("CS 106 (any suffix)") }),
      ],
      notes: ["Elective: one course from the ENGR Fundamentals list; may not be any CS 106."],
    },
    CORE,
    {
      id: "depth",
      title: "Depth",
      minUnits: 25,
      slots: [
        slot("cb.173a", "CS 173A Foundations of Computational Human Genomics", list("CS 173A")),
        slot("cb.221", "CS 221 Artificial Intelligence: Principles and Techniques", list("CS 221")),
        slot("cb.db", "CS 145 or 246 Databases, Mining Massive Datasets", list("CS 145, 246")),
        slot("cb.r3", "Restricted Elective: Data Visualization (note 3)", CB_3),
        slot("cb.r4", "Restricted Elective: Comp Bio (note 4)", CB_4),
        slot("cb.r5", "Restricted Elective: AI (note 5)", CB_5),
        slot("cb.r6", "Restricted Elective: Quant Tools (note 6)", CB_6),
        slot("cb.r7", "Restricted Elective: Application Areas (note 7)", CB_7),
      ],
      notes: ["Quant Tools may be a course from a distinct area of note 5 (not the same area as your AI elective)."],
    },
    { ...SENIOR, title: "Senior Project" },
  ],
  totals: [
    { label: "Math & Science combined", sectionIds: ["math", "science"], minUnits: 32 },
    { label: "CS Core, Depth and Senior Project", sectionIds: ["core", "depth", "senior"], minUnits: 43 },
  ],
  groupRules: [],
};

export const SHEETS: Record<TrackId, SheetDef> = { ai, compbio, compeng, hci, info, systems, theory, unspec, viscomp };

export const TRACK_OPTIONS: { id: TrackId; name: string }[] = Object.values(SHEETS)
  .map((s) => ({ id: s.track, name: s.name }))
  .sort((a, b) => a.name.localeCompare(b.name));
