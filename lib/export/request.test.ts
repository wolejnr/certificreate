import { describe, expect, it } from "vitest";
import { MAX_FIELD_LENGTH, parseCertificateBody } from "./request";
import type { CertificateData } from "@/types/certificate";

const valid: CertificateData = {
  recipientName: "Ada Lovelace",
  courseTitle: "Coding With AI",
  dateAwarded: "07/13/2026",
  instructorName: "Brad Traversy",
};

const FIELDS = [
  "recipientName",
  "courseTitle",
  "dateAwarded",
  "instructorName",
] as const;

/** Narrows to the failure arm so a regression to `ok: true` fails loudly rather
 *  than reading `error` off the wrong shape. */
function expectRejected(input: unknown): string {
  const result = parseCertificateBody(input);
  if (result.ok) throw new Error("expected the body to be rejected");
  return result.error;
}

describe("parseCertificateBody", () => {
  it("accepts a valid body unchanged", () => {
    const result = parseCertificateBody({ ...valid });
    expect(result).toEqual({ ok: true, data: valid });
  });

  it("keeps padding inside a field, since that is what the user typed", () => {
    const result = parseCertificateBody({ ...valid, recipientName: "  Ada  " });
    expect(result.ok && result.data.recipientName).toBe("  Ada  ");
  });

  it.each([
    ["null", null],
    ["a string", '{"recipientName":"Ada"}'],
    ["an array", [valid]],
    ["a number", 42],
    ["undefined", undefined],
    ["a boolean", true],
  ])("rejects %s as a body", (_label, input) => {
    expect(expectRejected(input)).toBe(
      "Expected a JSON object with the four certificate fields.",
    );
  });

  it("accepts an empty object as an object, but rejects it for missing fields", () => {
    expect(expectRejected({})).toBe("Recipient name is required.");
  });

  it.each(FIELDS)("rejects a body missing %s", (field) => {
    const body: Record<string, unknown> = { ...valid };
    delete body[field];
    expect(expectRejected(body)).toContain("is required");
  });

  it.each(FIELDS)("rejects a blank %s", (field) => {
    expect(expectRejected({ ...valid, [field]: "" })).toContain(
      "cannot be empty",
    );
  });

  it.each(FIELDS)("rejects a whitespace-only %s", (field) => {
    expect(expectRejected({ ...valid, [field]: " \t\n " })).toContain(
      "cannot be empty",
    );
  });

  it.each([
    ["a number", 2026],
    ["an object", { first: "Ada" }],
    ["an array", ["Ada"]],
    ["null", null],
  ])("rejects a field that is %s", (_label, value) => {
    expect(expectRejected({ ...valid, recipientName: value })).toBe(
      "Recipient name is required.",
    );
  });

  it("names the offending field in the message", () => {
    expect(expectRejected({ ...valid, courseTitle: "" })).toBe(
      "Course or achievement cannot be empty.",
    );
    expect(expectRejected({ ...valid, dateAwarded: "" })).toBe(
      "Date cannot be empty.",
    );
    expect(expectRejected({ ...valid, instructorName: "" })).toBe(
      "Instructor cannot be empty.",
    );
  });

  it("drops unknown keys rather than copying them through", () => {
    const result = parseCertificateBody({
      ...valid,
      templateId: "black-border",
      __proto__: { polluted: true },
      logoDataUrl: "data:image/png;base64,AAAA",
    });
    expect(result).toEqual({ ok: true, data: valid });
    expect(result.ok && Object.keys(result.data)).toEqual([...FIELDS]);
  });

  it("accepts a field exactly at the length cap", () => {
    const atCap = "a".repeat(MAX_FIELD_LENGTH);
    const result = parseCertificateBody({ ...valid, courseTitle: atCap });
    expect(result.ok && result.data.courseTitle).toBe(atCap);
  });

  it("rejects a field one character over the cap", () => {
    expect(
      expectRejected({ ...valid, courseTitle: "a".repeat(MAX_FIELD_LENGTH + 1) }),
    ).toBe(`Course or achievement must be ${MAX_FIELD_LENGTH} characters or fewer.`);
  });

  it("rejects an absurdly long field", () => {
    expect(
      expectRejected({ ...valid, recipientName: "a".repeat(100_000) }),
    ).toContain("characters or fewer");
  });

  it("reports the first problem when several fields are wrong", () => {
    expect(expectRejected({ recipientName: "", courseTitle: "" })).toBe(
      "Recipient name cannot be empty.",
    );
  });
});
