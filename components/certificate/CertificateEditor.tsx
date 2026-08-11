"use client";

import { useState } from "react";
import { DEFAULT_CERTIFICATE, withFallbacks } from "@/lib/certificate";
import type { CertificateData } from "@/types/certificate";
import { CertificateForm } from "./CertificateForm";
import { CertificateTemplate } from "./CertificateTemplate";
import { DownloadPngButton } from "./DownloadPngButton";

export function CertificateEditor() {
  const [data, setData] = useState<CertificateData>(DEFAULT_CERTIFICATE);

  return (
    <main className="grid min-h-0 flex-1 grid-cols-1 overflow-y-auto lg:grid-cols-[368px_1fr] lg:overflow-hidden">
      <aside className="border-b border-app-border bg-app-surface px-[18px] pt-5 pb-7 lg:border-r lg:border-b-0 lg:overflow-y-auto">
        <p className="mb-3.5 text-[11px] tracking-[0.12em] text-app-faint uppercase">
          Certificate details
        </p>
        <CertificateForm value={data} onChange={setData} />
      </aside>

      <section className="flex flex-col px-4 pt-[22px] pb-[26px] lg:overflow-y-auto lg:px-8">
        <div className="mb-4 flex items-center text-xs text-app-faint">
          <span>A4 landscape &middot; 297 &times; 210 mm</span>
          <span className="ml-auto">Fit</span>
        </div>

        <div className="mx-auto w-full max-w-[900px]">
          <CertificateTemplate data={withFallbacks(data)} />
        </div>

        {/* Feature 4's Download PDF button becomes a sibling here. */}
        <div className="mx-auto mt-[22px] flex w-full max-w-[900px] justify-center gap-2.5">
          <DownloadPngButton data={data} />
        </div>
      </section>
    </main>
  );
}
