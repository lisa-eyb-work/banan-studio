# Banan Studio — بنان ستوديو

An Arabic-first bead pattern designer that runs entirely in your browser: type Arabic
text, get a chart you can actually weave, know what it costs, take it offline.

- **No server, no account, no network at runtime.** Patterns live in IndexedDB on your device.
- **Arabic text → pattern** with cursive shaping and a computed minimum-width guard that
  refuses widths that would make the word unreadable.
- **Your beads, your price.** Palette entries with codes and names, priced per bead or per
  pack, totalled in your own currency.
- **Files, not lock-in.** Projects export and re-open as a versioned JSON file; PNG export
  for printing and sharing.
- **Offline by construction.** Installable PWA; everything works in airplane mode.

## Status

Under active development. Phases 0–3 (foundation, editor, palette and cost, Arabic text
engine) are being built; peyote and brick geometry follow in Phase 4 with the row rules in
PRD v1.1 §13.

- `docs/PRD.en.md` / `docs/PRD.ar.md` — the specification (Arabic is the review copy)
- `docs/OPERATIONS.md` — build, deploy, release, rollback
- `docs/phases/` — one file per build phase
- `AGENTS.md` — working rules for anyone editing this repo

## Run

```bash
npm ci
npm run dev
```

Deploy: `npm run build` → GitHub Pages (`/banan-studio/`) or Cloudflare Pages (root).

## Licence

Code: MIT. Bundled fonts: SIL Open Font License 1.1 (Cairo, Amiri, Noto Naskh Arabic,
IBM Plex Sans Arabic). Demo patterns: CC BY 4.0.

Built by [EYB Tech](https://eybtech.com).
