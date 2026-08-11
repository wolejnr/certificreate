import { isBlank } from "@/lib/text";
import type { CertificateData } from "@/types/certificate";

/** A4 landscape at 96dpi CSS px. Load-bearing: the certificate's font-size is
 *  2.1cqw, so this width alone sets the type scale for the whole design, and
 *  feature 4's `format: 'A4', landscape: true` lays out at exactly these px. */
export const CERT_EXPORT_WIDTH = 1123;
export const CERT_EXPORT_HEIGHT = 794;

/** deviceScaleFactor, giving 3369 x 2382 (roughly 300dpi at A4). */
export const CERT_EXPORT_SCALE = 3;

export const CERTIFICATE_RENDER_PATH = "/render/certificate";

/** The env var that overrides where Chrome looks for the app. */
export const ORIGIN_OVERRIDE_ENV = "EXPORT_RENDER_ORIGIN";

/** Chrome renders over loopback, so the export never leaves the container. Render
 *  sets PORT; `next dev` defaults to 3000 without setting it. */
export function appOrigin(): string {
  const override = process.env[ORIGIN_OVERRIDE_ENV];
  if (override && !isBlank(override)) return override.trim();

  const port = process.env.PORT;
  return `http://127.0.0.1:${port && !isBlank(port) ? port.trim() : 3000}`;
}

export function certificateRenderUrl(data: CertificateData): string {
  const params = new URLSearchParams({
    recipientName: data.recipientName,
    courseTitle: data.courseTitle,
    dateAwarded: data.dateAwarded,
    instructorName: data.instructorName,
  });

  return `${appOrigin()}${CERTIFICATE_RENDER_PATH}?${params}`;
}

type RawSearchParams = Record<string, string | string[] | undefined>;

/** A repeated param arrives as an array, which no caller of ours produces, so it
 *  is treated as absent rather than guessed at. */
const single = (value: string | string[] | undefined): string =>
  typeof value === "string" ? value : "";

/** Never throws: the render page must always produce a certificate, and blank
 *  fields are caught earlier by the export route's validation. */
export function certificateFromSearchParams(
  params: RawSearchParams,
): CertificateData {
  return {
    recipientName: single(params.recipientName),
    courseTitle: single(params.courseTitle),
    dateAwarded: single(params.dateAwarded),
    instructorName: single(params.instructorName),
  };
}
