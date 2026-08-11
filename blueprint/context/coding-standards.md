# Coding Standards

> Your conventions, tuned by `/onboard` to the stack that actually exists here:
> Next.js 16 (App Router) + React 19 + TypeScript (strict) + Tailwind CSS v4,
> installed with npm. Sections marked `> TODO` are decisions the project has not
> made yet; fill them in when the choice is real rather than guessing early.

## TypeScript

- Strict mode enabled
- No `any` types - use proper typing or `unknown`
- Define interfaces for all props, API responses, and data models
- Use type inference where obvious, explicit types where helpful

## React

- Functional components only (no class components)
- Use hooks for state and side effects
- Keep components focused - one job per component
- Extract reusable logic into custom hooks

## Next.js

- Server components by default
- Only use `'use client'` when needed (interactivity, hooks, browser APIs)
- Use Server Actions for form submissions and simple mutations
- Use API routes (`app/api/[route]/route.ts`) when you need:
  - Webhooks
  - File uploads with progress tracking
  - Long-running operations
  - Specific HTTP status codes or headers
  - Endpoints for future mobile/CLI clients
  - Third-party integrations
- Otherwise, fetch data directly in server components
- Dynamic routes for item/collection pages

## File Organization

This project has **no `src/` directory**. The App Router lives at the repo root
and the `@/*` path alias maps to `./`, so import as `@/components/...`.

- Pages: `app/[route]/page.tsx`
- Route handlers: `app/api/[route]/route.ts`
- Components: `components/[feature]/ComponentName.tsx`
- Server Actions: `actions/[feature].ts`
- Types: `types/[feature].ts`
- Lib/Utils: `lib/[utility].ts`

Only `app/` and `public/` exist so far; create the others as the first feature
needs them rather than up front.

## Naming

- Components: PascalCase (`ItemCard.tsx`)
- Files: Match component name or kebab-case
- Functions: camelCase
- Constants: SCREAMING_SNAKE_CASE
- Types/Interfaces: PascalCase (no prefix)

## Styling

- Tailwind CSS v4 for all styling, via the `@tailwindcss/postcss` plugin
- CSS-first config: theme tokens go in the `@theme inline` block in
  `app/globals.css`. There is no `tailwind.config.js` and none should be added
- Add new colors and fonts as CSS variables on `:root` and expose them through
  `@theme inline`, following the existing `--background` / `--foreground` pattern
- No inline styles
- Theming today is `prefers-color-scheme` in `globals.css` (light default, dark
  override). > TODO: decide whether to keep OS-driven theming or add an explicit
  user toggle before building themed UI
- No component library installed. > TODO: decide on shadcn/ui vs hand-rolled
  components before the first substantial UI feature

## Database

No database, ORM, or migration tool is installed.

> TODO: record the database and ORM choice here once `project-plan.md` names one,
> including the migration command and how production applies migrations. Do not
> add a data layer as a side effect of an unrelated feature.

## Auth

No auth provider is installed.

> TODO: record the provider and session model here when chosen. Whatever it is,
> the rule below still holds: scope every user-owned query by the authenticated
> user id from the server-side session, never a client-supplied id.

## Data Fetching

- Server components fetch data directly; client components call Server Actions
- Never trust a client-supplied user or tenant id for authorization
- Validate all external input (form data, request bodies, search params) at the
  boundary. > TODO: Zod is the intended validator but is not installed yet; add
  it in the step that first needs it

## Error Handling

- Use try/catch in Server Actions
- Return `{ success, data, error }` pattern from actions
- Show user-friendly messages in the UI; never surface raw exceptions or stack
  traces. > TODO: no toast library is installed; pick one (or use inline error
  state) at the first feature that needs it
- Use `error.tsx` and `not-found.tsx` route boundaries for page-level failures

## Testing

The blueprint installs no test runner; testing is opt-in at the project level,
because the overlay can't know your stack. Adding unit testing is an explicit
setup task the AI can do through the normal workflow, either as a build-plan item
or with `/tests`. The setup should choose the stack-native runner, wire the
scripts or commands, add a small example test, and update the Commands section
of `AGENTS.md`.

When `AGENTS.md` declares a `Verify` command, treat it as the umbrella automated
gate. It combines only the checks this project actually has, in this order when
available: typecheck, tests, then build. The command does not enable an absent
test runner or replace focused evidence. It gives local work and optional CI one
exact command to run. `/ci` owns Verify and CI setup. `/tests` adds the real test
command to Verify when it already exists, but never creates CI only because
testing was configured.

**The opt-in switch is one signal: a `test` command in the Commands section of
`AGENTS.md`.** Declare one and **tests become a gate for logic-bearing steps**,
not an optional extra; leave it out and the loop verifies logic with the evidence
it already uses (run it, a screenshot, the build). Adding the runner is itself a
deliberate step, never a silent mid-step install. This is the single definition
of the switch; the skills and `ai-interaction.md` only point back here.

- **What to test (the scope rule):** pure logic where a wrong answer is possible -
  parsers, formatters, validators, id/slug builders, server actions. These have
  assertable inputs and outputs and real edge cases (empty, missing, malformed).
- **What not to test:** UI components and integration-level surfaces (render or
  export routes, anything driving a real browser or external service). Verify those
  with a screenshot and the build, not brittle unit tests.
- **The gate (when a runner is configured):** a build step that adds in-scope logic
  must ship a passing test in the same reviewable diff. The project's test command
  must be green before the step is approved, before any checkpoint commit, and
  before `/complete` merges. UI and integration-only steps are exempt and ride on
  screenshot plus build evidence.
- **When it's named:** the `/feature` spec's Testing section predicts the coverage,
  `/implement` writes the test with the step, and if a step surfaces logic the spec
  didn't foresee, add a focused test then.
- An empty suite should fail, not pass, so "no tests ran" never looks like "passed".
- Test files live next to source files (for example `feature.test.ts`).
- Run them via the project's test command (see Commands in `AGENTS.md`), not a
  hardcoded tool name.

**Current status: the gate is on.** `AGENTS.md` declares `npm test`, so a step
that adds in-scope logic ships a passing test in the same reviewable diff. UI and
integration steps stay exempt and ride on screenshot plus build evidence.

Stack binding for this project: Vitest, `vi.mock()` for external dependencies,
and `vi.useFakeTimers()` for time-dependent logic. Test files sit next to the
source file they cover (`lib/text.ts` -> `lib/text.test.ts`). Import `describe`,
`it`, and `expect` from `vitest` explicitly; globals are not enabled, which is
why the project needs no `vitest.config.ts`.

An empty suite fails rather than passes: `vitest run` exits 1 with "No test files
found", so "no tests ran" can never be mistaken for green.

## Browser Verification

For UI and integration behavior, prefer real browser evidence over reading the
code and assuming it works.

- Playwright is **not** installed here. Verify UI with `npm run dev`, browser
  screenshots, and `npm run build` output.
- If Playwright is added later, or the Commands section of `AGENTS.md` declares a
  Playwright script, use it for browser checks, screenshots, console-error
  checks, and user-flow verification.
- While Playwright is not installed, do not add it silently in the middle of an
  unrelated feature. Use the available dev server, browser screenshots, build
  output, API output, or manual verification evidence instead.
- Add Playwright only when the user asks for it, or when the current spec is
  explicitly about setting up browser automation.
- Browser evidence is especially important for flows that click, type, submit,
  navigate, download files, render complex layouts, or depend on client-side
  state.

## Code Quality

- No commented-out code unless specified
- No unused imports or variables
- Keep functions under 50 lines when possible

## Comments

Write code that explains itself; comment only what the code cannot say.
Over-commenting is a common AI tell, so resist it.

- Comment the **why**, not the **what**. Delete any comment that restates the code.
- No banner/header blocks, section dividers, or step-by-step narration of obvious
  code. A file does not need a comment announcing each region.
- A comment earns its place only when it captures something the code can't: a
  non-obvious decision, a gotcha or workaround, why a value is what it is, or a
  link to a spec or issue.
- Prefer self-documenting names and small functions over explanatory comments.
- Keep doc comments minimal: a one-line purpose on an exported type or function is
  plenty; don't write JSDoc that just repeats the signature.
- When in doubt, leave the comment out.

## Writing

- No em dashes (U+2014) in generated content: docs, comments, commit messages,
  READMEs, specs. They read as AI-generated.
- Use a hyphen for `term - description` separators; rephrase prose with commas,
  parentheses, or a colon. Avoid en dashes and the ellipsis character too.
