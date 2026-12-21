# QA checklist

Run before a stage is called done. The evidence goes in the report: numbers, not adjectives.

## 1. Automated

```bash
npm run typecheck      # tsc --noEmit
npm run lint           # eslint
npx prettier --check .
npm test               # vitest, unit tests
npm run build          # vite build (must emit the service worker)
```

All four must be clean. The test count is quoted in the report, and a stage that adds behaviour
adds tests for it.

## 1b. Phone first, before anything else

Every change is opened on a phone viewport first: 360, 390 and 412 px wide at about 800 px tall, with
touch emulation on. Dialogs, sheets and the editor are each opened and used there, and the screenshot
of that pass is the one in the report. Desktop is checked afterwards and never stands in for it.

## 2. Phone layout, measured

```bash
npx vite build && node scripts/screens-mobile.mjs
```

The script opens the app at 360, 390 and 430 px and, for the editor, the More sheet, the palette,
the preview and About, asserts:

- `documentElement.scrollWidth <= clientWidth` and the same for `body` (no horizontal scroll),
- no visible element with `right > viewport` or `left < 0` (nothing outside the screen),
- no clipped text, except the three deliberate one-line ellipses (project name, sheet label, tool
  label),
- every `button`, `a[href]`, `select`, `input` and `label` at least 44×44 px.

It prints `FAIL`/`ok` per screen and writes `/tmp/mobile-report.json`. A single `FAIL` blocks the
stage.

## 3. Screenshots

- Desktop 1280 wide and phone 390 wide for every screen the stage touches, plus 360 for anything
  that changed in the phone chrome.
- Real renders of the running build, never mockups.
- Sent as separate image files, not a collage.
- A zoomed crop when the thing under review is a detail (a rim, a seam, a field).

## 4. Visual check by eye

Look at the pixels before saying a visual task is done: alignment, clipping, contrast, the band's
proportions, the rim closing on the band's width, the colour strip's selected state. If the first
check shows a problem, fix it and re-shoot.

## 5. Manual pass on a phone (when the stage touches input or install)

- Draw by dragging; erase by dragging; pinch to zoom; pan with two fingers or the pan tool.
- Undo and redo from the More sheet.
- Pick a colour from the strip, draw, and confirm the chosen colour is what lands.
- Export PNG and open it; open the project file in the same app.
- Install to the home screen, open offline, and confirm the last project is still there.

## 6. Documentation, same commit

- `docs/plan.md` status for the stage updated.
- `docs/decisions.md`: a new numbered line for any decision made, and a "supersedes D-n" line
  instead of editing an old one.
- `docs/design-system.md` if a new pattern, token or component convention appeared.
