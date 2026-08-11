import type { Browser } from "puppeteer";
import { getBrowser } from "./browser";
import { MAX_CONCURRENT_RENDERS, createRenderQueue } from "./queue";
import {
  CERT_EXPORT_HEIGHT,
  CERT_EXPORT_SCALE,
  CERT_EXPORT_WIDTH,
  ORIGIN_OVERRIDE_ENV,
  certificateRenderUrl,
} from "./render-target";
import type { CertificateData } from "@/types/certificate";

/** Generous on purpose: in dev, Turbopack compiles the render page during the
 *  first navigation, which can outrun Puppeteer's 30s default. */
const TIMEOUT_MS = 60_000;

/** One queue for the process. Production evaluates this module once; only dev HMR
 *  could rebuild it, where a brief overshoot costs nothing. */
const enqueueRender = createRenderQueue(MAX_CONCURRENT_RENDERS);

/** Screenshots the app's own certificate page. The viewport matches the wrapper on
 *  that page exactly, so a plain viewport capture is deterministic: no clip maths,
 *  no element bounds to round. */
export async function renderCertificatePng(
  data: CertificateData,
): Promise<Uint8Array<ArrayBuffer>> {
  const url = certificateRenderUrl(data);

  // Outside the queue: the browser is shared, so waiting on it holds no slot.
  const browser = await getBrowser();

  return enqueueRender(() => capture(browser, url));
}

/** The queued part: everything that costs a renderer process. */
async function capture(
  browser: Browser,
  url: string,
): Promise<Uint8Array<ArrayBuffer>> {
  const page = await browser.newPage();

  try {
    page.setDefaultTimeout(TIMEOUT_MS);
    await page.setViewport({
      width: CERT_EXPORT_WIDTH,
      height: CERT_EXPORT_HEIGHT,
      deviceScaleFactor: CERT_EXPORT_SCALE,
    });

    const response = await page
      .goto(url, { waitUntil: "load", timeout: TIMEOUT_MS })
      .catch((cause: unknown) => {
        throw new Error(
          `Could not reach the certificate page at ${url}. Set ${ORIGIN_OVERRIDE_ENV} if the app is served from another origin.`,
          { cause },
        );
      });

    // Without this an app error page would be captured as if it were a certificate.
    if (!response?.ok()) {
      throw new Error(
        `The certificate page returned ${response?.status() ?? "no response"} for ${url}`,
      );
    }

    // The fonts are app-served via next/font. Skipping this catches the fallback
    // serif instead of Lora, which is the likeliest way to ship a wrong PNG.
    await page.evaluate(() => document.fonts.ready);

    // Puppeteer widens the buffer to ArrayBufferLike, but a screenshot is never
    // backed by a SharedArrayBuffer, and a Response body needs the narrow form.
    // Narrowing here beats copying a couple of megabytes at the route.
    return (await page.screenshot({ type: "png" })) as Uint8Array<ArrayBuffer>;
  } finally {
    // A close failure must not mask why the render failed.
    await page.close().catch(() => {});
  }
}
