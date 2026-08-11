# Feature: Form and live preview

**From build-plan:** feature 2
**Status:** complete

## Goal

Wrap the certificate in the app: a form for recipient name, course, date, and
instructor, and a preview that updates as you type. This is the first feature
with a client boundary and the first time the certificate renders real input
instead of hardcoded values. It also fixes the shape of the screen that features
5, 6, and 7 all slot panels into.

## Design reference

- `blueprint/reference/app-chrome-mockup.html` - the approved layout: topbar,
  368px form panel on the left, preview stage on the right. Open it in a browser
  next to the app.
- `blueprint/reference/theme.css` - the token values, for reading only. They are
  already ported into `app/globals.css`, so build against the `--color-app-*`
  Tailwind utilities, not this file.
- `blueprint/reference/cert-example.png` - unchanged; the certificate itself is
  done and this feature must not alter it.

Both mockup files were recovered from commit `e78e333` after feature 1's
`/complete` discarded `prototypes/`. The certificate half of that mockup was
consumed; the chrome half is what this feature builds.

The mockup contains affordances this feature does **not** build: template picker,
brand settings and history rows, download buttons, and a "Long name" toggle that
was only a prototype demo device. Build the chrome around them, leaving the
layout able to hold them later.

## In scope

- The app shell: topbar, two-column layout, form panel, preview stage
- Four controlled inputs bound to `CertificateData`
- Live preview: every keystroke updates the certificate
- A minimal empty-value fallback in the preview (see Scope calls)
- Mobile: form stacks above the preview

## Out of scope

- Template picker (feature 5)
- Brand settings panel and the real instructor default (feature 6)
- History list (feature 7)
- Download PNG and PDF buttons and any export (features 3, 4)
- Persistence of any kind. **A page refresh resets the form.** That is feature 7,
  not a bug in this one
- Date picker, date formatting, Zod validation, long-name auto-fit (feature 8)

## Scope calls worth overruling if you disagree

1. **Minimal empty-value fallback is in scope, though feature 8 owns "empty
   states".** This feature is what makes empty values reachable: before it, the
   data was hardcoded. Shipping a preview that renders a blank ruled line when
   you clear a field is a defect this feature introduces, so it fixes it. Only
   the preview fallback is here; form-level hints and validation messaging stay
   in feature 8.
2. **The instructor default is a constant, not brand settings.** The build-plan
   line says "defaulting from brand settings", but brand settings is feature 6.
   Step 2 puts the default behind one named export so 6a replaces it in one
   place.

## Build loop

Build one step at a time, never the whole feature at once.

1. Plan mode lays out the step before any code.
2. The AI implements just that step.
3. It shows the diff (not full files); you read it and understand it.
4. You approve, then choose whether to commit a checkpoint or roll straight on.
   Checkpoints are optional; `/complete` makes the real feature-level commit at the end.

Never accept a step you haven't read. If a diff is too big to review, the step was too big, so split it.

## Build steps

- [x] **Step 1 - App shell.** Build the topbar and the two-column layout with
  Tailwind utilities against the `--color-app-*` tokens: topbar with wordmark,
  a 368px left panel with a "Certificate details" heading, and the preview stage
  on the right still rendering `<CertificateTemplate data={PLACEHOLDER} />`.
  Everything stays a server component. *Done when:* at desktop width the layout
  matches `app-chrome-mockup.html` side by side, the certificate renders
  unchanged from feature 1, and `npm run build` passes.

- [x] **Step 2 - Client boundary, form, and live binding.** Add
  `lib/certificate.ts` exporting `DEFAULT_CERTIFICATE`. Add
  `CertificateEditor` (`'use client'`) owning
  `useState<CertificateData>(DEFAULT_CERTIFICATE)`, rendering `CertificateForm`
  (four controlled text inputs) and `<CertificateTemplate data={data} />`.
  `app/page.tsx` stays a server component that renders the editor. *Done when:*
  typing in each of the four fields updates the matching certificate text on the
  same keystroke, with no page reload and no console errors.

- [x] **Step 3 - Empty-value fallback.** Add a pure `withFallbacks(data)` helper
  in `lib/certificate.ts` that substitutes muted placeholder text for any blank
  field, and apply it where the editor passes data to the template. *Done when:*
  clearing each field in turn shows its placeholder in the preview rather than a
  blank line or a collapsed row, and the form input itself stays empty so the
  user can type into it.

- [x] **Step 4 - Responsive layout.** Below the layout breakpoint the columns
  stack, form above preview, with the certificate still scaling correctly inside
  its narrower container. *Done when:* at 375px width the form sits above a
  full-width preview, nothing overflows horizontally, and the certificate holds
  its 1.4143 aspect.

## Files / areas

| File | Why |
| ---- | --- |
| `app/page.tsx` | server shell (Steps 1, 2) |
| `components/certificate/CertificateEditor.tsx` | client state owner (Step 2) |
| `components/certificate/CertificateForm.tsx` | the four inputs (Step 2) |
| `lib/certificate.ts` | `DEFAULT_CERTIFICATE`, `withFallbacks` (Steps 2, 3) |
| `components/certificate/CertificateTemplate.tsx` | **must not change** |

## Data / contracts

**No new contract.** Form state is exactly `CertificateData` from feature 1,
which is deliberate: feature 7 persists that same object to local storage with no
translation layer, and features 3 and 4 post it to the export routes unchanged.
Resist adding form-only fields to it.

**`CertificateTemplate` must stay renderable on the server.** It currently has no
`'use client'` directive, no hooks, and no browser APIs. Importing it into a
client component is fine and does not change that. Feature 3 renders this same
component server-side for Puppeteer, so adding a hook or a directive to it here
would break the export before that feature is even written. This is the main way
this feature could damage a later one.

**`DEFAULT_CERTIFICATE.instructorName` is the seam** feature 6a replaces with the
stored brand value. Keep it a single named export.

## Testing

**The test gate is on.** `AGENTS.md` declares `npm test` (Vitest).

**Step 3 must ship a passing test in the same diff.** `withFallbacks` is the one
piece of in-scope logic here: a pure function with real edge cases (empty string,
whitespace-only, every field blank at once, a field that is only a tab). Write
`lib/certificate.test.ts` next to it.

`lib/text.ts` already exports `isBlank`, added with the test setup, which treats
whitespace-only as unfilled. `withFallbacks` should use it rather than
re-implementing the check.

Steps 1, 2, and 4 are UI and layout, exempt from the gate; they ride on build
plus visual evidence. `npm test` must still be green before each step is approved.

Verify with:

- `npm test` and `npm run build` passing
- `npm run dev`, typing in each field and watching the preview
- clearing each field to check its fallback
- a 375px-wide viewport for Step 4
- the browser console staying clean while typing

## Notes for the AI

- **The client boundary goes on `CertificateEditor`, not the page.** `app/page.tsx`
  stays a server component. Only the editor and its children ship to the browser.
- `CertificateForm` needs no `'use client'` of its own; it is a child of a client
  component and inherits the boundary.
- **App chrome uses Tailwind utilities**, per `coding-standards.md`. The CSS
  module in the certificate is the deliberate exception, justified by its em/cqw
  print geometry. Do not add a CSS module for the form or layout.
- Inputs are controlled: `value` plus `onChange`, state lifted to the editor.
- Keep the date a plain text input. A native `<input type="date">` forces a
  format and parsing decision that belongs to feature 8.
- Do not touch `CertificateTemplate.tsx` or its module CSS. If the preview looks
  wrong, the bug is in what this feature passes it.
- No `localStorage` anywhere in this feature.
