import puppeteer, { type Browser } from "puppeteer";

/** `--disable-dev-shm-usage` is the load-bearing one: containers give Chrome a
 *  tiny /dev/shm and it dies mid-render with "Target closed" without it. */
const LAUNCH_ARGS = [
  "--no-sandbox",
  "--disable-setuid-sandbox",
  "--disable-dev-shm-usage",
];

/** Cached on globalThis rather than in module scope because dev HMR re-evaluates
 *  this module, and a module-local would leak a Chrome process per reload. The
 *  cached value is the launch *promise*, so two simultaneous first requests wait
 *  on one launch instead of racing into two browsers. */
const cache = globalThis as typeof globalThis & {
  certificreateBrowser?: Promise<Browser>;
};

function launch(): Promise<Browser> {
  const launched = puppeteer.launch({ args: LAUNCH_ARGS });
  cache.certificreateBrowser = launched;

  // A failed launch must not poison the cache, or every later request replays
  // the same rejection instead of trying again.
  launched.catch(() => {
    if (cache.certificreateBrowser === launched) {
      cache.certificreateBrowser = undefined;
    }
  });

  return launched;
}

/** The one browser this process uses. Callers open and close their own page. */
export async function getBrowser(): Promise<Browser> {
  const cached = cache.certificreateBrowser;
  if (!cached) return launch();

  const browser = await cached.catch(() => null);
  if (browser?.connected) return browser;

  // Chrome crashed. Clear only the slot we saw fail: another caller may already
  // have installed a fresh launch while we were awaiting this one.
  if (cache.certificreateBrowser === cached) {
    cache.certificreateBrowser = undefined;
  }
  return cache.certificreateBrowser ?? launch();
}
