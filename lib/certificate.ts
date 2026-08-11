import { isBlank } from "@/lib/text";
import type { CertificateData } from "@/types/certificate";

/** Feature 6a swaps instructorName for the stored brand value, so this stays the
 *  single place a default lives. */
export const DEFAULT_CERTIFICATE: CertificateData = {
  recipientName: "Marcus Whitfield",
  courseTitle: "Coding With AI: Planning To Production",
  dateAwarded: "07/13/2026",
  instructorName: "Brad Traversy",
};

const PLACEHOLDERS: CertificateData = {
  recipientName: "Recipient name",
  courseTitle: "Course or achievement",
  dateAwarded: "Date",
  instructorName: "Instructor",
};

const orPlaceholder = (value: string, placeholder: string) =>
  isBlank(value) ? placeholder : value;

/** Preview-only substitution. The form keeps the raw values, so clearing a field
 *  leaves the input empty to type into while the certificate still reads as a
 *  certificate rather than showing a bare rule. */
export function withFallbacks(data: CertificateData): CertificateData {
  return {
    recipientName: orPlaceholder(data.recipientName, PLACEHOLDERS.recipientName),
    courseTitle: orPlaceholder(data.courseTitle, PLACEHOLDERS.courseTitle),
    dateAwarded: orPlaceholder(data.dateAwarded, PLACEHOLDERS.dateAwarded),
    instructorName: orPlaceholder(
      data.instructorName,
      PLACEHOLDERS.instructorName,
    ),
  };
}
