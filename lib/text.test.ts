import { describe, expect, it } from "vitest";
import { isBlank } from "./text";

describe("isBlank", () => {
  it("treats an empty string as blank", () => {
    expect(isBlank("")).toBe(true);
  });

  it("treats whitespace-only as blank", () => {
    expect(isBlank("   ")).toBe(true);
    expect(isBlank("\t\n")).toBe(true);
  });

  it("treats real content as not blank", () => {
    expect(isBlank("Marcus Whitfield")).toBe(false);
  });

  it("does not trim the caller's value, only tests it", () => {
    expect(isBlank(" a ")).toBe(false);
  });
});
