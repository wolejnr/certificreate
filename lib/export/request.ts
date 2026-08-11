import { isBlank } from "@/lib/text";
import type { CertificateData } from "@/types/certificate";

/** Per-field cap. The four values ride in the render page's query string, so an
 *  unbounded field would eventually exceed what a request line can carry. */
export const MAX_FIELD_LENGTH = 200;

const FIELDS = [
  "recipientName",
  "courseTitle",
  "dateAwarded",
  "instructorName",
] as const;

/** Wording the user sees, matching the form labels in `CertificateForm`. */
const LABELS: Record<(typeof FIELDS)[number], string> = {
  recipientName: "Recipient name",
  courseTitle: "Course or achievement",
  dateAwarded: "Date",
  instructorName: "Instructor",
};

export type ParsedCertificateBody =
  | { ok: true; data: CertificateData }
  | { ok: false; error: string };

/** Boundary validation for the export routes. Feature 8 replaces the body of this
 *  function with a Zod schema and keeps the signature.
 *
 *  A blank field is rejected rather than passed through: the preview substitutes
 *  placeholder text for an empty field, which is right on screen and wrong in a
 *  downloaded file nobody wants reading "Recipient name". */
export function parseCertificateBody(input: unknown): ParsedCertificateBody {
  if (typeof input !== "object" || input === null || Array.isArray(input)) {
    return {
      ok: false,
      error: "Expected a JSON object with the four certificate fields.",
    };
  }

  const body = input as Record<string, unknown>;
  const data = {} as CertificateData;

  for (const field of FIELDS) {
    const value = body[field];

    if (typeof value !== "string") {
      return { ok: false, error: `${LABELS[field]} is required.` };
    }
    if (isBlank(value)) {
      return { ok: false, error: `${LABELS[field]} cannot be empty.` };
    }
    if (value.length > MAX_FIELD_LENGTH) {
      return {
        ok: false,
        error: `${LABELS[field]} must be ${MAX_FIELD_LENGTH} characters or fewer.`,
      };
    }

    // Only the four known fields are copied, so unknown keys cannot reach the
    // render URL. Values keep their original padding: what the user typed is what
    // gets issued.
    data[field] = value;
  }

  return { ok: true, data };
}
