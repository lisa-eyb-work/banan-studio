# Design system

Everything here is enforced by `src/app/theme/tokens.css` and the component classes in
`src/app/app.css`. A new screen that hard-codes a colour, a radius or a spacing value is a bug.

## Colour

| Token                    | Value                                | Used for                          |
| ------------------------ | ------------------------------------ | --------------------------------- |
| `--color-background`     | `#f4eee0`                            | app background (cream paper)      |
| `--color-surface`        | `#fbf7ee`                            | bars, panels, cards               |
| `--color-surface-raised` | `#ffffff`                            | inputs, raised rows               |
| `--color-ink`            | `#2e2a26`                            | body text                         |
| `--color-muted`          | `#6b6357`                            | secondary text, labels            |
| `--color-border`         | `#e3d9c6`                            | hairlines, dividers               |
| `--color-primary`        | `#1f9699`                            | anything interactive              |
| `--color-primary-strong` | `#17787b`                            | pressed, active, links            |
| `--color-primary-soft`   | `#dff0ee`                            | selected row, active tool         |
| `--color-canvas`         | `#ffffff`                            | the bead chart                    |
| `--color-canvas-grid`    | `#ece5d6`                            | chart grid                        |
| `--color-danger`         | `#a6494d`                            | errors, destructive               |
| `--color-accent-*`       | rose, orange, mint, deep red, indigo | ornament only, never for UI state |

Rules: the chart stays white so colour on it comes from the beads, not the interface. Colour never
carries meaning alone: a selected tool also changes weight and background, an error also says what
is wrong in words.

## Type

- UI font `--font-ui`: Cairo, then Noto Naskh Arabic, then system. All four bundled fonts are OFL
  and their licence files ship in `public/fonts/`.
- Sizes: `--text-base` 15px, `--text-meta` 13px, `--text-section` 18px, tool labels 11px on phones.
- Numbers are tabular (`font-variant-numeric: tabular-nums`) so columns do not jitter.

## Spacing and shape

- Spacing scale `--space-1..6` = 4, 8, 12, 16, 24, 32 px. Nothing in between.
- Radii: `--radius-sm` 8px, `--radius-md` 12px, `--radius-lg` 18px.
- Shadow: `--shadow-panel` for anything that floats; `--focus-ring` for focus, never a colour change
  alone.

## RTL and numerals

- The document is `dir="rtl"`. Layouts use logical properties (`padding-inline`, `border-block-end`,
  `inset-inline`), never left/right.
- Every number on screen goes through `<Num>` or `<NumPair>`, which set `dir="ltr"` and
  `unicode-bidi: isolate`. This is not cosmetic: Arabic-Indic digits reverse inside RTL text
  without it, and that mistake already shipped once.
- Numerals are Arabic-Indic by default and can be Western per project; the choice applies on screen
  and in every export.
- Latin fragments inside Arabic sentences (file names, hex values, codes) are wrapped the same way.

## Touch and interaction

- Minimum touch target 44×44 px. Icons get padding rather than a smaller hit area.
- Phone chrome: 56px header (project name + one primary action + «⋯»), a colour strip, a five-item
  bottom bar, all with `env(safe-area-inset-*)` respected.
- The most repeated action (choosing a colour and drawing a knot) is one tap plus a drag: the colour
  strip arms the pencil.
- Nothing important lives behind a hover. Hover is decoration.

## States

- Loading: a plain line of text, no spinner theatre.
- Empty: says what to do next in one sentence.
- Error: what happened, and what the user can do; the code is shown only when it helps support.
- Disabled: 50% opacity and `cursor: not-allowed`, with the reason in `title`.
