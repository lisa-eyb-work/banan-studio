# Deploy

Two targets. Cloudflare Pages is primary; GitHub Pages is the fallback that already works.

## Build

```bash
npm ci
npm run build          # vite build + PWA service worker
```

`base` comes from `VITE_BASE` (default `/`). Cloudflare serves from the root, GitHub Pages serves
from `/banan-studio/`, so the GitHub build sets `VITE_BASE=/banan-studio/`. Nothing in the app knows
about the base: asset URLs come from `import.meta.env.BASE_URL`.

The CSP is injected as a meta tag at build time only, because GitHub Pages cannot set headers; the
dev server needs inline scripts for HMR and a CSP that blocks the app's own tooling teaches
everyone to ignore CSP errors.

## Cloudflare Pages (primary) — live

**Live: https://banan-studio.pages.dev** (project `banan-studio`, deployed 21 Dec 2026 by direct
upload of the built `dist`, `VITE_BASE=/`).

The project was created with a direct upload, not a Git connection, so a deploy is a build plus an
upload, not a push:

```bash
VITE_BASE=/ npm run build
cd dist && zip -qr /tmp/banan-studio-dist.zip .
```

Then Workers & Pages → `banan-studio` → Create deployment → upload that zip. The API token lives in
the vault; it is never in the repo.

Checked on the live URL: the app loads with the demo project, the chart draws, the palette shows the
same counts as the editor (٤٧٤ / ٦٦٩ / ٣٣٦), and the footer reads «من تطوير EYB Tech». Still to check
on a real device: the service worker on reload with the network off, and the PNG/PDF downloads.

Next: add the custom domain (see below) once Ahmed picks one.

## GitHub Pages (fallback)

- `main` builds with `VITE_BASE=/banan-studio/` and publishes `dist` to `gh-pages`.
- Live URL: `https://lisa-eyb-work.github.io/banan-studio/`.
- The Pages build is the fallback for the demo link in the README; it must stay green.

## Domain

- Product page: the Banan page under `https://eybtech.com` (link lives in `src/lib/brand.ts` only).
- When the app gets its own subdomain, add it in Cloudflare, point the CNAME at the Pages project,
  and update `BRAND.productPageUrl` and the README in the same commit.

## PWA

- `vite-plugin-pwa` generates the manifest and the service worker at build time.
- Icons: `public/favicon.png`, the 192/512 maskable set, and the theme colour from the tokens.
- The precache covers the app shell. The 3D chunk (when it exists) is runtime-cached on first use so
  install size stays small.
- Update path: a new deploy must not serve a stale chart. After a version bump, verify the app
  reloads into the new build and the last project is still restored from IndexedDB.

## Release check

1. `npm run build` clean, tests green, `scripts/screens-mobile.mjs` with zero failures.
2. Open the live URL on a phone, install it, draw, export, reload offline.
3. Arabic README screenshots match the live build (re-shoot if the UI changed).
4. Commit hash of the release recorded in the report.
