import { describe, expect, it } from "vitest";
import { certificateFileName } from "./filename";
import type { CertificateData } from "@/types/certificate";

const withName = (recipientName: string): CertificateData => ({
  recipientName,
  courseTitle: "Coding With AI",
  dateAwarded: "07/13/2026",
  instructorName: "Brad Traversy",
});

const nameFor = (recipientName: string) =>
  certificateFileName(withName(recipientName));

describe("certificateFileName", () => {
  it("slugs a plain name", () => {
    expect(nameFor("Ada Lovelace")).toBe("certificate-ada-lovelace.png");
  });

  it("lowercases", () => {
    expect(nameFor("ADA LOVELACE")).toBe("certificate-ada-lovelace.png");
  });

  it("collapses runs of spaces into one hyphen", () => {
    expect(nameFor("Ada    Byron   Lovelace")).toBe(
      "certificate-ada-byron-lovelace.png",
    );
  });

  it("strips accents rather than dropping the letters", () => {
    expect(nameFor("Zoë Müller-Nørgaard")).toBe(
      "certificate-zoe-muller-n-rgaard.png",
    );
  });

  it("replaces punctuation with separators", () => {
    expect(nameFor("Dr. Ada Lovelace, PhD")).toBe(
      "certificate-dr-ada-lovelace-phd.png",
    );
  });

  it("trims leading and trailing separators", () => {
    expect(nameFor("  ...Ada...  ")).toBe("certificate-ada.png");
  });

  it("keeps digits", () => {
    expect(nameFor("Student 42")).toBe("certificate-student-42.png");
  });

  it("strips a hyphen the truncation lands exactly on", () => {
    // 59 a's + separator puts the cut at character 60, on the hyphen itself.
    const result = nameFor(`${"a".repeat(59)} bcdefgh`);
    expect(result).toBe(`certificate-${"a".repeat(59)}.png`);
    expect(result).not.toContain("-.png");
  });

  it("truncates mid-word when the cut does not land on a separator", () => {
    expect(nameFor(`${"a".repeat(58)} bcdefgh`)).toBe(
      `certificate-${"a".repeat(58)}-b.png`,
    );
  });

  it("caps the slug length", () => {
    const slug = nameFor("b".repeat(200)).replace("certificate-", "").replace(".png", "");
    expect(slug.length).toBe(60);
  });

  it("falls back rather than producing a bare extension for a punctuation-only name", () => {
    expect(nameFor("!!!???")).toBe("certificate.png");
  });

  it("falls back for a name with no Latin characters", () => {
    expect(nameFor("李明")).toBe("certificate.png");
  });

  it("falls back for a blank name", () => {
    expect(nameFor("")).toBe("certificate.png");
    expect(nameFor("   ")).toBe("certificate.png");
  });

  it("always ends in .png", () => {
    for (const name of ["Ada", "", "!!!", "李明", "a".repeat(300)]) {
      expect(nameFor(name).endsWith(".png")).toBe(true);
    }
  });

  it("never contains a path separator or space", () => {
    const result = nameFor("../../etc/passwd Ada");
    expect(result).not.toMatch(/[/\\ ]/);
    expect(result).toBe("certificate-etc-passwd-ada.png");
  });
});
