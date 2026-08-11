# Feature: PNG export

**From build-plan:** feature 3
**Status:** complete

## Goal

Turn the certificate into a downloadable file. A server route drives Puppeteer
over the app's own certificate render page and returns a high-resolution PNG, and
a "Download PNG" button in the app saves it.

This is the headline feature: it is the first proof that a server render matches
the browser preview, and feature 4 (PDF) reuses the whole pipeline. The
architectural choice below is what buys that.

**Puppeteer navigates to a real page in this app, it does not render an HTML
string.** A `/render/certificate` page renders `CertificateTemplate` inside the
existing root layout, so the export inherits the same `globals.css`, the same
`--cert-*` variables, the same CSS module, and the same `next/font` families as
the preview. There is no second copy of the styles to drift out of sync. Every
alternative (`renderToStaticMarkup` plus hand-assembled CSS, an inlined style
string) recreates the certificate's styling a second time, which is exactly the
failure this feature exists to rule out.

## Design reference

- `blueprint/reference/app-chrome-mockup.html` lines 382-386 and the `.btn`,
  `.btn-primary`, `.actions` rules at lines 143-158 - the actions row under the
  preview. Build only the primary "Download PNG" button; leave the row able to
  hold the secondary PDF button feature 4 adds beside it.
- `blueprint/reference/cert-example.png` - the certificate itself is finished and
  **must not change**. It is the comparison target for the exported PNG.

## In scope

- `puppeteer` (full package, bundled Chromium) in `dependencies`, plus
  `.puppeteerrc.cjs` so Chrome lands in an in-repo cache
- One shared browser instance for the process, a page per request
- `/render/certificate` - a bare page rendering the certificate at exact export
  dimensions from search params
- `POST /api/export/png` - validates a `CertificateData` body, renders, returns
  `image/png`
- A concurrency cap of 2 renders with a small FIFO queue
- A "Download PNG" button with pending and error states, and a sensible filename

## Out of scope

- **Deployment.** The build plan is explicit: the Render deploy is manual and is
  not a step here. Repo-level config the deploy depends on (`.puppeteerrc.cjs`,
  `.gitignore`) is in scope; touching Render is not.
- PDF export, `page.pdf`, page-size and margin work (feature 4)
- Template picker or any second template (feature 5)
- Brand settings, custom logo, theme overrides in the export (feature 6)
- Saving the generated certificate to history (feature 7)
- Zod. See Scope calls.
- Rate limiting, auth, or access control on either new route (feature 9)
- Progress bars, cancellation, retries

## Scope calls worth overruling if you disagree

1. **Hand-rolled body validation, not Zod.** `project-overview.md` open question
   2 asks whether feature 3 validates its request body when Zod is scheduled at
   feature 8. It has to: a route that reads `body.recipientName` off unknown JSON
   throws a 500 on `null` or a string body. So this feature ships one small
   `parseCertificateBody` returning a result union, with tests. Feature 8 replaces
   the body of that one function with a Zod schema and keeps the signature.
   Installing Zod here would be a mid-feature dependency add for a four-field
   object.
2. **`.puppeteerrc.cjs` is in scope even though the deploy is not.** It is repo
   config, not a remote action, and its absence is the documented cause of "Could
   not find Chrome" on Render. Cost locally: Chrome downloads into `.cache/`
   inside the repo (gitignored) instead of `~/.cache`.
3. **The render page is publicly reachable.** No auth exists in v1, so
   `/render/certificate?recipientName=...` is fetchable by anyone who guesses it.
   It renders escaped text on our own origin, so the exposure is a free page
   render, not a data leak. Marked `noindex`; gating it belongs with the rest of
   the hardening in feature 9.
4. **One PNG size, no options.** No width, scale, or quality parameters in the
   request body. Adding them now invents a contract feature 4 would have to
   re-litigate for print sizes.
5. **A blank field is a 400, not a placeholder export.** The preview substitutes
   "Recipient name" for an empty field, which is right on screen and wrong in a
   downloaded file: nobody wants a certificate that reads "Recipient name". So the
   validator requires all four fields non-blank, reusing `isBlank` from
   `lib/text.ts`, and the button surfaces the message. The render page still runs
   `withFallbacks` as a safety net for a direct visit with a missing param.
   Per-field validation UI in the form stays feature 8's job.

## Build loop

Build one step at a time, never the whole feature at once.

1. Plan mode lays out the step before any code.
2. The AI implements just that step.
3. It shows the diff (not full files); you read it and understand it.
4. You approve, then choose whether to commit a checkpoint or roll straight on.
   Checkpoints are optional; `/complete` makes the real feature-level commit at the end.

Never accept a step you haven't read. If a diff is too big to review, the step was too big, so split it.

## Build steps

- [x] **Step 1 - Puppeteer installed, one browser per process.** Add
  `.puppeteerrc.cjs` pointing `cacheDirectory` at `join(__dirname, '.cache',
  'puppeteer')` and `.cache` to `.gitignore` **before** installing, so Chrome
  downloads to the configured path. Then `npm install puppeteer` (it must land in
  `dependencies`). Add `lib/export/browser.ts` exporting `getBrowser()`, which
  caches its launch promise on `globalThis` and launches with `--no-sandbox`,
  `--disable-setuid-sandbox`, `--disable-dev-shm-usage`. *Done when:* `puppeteer`
  is under `dependencies` in `package.json`, Chrome exists under
  `.cache/puppeteer`, `git status` shows no `.cache` entry, and a throwaway node
  script that imports `lib/export/browser.ts` and calls `getBrowser()` twice
  prints a Chrome version and shows both calls returning the same instance.

- [x] **Step 2 - The render page and the render target.** Add
  `lib/export/render-target.ts` with the export dimensions, `appOrigin()`,
  `certificateRenderUrl(data)`, and `certificateFromSearchParams(params)`. Add
  `app/render/certificate/page.tsx`: a server component that reads
  `searchParams`, decodes them, and renders `<CertificateTemplate>` inside a
  wrapper fixed at exactly `CERT_EXPORT_WIDTH` x `CERT_EXPORT_HEIGHT` px with no
  app chrome, no scrollbars and `noindex` metadata. *Done when:* visiting
  `/render/certificate?recipientName=Ada%20Lovelace&courseTitle=Test&dateAwarded=07/13/2026&instructorName=Brad%20Traversy`
  in a 1200px-wide browser window shows the certificate at full size in the
  serif display face with all four values in place, the page has no topbar, form,
  padding, or dark background around the paper, and `render-target.test.ts`
  passes.

- [x] **Step 3 - Body validation.** Add `lib/export/request.ts` with
  `parseCertificateBody(input: unknown)` returning a result union
  (`{ ok: true, data } | { ok: false, error }`), requiring the four keys as
  non-blank strings via `isBlank`, and `lib/export/filename.ts` with
  `certificateFileName(data)`. No route yet: this step is pure logic so the diff
  stays small and the edge cases get pinned down before anything drives Chrome.
  *Done when:* `request.test.ts` and `filename.test.ts` pass, covering the cases
  in the Testing table, and `npx tsc --noEmit` is clean.

- [x] **Step 4 - The PNG route.** Add `lib/export/png.ts` with
  `renderCertificatePng(data)`: open a page, set the viewport to the export
  dimensions with `deviceScaleFactor: CERT_EXPORT_SCALE`, `goto` the render URL,
  `await document.fonts.ready`, take a **viewport** screenshot, and close the page
  in a `finally`. Wire it and step 3's validator into
  `app/api/export/png/route.ts` (POST, `image/png` plus `Content-Disposition` from
  `certificateFileName`, 400 on a bad body, 500 with a plain message on a render
  failure). *Done when:* `curl -X POST localhost:3000/api/export/png -H
  'content-type: application/json' -d
  '{"recipientName":"Ada Lovelace","courseTitle":"Test","dateAwarded":"07/13/2026","instructorName":"Brad Traversy"}'
  --output out.png` writes a **3369 x 2382** PNG (verify with `file out.png`) that
  is visually identical to the browser preview including the serif title and the
  corner flourishes; a body with a missing or blank field returns 400 with a
  readable message; and after ten renders there is still exactly one Chrome
  browser and no leftover pages.

- [x] **Step 5 - Concurrency cap and queue.** Add `lib/export/queue.ts`: a FIFO
  semaphore capping concurrent renders at 2, and wrap the page work in
  `renderCertificatePng` with it. *Done when:* six parallel curls all return
  valid PNGs of the right size, instrumented logging (or the semaphore's own
  counter in a test) shows no more than 2 renders in flight at once, a render
  that throws still releases its slot so later requests are not blocked, and
  `queue.test.ts` passes.

- [x] **Step 6 - The Download PNG button.** Add a client `DownloadPngButton` that
  posts the current `CertificateData`, turns the response blob into a download
  named by `certificateFileName`, and reads `{ error }` off a non-OK response.
  Render it in an actions row under the preview in `CertificateEditor`, styled per
  the mockup's `.btn-primary`. *Done when:* clicking it in `npm run dev` downloads
  `certificate-ada-lovelace.png` matching the on-screen preview, the button shows
  a disabled pending state during the render and re-enables after, clearing the
  recipient name and clicking shows the 400's message as inline error text rather
  than downloading a broken file, the console stays clean, and `npm run build`
  passes.

## Files / areas

| File | Why |
| ---- | --- |
| `.puppeteerrc.cjs` | in-repo Chrome cache (Step 1, new) |
| `.gitignore` | ignore `.cache` (Step 1) |
| `package.json` | `puppeteer` in `dependencies` (Step 1) |
| `lib/export/browser.ts` | shared browser instance and launch flags (Step 1, new) |
| `lib/export/render-target.ts` | dimensions, origin, render URL, param decode (Step 2, new) |
| `app/render/certificate/page.tsx` | the page Puppeteer screenshots (Step 2, new) |
| `lib/export/request.ts` | body validation (Step 3, new) |
| `lib/export/filename.ts` | download filename, server and client (Step 3, new) |
| `lib/export/png.ts` | the page-level render (Steps 4, 5, new) |
| `app/api/export/png/route.ts` | the POST endpoint (Step 4, new) |
| `lib/export/queue.ts` | concurrency cap (Step 5, new) |
| `components/certificate/DownloadPngButton.tsx` | the button (Step 6, new) |
| `components/certificate/CertificateEditor.tsx` | actions row (Step 6) |
| `components/certificate/CertificateTemplate.tsx` and its module CSS | **must not change** |
| `app/globals.css`, `app/layout.tsx` | **must not change**; the export depends on them as they are |

## Data / contracts

Four contracts get locked here. Feature 4 inherits all of them, so name them
right the first time.

**`POST /api/export/png` request body** - exactly `CertificateData`, no wrapper,
no extra fields:

```json
{
  "recipientName": "Ada Lovelace",
  "courseTitle": "Coding With AI: Planning To Production",
  "dateAwarded": "07/13/2026",
  "instructorName": "Brad Traversy"
}
```

Responses: `200` with `image/png` and a `Content-Disposition: attachment`
filename; `400` with `{ error: string }` for an invalid body (missing key, wrong
type, or blank value); `500` with `{ error: string }` for a render failure. Never
surface a stack trace.

**One filename function, two callers.** A `fetch` + blob download ignores
`Content-Disposition`, so the client's `download` attribute is what names the
file in the app while the header only matters for a direct curl or browser hit.
Both call `certificateFileName`, so the two can never disagree. That is why it
lives in `lib/export/filename.ts` and not inline in either place.

**Route paths.** `/api/export/png` now, `/api/export/pdf` in feature 4, matching
the shape `project-overview.md` predicts. The render page is
`/render/certificate` and is shared by both, not duplicated per format.

**Export dimensions**, in `lib/export/render-target.ts`:

| Constant | Value | Why |
| --- | --- | --- |
| `CERT_EXPORT_WIDTH` | `1123` | A4 landscape at 96dpi CSS px, so feature 4's `format: 'A4', landscape: true` lays out identically |
| `CERT_EXPORT_HEIGHT` | `794` | 1123 / 1.4143, rounded; matches `--cert-aspect` |
| `CERT_EXPORT_SCALE` | `3` | `deviceScaleFactor`, giving 3369 x 2382 (~300dpi at A4) |

The certificate's `font-size: 2.1cqw` means the render width alone sets the type
scale, so changing `CERT_EXPORT_WIDTH` rescales the whole design. Treat it as
load-bearing.

**Capture method: a viewport screenshot, not an element screenshot.** The render
page sizes its wrapper to exactly the export dimensions and the viewport matches,
so `page.screenshot()` with no `clip` and no `fullPage` yields exactly
3369 x 2382 every time. An element screenshot would round the certificate's
fractional `aspect-ratio` height and hand back a size that drifts by a pixel
between runs. Give the wrapper `background: var(--cert-paper)` so the 0.02px the
rounding leaves at the bottom edge is paper, not page background.

**Render page params** - the four `CertificateData` keys as their own query
params, same names, no nesting. `certificateFromSearchParams` coerces a missing
key or a repeated key (`string[]`) to `""` and never throws; the page then runs
the values through the existing `withFallbacks` so a missing param renders the
same placeholder the preview shows.

**`CertificateData` itself does not change.** Feature 7 persists it and the
export posts it unchanged, which is the point of feature 2's contract note.

## Testing

**The test gate is on.** `AGENTS.md` declares `npm test` (Vitest, no globals, so
import `describe`/`it`/`expect` explicitly). Four steps ship logic and therefore
tests, in the same diff as the step:

| Step | Module | Cases that matter |
| --- | --- | --- |
| 2 | `lib/export/render-target.test.ts` | round-trips `data -> url -> data`; encodes `&`, `#`, `+`, `%`, spaces, and non-ASCII names; missing param and repeated param both give `""`; `appOrigin()` honors `PORT` and the override env var, and falls back to `:3000` (use `vi.stubEnv`) |
| 3 | `lib/export/request.test.ts` | valid body passes through unchanged; `null`, a string, an array, a number, `undefined`; each field missing in turn; each field blank and whitespace-only in turn; a field that is a number or an object; extra unknown keys are dropped, not copied through; an absurdly long string (state the cap, or state deliberately that there is none) |
| 3 | `lib/export/filename.test.ts` | spaces to hyphens, accents, punctuation, uppercase, a very long name truncated, a name of only punctuation. A blank name cannot reach it now that validation rejects blanks, but it must still not produce a bare `.png` |
| 5 | `lib/export/queue.test.ts` | at most 2 run concurrently with 5 queued; FIFO order; a rejecting task releases its slot; a task that resolves after others still settles once |

**Not unit tested**, per the scope rule in `coding-standards.md`: `browser.ts`,
`png.ts`, the route handler, the render page, and the button. They drive a real
browser or are UI, and get screenshot, curl, and build evidence instead.

`npm test` must be green before every step is approved, including steps 1, 4, and
6, which add no tests of their own.

Verify the whole feature with:

- `npm test` and `npm run build` passing
- `npm run dev`, then the render page in a browser, then the curl in Step 3
- `file out.png` for dimensions; open the PNG at 100% and compare the title,
  border, corner flourishes, and letter-spaced captions against the preview
- the button in the running app, including the pending and error states
- Chrome process count stable after ten renders (no leaked pages, one browser)

## Notes for the AI

- **Fonts are already app-served.** `next/font/google` self-hosts Geist and Lora
  under `/_next/static/media`, and the root layout puts them on `<html>`. Because
  the render page lives inside `app/` it inherits that layout, so no `@font-face`
  work is needed. Do not add a second font pipeline. Do `await
  page.evaluate(() => document.fonts.ready)` before capturing anyway: without it
  the screenshot can catch the fallback serif, which is the most likely way this
  feature ships a wrong-looking PNG.
- **`serverExternalPackages` is not needed.** `puppeteer` is on Next's built-in
  external list, confirmed in
  `node_modules/next/dist/docs/01-app/03-api-reference/05-config/01-next-config-js/serverExternalPackages.md`.
  Leave `next.config.ts` alone.
- **Origin.** `appOrigin()` returns `http://127.0.0.1:${process.env.PORT ?? 3000}`
  with an env override (`EXPORT_RENDER_ORIGIN`). Local, so the render never leaves
  the container. If dev is on a non-3000 port the export fails with `ECONNREFUSED`:
  catch that and return an error naming the URL tried and the override variable,
  rather than a bare stack trace.
- **Cache the browser on `globalThis`, not a module local.** Dev HMR re-evaluates
  modules and a module-scoped variable leaks a Chrome process per reload. Cache
  the *promise*, not the resolved browser, so two simultaneous first requests
  cannot launch two browsers. Guard against a crashed browser: if the cached one
  is disconnected, drop it and relaunch.
- **Close the page in a `finally`.** A leaked page is a leaked renderer process,
  and this is the single most likely production memory failure.
- **Never let the client bundle reach puppeteer.** `filename.ts` is imported by
  both the button and the route handler, so it must import nothing from
  `browser.ts`, `png.ts`, or `puppeteer`. Keep it dependency-free. The same rule
  rules out a barrel file at `lib/export/index.ts`: one re-export of `png.ts`
  would drag Chromium into the client graph.
- **`searchParams` is a Promise** in Next 16, so the render page is `async` and
  awaits it. Match `layout.tsx`'s style and use the generated `PageProps<'/render/certificate'>`
  helper for its type.
- **The render page must stay dynamic.** It reads `searchParams`, so it is
  request-time by default. Do not add `force-static` or any caching.
- **Do not touch `CertificateTemplate.tsx`, its CSS module, `globals.css`, or
  `layout.tsx`.** The export works precisely because it reuses them untouched. If
  the PNG looks wrong, the bug is in the render page's wrapper or the viewport,
  not the certificate.
- **App chrome uses Tailwind utilities**, per `coding-standards.md`. The button and
  the render page wrapper get utilities, not a new CSS module.
- Route handler errors follow the `{ success, data, error }` spirit of the
  standards adapted to HTTP: a JSON `{ error }` body with a user-safe message,
  logged server-side with the real cause.
- **First request in dev is slow.** Turbopack compiles `/render/certificate` on
  the first `goto`, which can exceed a default timeout. Set an explicit,
  generous navigation timeout and note it, rather than chasing a phantom Chrome
  bug.
- Add `.cache` to `.gitignore` **before** `npm install puppeteer`. In the other
  order Chrome sits in `~/.cache/puppeteer` while `.puppeteerrc.cjs` points
  elsewhere, and the launch fails with "Could not find Chrome"; the fix is
  `npx puppeteer browsers install chrome`.
- The overview records "Env vars: none identified yet" for deployment. This
  feature adds one optional override; mention it at `/complete` so the deployment
  section can be updated.

## As built

Six steps, all verified. What a later feature needs to know:

| Deviation from the spec | Why |
| --- | --- |
| The render page wrapper uses an inline `style` for width/height | `coding-standards.md` forbids inline styles, but the dimensions come from `CERT_EXPORT_WIDTH`/`HEIGHT`. A `w-[1123px]` class would duplicate a load-bearing number that must match the Puppeteer viewport. Every other style on the page is a utility |
| `eslint.config.mjs` exempts `**/*.cjs` from `no-require-imports` | Puppeteer only loads `.puppeteerrc.cjs` via `require` |
| `MAX_FIELD_LENGTH = 200` | The spec left the cap open. The four values ride in the render page's query string, so unbounded fields eventually exceed a request line |
| The certificate is 0.03px *taller* than the wrapper, not shorter | The spec predicted a gap; it is a clip. `overflow-hidden` plus a paper background covers either direction |

Seams for feature 4 (PDF), which reuses this pipeline unchanged:

- `lib/export/render-target.ts` already holds the dimensions, origin, and URL builder. `format: 'A4', landscape: true` lays out at exactly `CERT_EXPORT_WIDTH` x `CERT_EXPORT_HEIGHT` CSS px
- `/render/certificate` is shared, not per-format. Do not duplicate it
- `certificateFileName(data)` hardcodes `.png`. Widen it with a format argument rather than copying `slugify`
- `renderCertificatePng` splits into a public function plus a queued `capture()`. The PDF path should reuse `createRenderQueue`'s single instance rather than creating a second queue, or the cap becomes 4
- `lib/export/filename.ts` must stay free of any puppeteer import: the button bundles it

Known follow-ups, carried out of this feature:

1. **npm install scripts are blocked locally** (`allowScripts`), so Chrome came from an explicit `npx puppeteer browsers install chrome`. If Render's install skips postinstall too, the build ships no Chrome. Handle it in the manual deploy
2. **`EXPORT_RENDER_ORIGIN`** is a new optional env var; `project-plan.md` section 5 still says no env vars are identified
3. **The render page is unauthenticated** (scope call 3). Gating belongs in feature 9
4. **The concurrency cap of 2 is proven by unit test**, not end to end; tuning under real load is feature 9
5. **The certificate's border and corner flourishes render lighter than `blueprint/reference/cert-example.png`.** Pre-existing from feature 1 and untouched here; a `/fix` candidate
