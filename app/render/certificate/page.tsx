import type { Metadata } from "next";
import { CertificateTemplate } from "@/components/certificate/CertificateTemplate";
import { withFallbacks } from "@/lib/certificate";
import {
  CERT_EXPORT_HEIGHT,
  CERT_EXPORT_WIDTH,
  certificateFromSearchParams,
} from "@/lib/export/render-target";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

/** The page Puppeteer screenshots. It renders inside the root layout on purpose:
 *  that is what gives the export the same globals.css, --cert-* variables and
 *  next/font families as the preview, so the two cannot drift. */
export default async function CertificateRenderPage({
  searchParams,
}: PageProps<"/render/certificate">) {
  const data = certificateFromSearchParams(await searchParams);

  return (
    // Sized from the constants rather than a utility class so the wrapper and the
    // Puppeteer viewport can never disagree. overflow-hidden absorbs the sub-pixel
    // the certificate's aspect-ratio leaves over.
    <div
      className="overflow-hidden bg-[var(--cert-paper)]"
      style={{ width: CERT_EXPORT_WIDTH, height: CERT_EXPORT_HEIGHT }}
    >
      <CertificateTemplate data={withFallbacks(data)} />
    </div>
  );
}
