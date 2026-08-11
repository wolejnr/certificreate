# Certificreate - Project Overview

> Turn a name, course, and date into an on-brand course certificate, exported as a
> high-resolution PNG and a print-ready PDF in seconds.

## Problem

Course-completion certificates are made by hand in Canva today: duplicate the
design, retype the recipient's name, course, and date, then export. It is slow,
error-prone, and impossible to hand off or automate. Certificreate replaces that
manual loop with three inputs and two downloads, with room to add more designs
over time.

## Users

- **Brad / Traversy Media (primary)** - issues certificates to students finishing
  a course. Needs speed, and output that matches the existing brand exactly.
- **Other course creators, bootcamps, workshop hosts, event organizers
  (secondary)** - want branded certificates without a designer or Canva.
- **Students (later, not v1)** - self-serve their own certificate after finishing
  a course.

**v1 has no login and no access tiers.** Everything is anonymous and local to the
browser.

## Features

In `build-plan.md` order. Item 3 is the headline: it is the first proof that the
server render matches the browser preview, and every export after it rides on the
same pipeline.

1. **Certificate template** - the "Black Border" design recreated as a
   self-contained, themeable HTML/CSS component with placeholder data and the
   logo mark.
2. **Form + live preview** - name, course, date, and instructor inputs bound to
   the template, updating live as you type.
3. **PNG export (headline)** - a server route renders the template through
   Puppeteer and returns a high-resolution PNG. Render deployment happens right
   after this works locally, by hand, and is not a build step.
4. **PDF export** - the same pipeline outputs a landscape, print-ready PDF at the
   correct page size and margins.
5. **Template/style system** - several templates sharing one CSS-variable theme,
   plus a picker, structured so new designs drop in cleanly.
6. **Brand settings (local)** - logo, colors, and instructor name saved in local
   storage and applied to the chosen template.
   - **6a. Instructor + colors** - `BrandSettings` type, local-storage store,
     settings panel, instructor default, theme-color overrides applied to both
     preview and export.
   - **6b. Logo upload** - upload a logo as a data URL, replace the placeholder
     mark, carry it through the export pipeline.
7. **Certificate history (local)** - every generated certificate saved locally,
   listed, re-openable and re-downloadable; last form values remembered.
8. **Input polish** - date picker and formatting, Zod validation, long-name
   auto-fit, empty states.
9. **Production hardening on Render** - instance sizing under real renders,
   render queue behavior under concurrency, env cleanup, custom domain.

## Data model

**No server-side database in v1.** Data is either shipped in code or held in the
browser's local storage. Files are generated on demand and downloaded, never
stored.

### Template (in code, static)

Shipped with the app, not user data.

- `id` (string) - stable identifier, for example `black-border`
- `name` (string) - display name in the picker
- `component` - the HTML/CSS markup for the design
- `fonts` - self-hosted `@font-face` families the design needs
- `themeVars` - the CSS custom properties the design exposes for theming
- `logoAsset` - the default centered mark, replaceable by brand settings

> **Lock `id` early.** Features 6 and 7 persist `templateId` in local storage, so
> renaming a template id silently orphans saved history and brand settings.

### BrandSettings (local storage, one record)

- `instructorName` (string) - default signatory, editable per certificate
- `logoDataUrl` (string | null) - uploaded logo, base64 data URL (6b)
- `colors` (record of theme variable to value) - overrides applied to the chosen
  template. > TODO: which theme variables are user-editable is not decided

### CertificateHistoryEntry (local storage, list)

- `id` (string) - unique per entry
- `recipientName` (string)
- `courseTitle` (string)
- `dateAwarded` (string) - the date shown on the certificate
- `instructorName` (string) - as used for this certificate, not the current default
- `templateId` (string) - references `Template.id`
- `createdAt` (number | string) - generation timestamp, for ordering

> Snapshot the values used at generation time. Re-opening an old certificate must
> reproduce what was issued, not re-apply today's brand settings.

### LastFormValues (local storage, one record)

- `recipientName`, `courseTitle`, `dateAwarded`, `instructorName`, `templateId`

Restored on load so the form is never empty.

> TODO: no retention cap is decided. Local storage is size-limited (roughly 5MB)
> and a logo data URL alone can be large, so history growth needs a bound.

### Product direction (not v1)

Only if Certificreate becomes a product: users, organizations and their brand
settings, issued certificates with verification slugs and file URLs, CSV batch
jobs, billing records.

## Tech stack

- **Next.js (App Router) + TypeScript** - app framework and routes
- **Tailwind CSS v4** - styling, CSS-first theming via `@theme`
- **shadcn/ui** - component layer for the app chrome (not yet installed)
- **Puppeteer (full package, bundled Chromium)** - the render engine; one browser
  launched at boot, a new page per request, producing both PNG and PDF from the
  same HTML/CSS so preview and export never drift
- **Self-hosted web fonts** - `@font-face` families matching the Canva serif, so
  the container render matches the browser preview
- **Browser local storage** - brand settings, certificate history, last form
  values. No database in v1
- **Zod** - input validation (scheduled at feature 8)
- **Render** - hosting, as a persistent web service

Later, only if it becomes a product: Render Postgres + Prisma, Clerk, Cloudflare
R2, Stripe, CSV bulk zip via archiver or jszip.

## UI/UX

One focused screen. Form on the left (name, course, date, template picker), live
certificate preview on the right with **Download PNG** and **Download PDF**. On
mobile the form stacks above the preview. The preview is the real template scaled
down, so what you see is what you get. A brand-settings panel and a history list
sit alongside the form, both local-storage backed.

The certificate artifact keeps the existing brand: formal and classic, serif
display headline, letter-spaced small-cap labels, the blue double-line border with
corner flourishes, and the centered logo mark between the instructor and date
lines. It stays light and print-friendly. The app chrome around it is clean,
modern, and dark-mode-first per `coding-standards.md`.

No login anywhere in v1.

Routes:

- `/` - the whole app: form, preview, brand settings, history
- Export routes - server handlers for PNG (feature 3) and PDF (feature 4).
  > TODO: exact paths not fixed by the plans; `/api/export/png` and
  > `/api/export/pdf` are the expected shape

## Deployment

Target host: **Render**, as a persistent web service (not serverless). Deployed by
hand once feature 3 renders a PNG locally, then auto-deploy stays on.

- **App type** - Next.js web service, Node runtime
- **Build** - `npm run build`; **Start** - `npm run start`
- **Instance** - Starter minimum, Standard (2GB) preferred. No free tier: spin-down
  plus Chrome memory makes it unusable
- **Chrome cache** - `.puppeteerrc.cjs` at the repo root pointing `cacheDirectory`
  at `join(__dirname, '.cache', 'puppeteer')` so the build-time Chrome download
  ships with the deploy. Add `.cache` to `.gitignore`
- **Launch flags** - `--no-sandbox`, `--disable-setuid-sandbox`,
  `--disable-dev-shm-usage` (small `/dev/shm` in containers crashes Chrome
  mid-render with "Target closed")
- **Puppeteer must sit in `dependencies`**, not `devDependencies`, or the
  production install skips it
- **Concurrency** - one browser for the process, a page per request, capped at 1 to
  2 concurrent renders behind a small queue
- **Fonts** - served by the app via `@font-face`, with `document.fonts.ready`
  awaited before capture. Never rely on container system fonts
- **Recovery** - if "Could not find Chrome" resurfaces after a Puppeteer bump, use
  "Clear build cache & deploy"
- **Env vars** - none identified yet. > TODO
- **Health check path** - > TODO
- **Custom domain** - planned in feature 9, not yet named. > TODO

## Open questions

1. **`project-plan.md` has no section 8 (Deployment).** All deployment facts above
   were pulled from section 5 and the build plan's "Deployment notes". Consider
   adding section 8 so the plan is self-contained.
2. **Zod arrives late.** Section 5 names Zod as the validator, but the build plan
   schedules it at feature 8, after the export routes in 3 and 4 already accept
   input. Decide whether feature 3 validates its request body from the start, or
   whether unvalidated input is acceptable until 8.
3. **"A few templates" is unquantified.** Feature 5 does not say how many, or
   which designs beyond Black Border.
4. **Editable theme variables undecided.** Feature 6a says "colors" without saying
   which parts of a template a user can recolor.
5. **No local-storage retention bound.** History plus a logo data URL can exceed
   the storage quota; no cap or eviction rule exists.
6. **shadcn/ui is planned but not installed**, and `coding-standards.md` currently
   records the component library as an open decision. Reconcile when feature 1 or
   2 starts.
