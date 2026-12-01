// Helpers for the email sign-in code flow.

/** Normalizes an email address; returns null if it doesn't look like one. */
export function normalizeEmail(input: unknown): string | null {
  const email = String(input ?? "").trim().toLowerCase();
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email : null;
}

/** Keeps only digits from what the student typed ("123 456" -> "123456"). Supabase codes are 6–10 digits. */
export function normalizeCode(input: unknown): string | null {
  const code = String(input ?? "").replace(/\D/g, "");
  return code.length >= 6 && code.length <= 10 ? code : null;
}
