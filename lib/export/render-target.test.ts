import { afterEach, describe, expect, it, vi } from "vitest";
import {
  appOrigin,
  certificateFromSearchParams,
  certificateRenderUrl,
} from "./render-target";
import type { CertificateData } from "@/types/certificate";

const data: CertificateData = {
  recipientName: "Ada Lovelace",
  courseTitle: "Coding With AI",
  dateAwarded: "07/13/2026",
  instructorName: "Brad Traversy",
};

/** What the render page receives: the URL's params back as Next's searchParams shape. */
const decodeUrl = (url: string) =>
  certificateFromSearchParams(Object.fromEntries(new URL(url).searchParams));

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("appOrigin", () => {
  it("falls back to port 3000 when nothing is set", () => {
    vi.stubEnv("PORT", undefined);
    vi.stubEnv("EXPORT_RENDER_ORIGIN", undefined);
    expect(appOrigin()).toBe("http://127.0.0.1:3000");
  });

  it("uses PORT when the platform sets one", () => {
    vi.stubEnv("PORT", "10000");
    vi.stubEnv("EXPORT_RENDER_ORIGIN", undefined);
    expect(appOrigin()).toBe("http://127.0.0.1:10000");
  });

  it("prefers the override over PORT", () => {
    vi.stubEnv("PORT", "10000");
    vi.stubEnv("EXPORT_RENDER_ORIGIN", "http://localhost:4321");
    expect(appOrigin()).toBe("http://localhost:4321");
  });

  it("treats a blank env value as unset", () => {
    vi.stubEnv("PORT", "  ");
    vi.stubEnv("EXPORT_RENDER_ORIGIN", "");
    expect(appOrigin()).toBe("http://127.0.0.1:3000");
  });
});

describe("certificateRenderUrl", () => {
  it("points at the render page on the local origin", () => {
    vi.stubEnv("PORT", "3000");
    vi.stubEnv("EXPORT_RENDER_ORIGIN", undefined);
    expect(certificateRenderUrl(data)).toContain(
      "http://127.0.0.1:3000/render/certificate?",
    );
  });

  it("round-trips every field", () => {
    expect(decodeUrl(certificateRenderUrl(data))).toEqual(data);
  });

  it("round-trips characters that would otherwise break the query string", () => {
    const awkward: CertificateData = {
      recipientName: "Ana & Bob #1",
      courseTitle: "C++ / 100% Done?",
      dateAwarded: "07/13/2026",
      instructorName: "a=b&c=d",
    };
    expect(decodeUrl(certificateRenderUrl(awkward))).toEqual(awkward);
  });

  it("round-trips non-ASCII names", () => {
    const unicode: CertificateData = {
      ...data,
      recipientName: "Zoë Müller-Nørgaard 李明",
      courseTitle: "Café ☕ Basics",
    };
    expect(decodeUrl(certificateRenderUrl(unicode))).toEqual(unicode);
  });

  it("round-trips a plus sign as a plus, not a space", () => {
    const plus: CertificateData = { ...data, courseTitle: "Next.js + React" };
    expect(decodeUrl(certificateRenderUrl(plus)).courseTitle).toBe(
      "Next.js + React",
    );
  });

  it("preserves leading and trailing spaces", () => {
    const padded: CertificateData = { ...data, recipientName: "  Ada  " };
    expect(decodeUrl(certificateRenderUrl(padded)).recipientName).toBe(
      "  Ada  ",
    );
  });
});

describe("certificateFromSearchParams", () => {
  it("reads all four fields", () => {
    expect(certificateFromSearchParams({ ...data })).toEqual(data);
  });

  it("gives a missing param an empty string", () => {
    expect(certificateFromSearchParams({})).toEqual({
      recipientName: "",
      courseTitle: "",
      dateAwarded: "",
      instructorName: "",
    });
  });

  it("treats a repeated param as absent rather than guessing", () => {
    const result = certificateFromSearchParams({
      recipientName: ["Ada", "Grace"],
      courseTitle: "Coding With AI",
      dateAwarded: "07/13/2026",
      instructorName: "Brad Traversy",
    });
    expect(result.recipientName).toBe("");
    expect(result.courseTitle).toBe("Coding With AI");
  });

  it("ignores unrelated params", () => {
    const result = certificateFromSearchParams({ ...data, templateId: "black" });
    expect(result).toEqual(data);
  });

  it("keeps a blank param blank so the page can apply its own fallback", () => {
    expect(certificateFromSearchParams({ recipientName: "" }).recipientName).toBe(
      "",
    );
  });
});
