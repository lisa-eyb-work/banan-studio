# Phase 6 — PWA, deploy, accessibility, showcase

**Effort:** 2–3 days. **Depends on:** Phases 0–5. **PRD:** §7.14, §16–17, §20, Appendix D.

## Goal

The product is live, installable, offline, accessible, fast, and looks finished to a stranger who has never heard of it.

## In scope

- Service worker: precache the full shell, `navigateFallback`, update prompt with explicit reload, no silent activation.
- Install prompt: offered once after the first export, dismissible and not repeated.
- Storage: `persist()` on first save, quota display in settings, storage-full handling.
- Settings screen: defaults, currency, data (export all / import / clear with double confirm), About (version, build hash, licences, source link).
- Accessibility pass: keyboard map complete, focus order, live-region announcements, table view for ≤ 60 × 60, text summary for any size, reduced motion, contrast audit.
- Performance pass against every number in PRD §16, with the CI bench enforced.
- Showcase content: two real demo patterns (a name piece and a geometric bracelet), landing state that is a finished pattern mid-weave, README with real screenshots, repository metadata and description.
- Final copy review in Arabic; English catalogue completed if D5 says so.

## Out of scope

Dark theme, share cards, photo import, multi-project library search (all P2).

## Tasks

- [ ] SW + manifest final; test install on Android Chrome and iOS Safari (Add to Home Screen).
- [ ] Offline test: airplane mode, full flow from open to export.
- [ ] Update flow test: deploy a changed build, confirm the prompt appears and reload applies it.
- [ ] axe on every screen; fix all serious and moderate findings.
- [ ] Keyboard-only run-through of the whole hero flow.
- [ ] Bench run on a real mid-range Android device; record numbers in this file.
- [ ] Demo patterns authored, exported to PDF to prove the pipeline.
- [ ] README screenshots (desktop + phone, separate images), repo description, licence files.

## Acceptance criteria

1. Installable on Android and iOS; opens offline with no network at all; every feature works.
2. Lighthouse: PWA installable, Performance ≥ 95 desktop / ≥ 90 mobile, Accessibility ≥ 95, Best Practices ≥ 95.
3. Every PRD §16 target met on the recorded device, with the numbers written into this file.
4. axe: zero serious, zero moderate on every screen.
5. A person who has never seen the app can produce a readable Arabic pattern and a PDF in under two minutes without instructions (tested on one person).
6. The README shows real screenshots and states what the tool does not do (no supplier catalogue, no photo import in v1).

## Tests

- E2E: offline full flow; install; update prompt; keyboard-only flow.
- A11y: axe on every screen; manual screen-reader pass on the text dialog.
- Visual: final screenshots archived in `docs/screenshots/`.

## Evidence to send

Final screenshots (desktop + phone) of the landing state, the text dialog, a finished pattern, the cost panel, the PDF, and weaving mode. Plus the Lighthouse report and the live URLs.

## Risks

- R9 (showcase feels unfinished): mitigated by real demo patterns and a landing state that is already a pattern, not an empty grid.
- iOS PWA limits: no install prompt UI (must use Share → Add to Home Screen), storage can be evicted under pressure. Documented in Settings, with export as the backup.
