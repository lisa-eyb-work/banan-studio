# AGENTS.md — working rules for this repository

This file is for any coding agent (or human) who touches this repo. Read it fully before the first change. It is in English on purpose; the product UI, the copy, and every message to the owner are in Arabic.

## 1. What this project is

A free, static, client-side web tool that turns Arabic text into a bead pattern. No server, no accounts, no network calls at runtime. React + TypeScript + Vite, Canvas 2D for the grid, IndexedDB for storage, PWA for offline. The full specification is `docs/PRD.en.md` (Arabic: `docs/PRD.ar.md`).

The specification is the source of truth. If code and PRD disagree, stop and raise it; do not quietly follow the code.

## 2. Non-negotiables

1. **No network at runtime.** No fetch to any origin, no CDN, no Google Fonts, no analytics. A CI check fails the build if the bundle contains an external URL.
2. **No secrets, ever.** There is nothing to configure. If a task seems to need a key, the task is wrong.
3. **No server.** If a feature needs a backend, it is out of scope; propose the client-only version.
4. **Arabic first.** UI copy is authored in Arabic in `src/lib/i18n/ar.ts`. Never ship an English placeholder into the Arabic UI. English (`en.ts`) is a second catalogue and must stay type-complete.
5. **RTL by construction.** CSS logical properties only. `left`/`right` in layout CSS is a review failure. Mirror directional icons only.
6. **Tests with every change.** New logic in `src/core/` needs unit tests in the same PR. A bug fix needs a test that fails before the fix.
7. **Do not weaken the text guard.** The minimum-width refusal in `core/text/guard.ts` is the product's promise. Changing thresholds requires a PR that shows the corpus results before and after.
8. **No new runtime dependency** without an ADR in `docs/adr/` and a measured bundle-size delta.

## 3. Commands

```bash
npm ci                 # install exactly, never npm install in CI
npm run dev            # vite dev server
npm run typecheck      # tsc --noEmit
npm run lint           # eslint + prettier check
npm run test           # vitest run
npm run test:watch
npm run bench          # performance benches used by the CI budget check
npm run e2e            # playwright
npm run build          # production build
npm run preview        # serve the built output
npm run size           # bundle budget report
```

A change is ready when `typecheck && lint && test && build && size` all pass locally.

## 4. Architecture rules

- `src/core/` is pure TypeScript: no React, no DOM (the only exception is the `OffscreenCanvas` type import in `text/raster.ts`). It must run under Node for tests.
- `src/render/` owns the canvas. React never draws; it mounts a host element and calls the renderer.
- `src/features/` is React, one folder per feature, each exposing a small public surface.
- `src/ui/` holds dumb components. No feature logic there.
- State: UI state in Zustand; the pattern document lives in `DocumentStore` and mutates **only** through commands. A renderer or a component that writes to `cells` directly is a bug.
- Every user-visible mutation is a command with `label`, `apply`, `invert`. Drags coalesce into one command on pointer-up.
- Money is integer minor units everywhere (`number` of piastres/cents). Never `parseFloat` a price into a float total.
- Cell storage is `Uint16Array` with `0xFFFF` as empty. Serialisation is RLE per row. Do not introduce a `number[][]`.

## 5. Code style

- TypeScript `strict`, no `any` (use `unknown` + narrowing), no non-null assertions without a comment.
- Named exports; one concept per file; files under ~300 lines.
- No comments that restate the code; comment the reason, the constraint, or the trap (Arabic shaping, half-bead lattice, integer money are all traps).
- No `innerHTML`, no `dangerouslySetInnerHTML`, no `eval`, no `new Function`.
- Arabic strings never inline in components; they live in the i18n catalogue with a key that names the screen.
- Logs: `console.warn`/`console.error` only, and never with user content.

## 6. Git and review

- Small commits, imperative messages (`add peyote row offsets`), one concern each.
- Work lands on `main` for this project (the owner reviews on GitHub and does not want patch files). Keep `main` green at every commit.
- Every PR/commit series states: what changed, what was tested, what the screenshots show, and which PRD section it implements.
- Do not commit build output, `node_modules`, or `.env` files. Do not commit fonts without their `OFL.txt`.

## 7. Definition of done

A feature is done when all of these are true:

1. It matches its PRD requirement ID (e.g. `R-TXT-5`) and the requirement is linked in the commit.
2. Unit tests cover the logic; the E2E path covers the user flow.
3. It works at 360 × 640, 390 × 844, 768 × 1024, 1440 × 900.
4. It works with the network disabled.
5. It is keyboard reachable and announced correctly (axe serious = 0).
6. Copy is Arabic and reviewed; no English leaking into the UI.
7. Screenshots captured: desktop and phone, light theme, real data (not lorem).
8. The phase file's checklist is updated.

## 8. Reporting to the owner

- Progress reports are short: what is done, what is in progress, what is not started.
- Decisions go in one numbered list with a recommendation per item, not as open questions scattered in prose.
- Every phase ends with real screenshots of the running app, desktop and mobile, sent as separate images (never a single combined sheet).
- If something cannot be verified (a device not available, a browser not tested), say so plainly instead of claiming it works.

## 8b. Mobile first, every time (Ahmed, 2026-12-21)

- Every feature and every fix is tested on a phone **first**: 360-412 px wide, real touch or touch
  emulation, a realistic viewport height (about 800 px). Desktop comes after, never before.
- A report that says "it works" carries a phone screenshot. A desktop-only screenshot does not
  answer the question.
- Any number in that screenshot has its label next to it, in Arabic-Indic digits (D-30).

## 9. Security checklist before each release

- `npm audit --omit=dev --audit-level=moderate` clean.
- Lockfile unchanged except for intended updates; no new dependency without ADR.
- Bundle grep: no `http://` or `https://` literals outside comments, no `eval`.
- CSP meta present in `index.html`; Cloudflare `_headers` matches it.
- Import path fuzz-tested with the invalid fixtures in `tests/fixtures/patterns/invalid/`.
- No user text reaches the DOM as markup.
