import { describe, expect, it } from "vitest";
import { DEFAULT_CERTIFICATE, withFallbacks } from "./certificate";
import type { CertificateData } from "@/types/certificate";

const blank: CertificateData = {
  recipientName: "",
  courseTitle: "",
  dateAwarded: "",
  instructorName: "",
};

describe("withFallbacks", () => {
  it("leaves filled values alone", () => {
    expect(withFallbacks(DEFAULT_CERTIFICATE)).toEqual(DEFAULT_CERTIFICATE);
  });

  it("substitutes a placeholder for every blank field", () => {
    expect(withFallbacks(blank)).toEqual({
      recipientName: "Recipient name",
      courseTitle: "Course or achievement",
      dateAwarded: "Date",
      instructorName: "Instructor",
    });
  });

  it("treats whitespace-only as blank", () => {
    const result = withFallbacks({ ...blank, recipientName: "   " });
    expect(result.recipientName).toBe("Recipient name");
  });

  it("treats a tab or newline as blank", () => {
    const result = withFallbacks({ ...DEFAULT_CERTIFICATE, courseTitle: "\t\n" });
    expect(result.courseTitle).toBe("Course or achievement");
  });

  it("substitutes only the blank fields, not the whole object", () => {
    const result = withFallbacks({ ...DEFAULT_CERTIFICATE, dateAwarded: "" });
    expect(result.dateAwarded).toBe("Date");
    expect(result.recipientName).toBe(DEFAULT_CERTIFICATE.recipientName);
    expect(result.courseTitle).toBe(DEFAULT_CERTIFICATE.courseTitle);
    expect(result.instructorName).toBe(DEFAULT_CERTIFICATE.instructorName);
  });

  it("keeps a value that has padding but real content", () => {
    const result = withFallbacks({ ...blank, recipientName: "  Ada  " });
    expect(result.recipientName).toBe("  Ada  ");
  });

  it("does not mutate its input", () => {
    const input: CertificateData = { ...blank };
    withFallbacks(input);
    expect(input).toEqual(blank);
  });
});
