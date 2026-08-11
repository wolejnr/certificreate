import type { CertificateData } from "@/types/certificate";

/** Long enough for a real name, short enough to stay readable in a downloads list. */
const MAX_SLUG_LENGTH = 60;

/** Imports nothing but a type: this module is used by the browser bundle as well as
 *  the route handler, so it must never reach anything that pulls in puppeteer. */
function slugify(value: string): string {
  return value
    .normalize("NFKD")
    // Drop the combining marks NFKD just split off, so "Zoë" becomes "zoe".
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, MAX_SLUG_LENGTH)
    // Truncation can land mid-separator and leave a trailing hyphen.
    .replace(/-+$/, "");
}

/** Names the downloaded file. Called by both the route's Content-Disposition and
 *  the button's download attribute, so the two cannot disagree. */
export function certificateFileName(data: CertificateData): string {
  const slug = slugify(data.recipientName);
  return slug ? `certificate-${slug}.png` : "certificate.png";
}
