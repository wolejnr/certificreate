"use client";

import { useState } from "react";
import { certificateFileName } from "@/lib/export/filename";
import type { CertificateData } from "@/types/certificate";

interface DownloadPngButtonProps {
  data: CertificateData;
}

const GENERIC_ERROR = "Could not generate the certificate. Please try again.";

/** The route answers a failure with `{ error }`. Anything else (an HTML error page,
 *  a proxy timeout) falls back rather than showing the user a parse failure. */
function errorFrom(body: unknown): string {
  if (
    typeof body === "object" &&
    body !== null &&
    "error" in body &&
    typeof body.error === "string"
  ) {
    return body.error;
  }
  return GENERIC_ERROR;
}

export function DownloadPngButton({ data }: DownloadPngButtonProps) {
  const [isPending, setIsPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function download() {
    setIsPending(true);
    setError(null);

    try {
      const response = await fetch("/api/export/png", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(data),
      });

      if (!response.ok) {
        setError(errorFrom(await response.json().catch(() => null)));
        return;
      }

      const url = URL.createObjectURL(await response.blob());
      const link = document.createElement("a");
      link.href = url;
      link.download = certificateFileName(data);
      document.body.append(link);
      link.click();
      link.remove();

      // Revoked on the next task, not this one: some browsers cancel a download
      // still being handed off if its blob URL disappears in the same tick.
      setTimeout(() => URL.revokeObjectURL(url), 0);
    } catch {
      setError("Could not reach the server. Check your connection and try again.");
    } finally {
      setIsPending(false);
    }
  }

  return (
    <div className="flex flex-col items-center gap-2">
      <button
        type="button"
        onClick={download}
        disabled={isPending}
        aria-busy={isPending}
        className="cursor-pointer rounded-sm border border-transparent bg-app-accent px-5 py-2.5 font-[550] text-app-accent-ink hover:bg-app-accent-hover disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isPending ? "Generating..." : "Download PNG"}
      </button>

      {error && (
        <p role="alert" className="text-center text-xs text-red-400">
          {error}
        </p>
      )}
    </div>
  );
}
