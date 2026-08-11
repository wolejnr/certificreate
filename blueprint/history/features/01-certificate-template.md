# Feature: Certificate template (Black Border)

**From build-plan:** feature 1
**Status:** complete

## Goal

Recreate the existing "Black Border" certificate as a self-contained, themeable
HTML/CSS component that renders at placeholder values. This is the artifact the
whole product exists to produce: every later feature either feeds it data
(2, 5, 6, 7) or photographs it (3, 4). Getting the geometry and the theming
contract right now is what stops the preview and the export from drifting apart
later.

## Design reference

- `blueprint/reference/cert-example.png` - the real exported certificate. This is
  the fidelity target; build against it, not the prose.
- `prototypes/index.html` - the approved mockup, including the frame geometry
  (sharp outer rectangle, rounded inner frame, four carved corner wedges) and the
  cqw + em scaling approach.
- `prototypes/theme.css` - **the source of truth for color, type, and spacing.**
  Porting these tokens is Step 1. Do not invent new values.

The mockups are throwaway. They get deleted at this feature's `/complete`, once
the look lives in the app.

## In scope

- Porting `prototypes/theme.css` into `app/globals.css`
- The self-hosted display serif
- A `CertificateTemplate` component rendering the full Black Border design:
  double frame with corner flourishes, headline, certify line, recipient name
  with ruled underline, course line, instructor and date signature blocks, and
  the centered logo mark
- The `CertificateData` type that every later feature passes in
- Rendering it at hardcoded placeholder values on `/`, replacing the
  create-next-app starter page
- Fixed A4 landscape aspect and resolution-independent scaling

## Out of scope

- Form inputs and live binding (feature 2)
- PNG and PDF export routes, Puppeteer (features 3, 4)
- A template registry, `templateId`, or a picker (feature 5)
- Brand settings, editable colors, logo upload (feature 6)
- History and last-used values (feature 7)
- Zod validation, date picker, date formatting, long-name auto-fit (feature 8)

Long recipient names **will** overflow or wrap badly at the end of this feature.
That is feature 8's job. Step 5 only requires that the failure is observed and
does not break the frame.

## Build loop

Build one step at a time, never the whole feature at once.

1. Plan mode lays out the step before any code.
2. The AI implements just that step.
3. It shows the diff (not full files); you read it and understand it.
4. You approve, then choose whether to commit a checkpoint or roll straight on.
   Checkpoints are optional; `/complete` makes the real feature-level commit at the end.

Never accept a step you haven't read. If a diff is too big to review, the step was too big, so split it.

## Build steps

- [x] **Step 1 - Port the theme tokens.** Move every token from
  `prototypes/theme.css` into `app/globals.css`. App chrome tokens go into the
  Tailwind v4 `@theme` block as `--color-app-*` so they generate utilities;
  certificate tokens stay plain `:root` custom properties, consumed directly by
  the template. Remove the starter `--background` / `--foreground` pair and its
  `prefers-color-scheme` block. *Done when:* `npm run build` passes, and the
  certificate tokens resolve to the same values in both light and dark OS
  settings.

- [x] **Step 2 - Serif font and boilerplate cleanup.** Add the display serif via
  `next/font/google` (Lora as the working assumption, see Open questions) bound to
  `--cert-font-display`, alongside the existing Geist setup. Strip the
  create-next-app content from `app/page.tsx` and fix the `Create Next App`
  title/description in `app/layout.tsx`. *Done when:* `/` renders an empty dark
  page with the correct tab title, the serif loads with no network request to
  fonts.googleapis.com, and the build passes.

- [x] **Step 3 - Contract and frame.** Define `CertificateData` in
  `types/certificate.ts`. Build `CertificateTemplate` rendering only the frame:
  outer sharp border, inner rounded border, four corner wedges, A4 landscape
  aspect, sized in `cqw` + `em` so it scales from one set of rules. Render it on
  `/` inside a container. *Done when:* an empty framed certificate renders on `/`
  at 1.4143 aspect, the corners match `cert-example.png` side by side, and
  resizing the browser scales the frame proportionally with no reflow.

- [x] **Step 4 - Headline and body.** Add the type block: "Certificate", "of
  Completion", the letter-spaced certify line, recipient name over its ruled
  underline with end ticks, the "Has completed the following..." line, and the
  course title. All from `CertificateData` props at placeholder values. *Done
  when:* the top two-thirds matches the reference in wording, weight, letter
  spacing, and vertical rhythm at a side-by-side comparison.

- [x] **Step 5 - Footer and logo mark.** Add the three-column footer: instructor
  block and date block, each a value over a ruled line with its caption, and the
  centered ring-and-dots mark as its own component so feature 6b can swap it for
  an uploaded logo. *Done when:* the full certificate matches
  `cert-example.png` side by side; it still renders correctly in dark OS mode; and
  a deliberately long recipient name degrades without breaking the frame.

## Files / areas

| File | Why |
|------|-----|
| `app/globals.css` | theme tokens (Step 1) |
| `app/layout.tsx` | serif font, metadata (Step 2) |
| `app/page.tsx` | renders the template at placeholder values (Steps 2, 3) |
| `types/certificate.ts` | `CertificateData` (Step 3) |
| `components/certificate/CertificateTemplate.tsx` | the template (Steps 3, 4, 5) |
| `components/certificate/CertificateMark.tsx` | the logo mark (Step 5) |

## Data / contracts

**`CertificateData` is load-bearing.** Features 2, 3, 4, 6, and 7 all pass or
persist this shape, and feature 7 stores it in local storage, so a later rename
silently orphans saved history. Lock it here:

```ts
interface CertificateData {
  recipientName: string;
  courseTitle: string;
  dateAwarded: string;    // display string for now; formatting is feature 8
  instructorName: string;
}
```

`dateAwarded` stays a plain display string deliberately. Feature 8 owns parsing
and formatting; introducing a `Date` here would force that decision early.

**The scaling contract is also load-bearing.** The template sizes itself from a
single `font-size` in `cqw` on a container-query parent, with every internal value
in `em`. Feature 3 depends on this: Puppeteer renders the same component at a
fixed pixel width with a device scale factor, and it must produce exactly what the
scaled-down preview shows. Any absolute `px` inside the template breaks that
guarantee.

No stored data, no API routes, no database in this feature.

## Testing

**The test gate is off.** `AGENTS.md` declares no `test` command, so this feature
rides on build plus visual evidence, which is correct here: this is a pure
rendering feature with no parsers, validators, or actions to unit test.

Verify each step with:

- `npm run build` passing
- `npm run dev`, then compare `/` against `blueprint/reference/cert-example.png`
  side by side at the same width
- Toggling the OS between light and dark, confirming the certificate itself does
  not change (Steps 1, 5)
- Resizing the window to confirm proportional scaling with no reflow (Step 3)

## Notes for the AI

- **Server component.** No `'use client'` anywhere in this feature; there is no
  interactivity yet. Feature 2 introduces the client boundary.
- **The certificate must never respond to dark mode.** It is paper. It renders
  white with dark ink in every OS setting, or the PNG and PDF come out wrong.
  Keep `--cert-*` tokens outside any `prefers-color-scheme` block.
- **No absolute `px` inside the template.** See the scaling contract above. The
  only exception is hairline rules, and prefer a small `em` value even there.
- Add `print-color-adjust: exact` to the certificate root so the frame and any
  fills survive the PDF path in feature 4.
- Tailwind v4 is CSS-first: tokens live in `@theme` in `globals.css`. There is no
  `tailwind.config.js` and none should be created.
- Follow `blueprint/context/coding-standards.md` for file placement. There is no
  `src/`; the `@/*` alias maps to the repo root.
- Keep the mark a separate component from the template so feature 6b can replace
  it without touching the template's layout.

## Open questions

1. **The display serif is unconfirmed.** The reference headline is a moderate
   contrast old-style serif; Lora is the closest common web font, but it is a
   working assumption, not a match read off the file. If you know the Canva font
   name, say so before Step 2 and it changes one line. Otherwise Step 4's
   side-by-side comparison is where a wrong guess gets caught.
2. **`coding-standards.md` still carries onboarding TODOs** the project plan has
   since answered (shadcn/ui, Zod, no database). Not blocking for this feature,
   which touches none of them, but worth a pass before feature 2.
