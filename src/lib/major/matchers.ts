// Parses course lists written the way program sheets write them, e.g.
//   "CS: 112, 123, 157 (or PHIL 151), 195 (max 4 units), 247 (any suffix), 293 (for 3+ units); EE 108, 180"
// A bare number inherits the most recent department. Notes in parentheses are understood.
import { normalizeCourseCode } from "@/lib/catalog/code";
import type { Matcher } from "./types";

// Department names the program sheets write differently from the catalog/transcripts.
const DEPT_ALIASES: Record<string, string> = { PHYS: "PHYSICS" };
// Renamed departments: accept both the old and the new name (same course numbers).
const DEPT_ALSO: Record<string, string> = { BIOMEDIN: "BMDS" };

export function parseList(text: string): Matcher[] {
  const out: Matcher[] = [];
  let dept = "CS";
  // Split on commas/semicolons, but keep parenthesised notes with their item.
  const items = text.match(/[^,;()]+(\([^)]*\))?/g) ?? [];
  for (const raw of items) {
    let item = raw.trim();
    if (!item) continue;
    let note = "";
    const paren = item.match(/\(([^)]*)\)\s*$/);
    if (paren) {
      note = paren[1].toLowerCase();
      item = item.slice(0, paren.index).trim();
    }
    const withDept = item.match(/^([A-Za-z&]{2,10})\.?\s*([0-9][0-9A-Za-z]*)$/);
    const bare = item.match(/^([0-9][0-9A-Za-z]*)$/);
    let code: string | null = null;
    if (withDept) {
      dept = withDept[1].toUpperCase();
      dept = DEPT_ALIASES[dept] ?? dept;
      code = normalizeCourseCode(`${dept} ${withDept[2]}`);
    } else if (bare) {
      code = normalizeCourseCode(`${dept} ${bare[1]}`);
    }
    if (!code) continue;
    const m: Matcher = { code };
    if (note.includes("any suffix")) m.anySuffix = true;
    const minUnits = note.match(/(?:for\s+)?(\d+)\+?\s*units?/);
    if (minUnits && /\+|or more|three or more|for/.test(note) && !note.includes("max")) m.minUnits = Number(minUnits[1]);
    if (note.includes("three or more")) m.minUnits = 3;
    out.push(m);
    const also = DEPT_ALSO[dept];
    if (also) out.push({ ...m, code: m.code.replace(`${dept} `, `${also} `) });
    const alt = note.match(/^or\s+([a-z&]+\s*[0-9][0-9a-z]*)$/i);
    if (alt) {
      const altCode = normalizeCourseCode(alt[1]);
      if (altCode) out.push({ code: altCode });
    }
  }
  return out;
}

export const list = (...parts: string[]): Matcher[] => parts.flatMap(parseList);

/** Does a course code (or one of its cross-listings) match? Units are checked separately. */
export function codeMatches(codes: string[], m: Matcher): boolean {
  return codes.some((c) => c === m.code || (m.anySuffix && new RegExp(`^${escape(m.code)}[A-Z]+$`).test(c)));
}

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\&]/g, "\\$&");
