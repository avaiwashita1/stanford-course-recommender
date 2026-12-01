import { describe, expect, it } from "vitest";
import { normalizeCode, normalizeEmail } from "./code";

describe("normalizeEmail", () => {
  it("trims and lowercases valid emails", () => {
    expect(normalizeEmail("  SunetID@Stanford.edu ")).toBe("sunetid@stanford.edu");
  });
  it("rejects invalid input", () => {
    expect(normalizeEmail("not an email")).toBeNull();
    expect(normalizeEmail(undefined)).toBeNull();
  });
});

describe("normalizeCode", () => {
  it("keeps digits only", () => {
    expect(normalizeCode(" 123 456 ")).toBe("123456");
    expect(normalizeCode("12-34-56-78")).toBe("12345678");
  });
  it("rejects codes of the wrong length", () => {
    expect(normalizeCode("12345")).toBeNull();
    expect(normalizeCode("12345678901")).toBeNull();
    expect(normalizeCode("abcdef")).toBeNull();
  });
});
