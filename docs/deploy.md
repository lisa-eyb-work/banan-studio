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

## Cloudflare Pages (primary)

1. Create the project `banan-studio` in the EYB Tech Cloudflare account (API token is stored in the
   vault; never in the repo).
2. Build command `npm run build`, output directory `dist`, Node 22.
3. Environment: `VITE_BASE=/`, `VITE_ENABLE_BEADS=false`, `VITE_ENABLE_3D=false` until the 3D gate
   passes.
4. Deploy, then open the `*.pages.dev` URL and check: app loads, chart draws, PNG export works, the
   service worker registers (`Application → Service Workers`), and a reload with the network off
   still serves the app.
5. Add the custom domain (see below) once the pages.dev URL is verified.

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
