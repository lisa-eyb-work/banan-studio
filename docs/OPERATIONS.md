# Operations plan — نول / bead-studio

How the project is built, tested, shipped, and recovered. Static site: there is no server to operate, so "operations" is build, deploy, cache, rollback, and the user's data.

## 1. Environments

| Environment     | URL                                                      | Built from   | Purpose                             |
| --------------- | -------------------------------------------------------- | ------------ | ----------------------------------- |
| Local           | `http://localhost:5173`                                  | working tree | Development                         |
| Preview         | Cloudflare Pages preview URL per branch                  | every branch | Review on a real phone before merge |
| Production (GH) | `https://<owner>.github.io/bead-studio/`                 | `main`       | Primary public URL                  |
| Production (CF) | `https://bead-studio.pages.dev/` (and any custom domain) | `main`       | Primary public URL, better headers  |

Both production targets build from the same commit with the same code; only the base path and the header file differ.

## 2. Build

- Node 22 LTS (`.nvmrc`), npm with a committed lockfile, `npm ci` only.
- `.npmrc` sets `ignore-scripts=true` (no dependency postinstall runs).
- `vite build` outputs `dist/` with content-hashed assets.
- Base path: `VITE_BASE=/bead-studio/` for GitHub Pages, `/` for Cloudflare. Read once in `vite.config.ts`; nothing else in the code knows the base.
- Fonts are copied from `public/fonts/` and preloaded (`<link rel="preload" as="font" crossorigin>`), subset to Arabic + Latin + digits + punctuation.
- No source maps in production (they would publish the source twice); the repo is already public.

## 3. CI (GitHub Actions)

One workflow, `ci.yml`, on every push and PR:

1. `npm ci`
2. `npm run typecheck`
3. `npm run lint`
4. `npm run test -- --coverage` — fails under the coverage gates (90% core, 70% overall)
5. `npm run bench` — fails on a regression beyond 10% of the PRD targets
6. `npm run build`
7. `npm run size` — fails if initial JS > 180 KB gzip or precache > 2.5 MB
8. `npm run e2e` (Chromium + WebKit) and `axe` — fails on serious violations
9. Security: `npm audit --omit=dev --audit-level=moderate`, `gitleaks`, and a bundle grep for external URLs / `eval`
10. Deploy (only on `main`): `deploy-pages.yml` publishes `dist/` to GitHub Pages; Cloudflare Pages builds the same commit through its own Git integration.

A red gate blocks the deploy. There is no "deploy anyway" path.

## 4. Release

- App version in `package.json` (semver). During the build phase: `0.x.y`. First public release: `1.0.0`.
- Pattern schema version is independent (`schemaVersion: 1`) and changes only with a migration and a fixture per version.
- `CHANGELOG.md` (Keep a Changelog format), one entry per release, Arabic summary line plus English detail.
- Tag `vX.Y.Z`; the About screen shows version + build hash (short SHA) so a user report can be tied to a build.
- Release checklist: gates green → tag → deploy → verify the live URL on a phone (offline too) → post the URL.

## 5. Caching and updates

- `assets/*` hashed: `Cache-Control: public, max-age=31536000, immutable`.
- `index.html`, `manifest.webmanifest`, `sw.js`: `Cache-Control: no-cache`.
- Service worker: Workbox precache with revision hashes; `registerType: 'prompt'`.
- Update flow: new SW installs in the background → in-app notice «نسخة جديدة متاحة» → user taps reload → new version activates. Never activate mid-edit; never reload the page under the user.
- A user who never reloads stays on a working cached version. That is acceptable: there is no server to be incompatible with.

## 6. Headers

Cloudflare Pages `public/_headers`:

```
/*
  Content-Security-Policy: default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self'; worker-src 'self' blob:; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'
  X-Content-Type-Options: nosniff
  Referrer-Policy: no-referrer
  Permissions-Policy: geolocation=(), camera=(), microphone=()
  Cross-Origin-Opener-Policy: same-origin
/assets/*
  Cache-Control: public, max-age=31536000, immutable
/index.html
  Cache-Control: no-cache
```

GitHub Pages cannot set headers. The CSP is duplicated as a `<meta http-equiv>` tag so the same policy applies there; `frame-ancestors` and `X-Content-Type-Options` are not expressible in a meta tag and are therefore absent on GH Pages. This is a documented, accepted limitation, not an oversight.

## 7. Rollback

1. Revert the offending commit on `main` (`git revert`), push. CI redeploys the previous state.
2. Cloudflare Pages: "Rollback to this deployment" in the dashboard, instant.
3. GitHub Pages: the revert commit redeploys; allow 1–2 minutes.
4. Users on a cached service worker receive the reverted build on their next update prompt. If the defect is severe enough to need an immediate kill, bump the SW revision and ship a fix forward rather than trying to reach into installed clients.

Target: from decision to reverted deploy in under 10 minutes.

## 8. User data operations

- Data lives only in the user's browser (IndexedDB). We cannot back it up, recover it, or read it.
- The app's own controls: export project, export all, import, clear storage (double confirm), quota display.
- Support statement on the About screen: clearing browser data deletes projects; export is the backup; the JSON file is readable and re-openable forever (schema migrations are permanent).
- No account deletion flow is needed because no account exists.

## 9. Dependency and security cadence

- Dependabot: weekly for npm, grouped; security updates merged within 7 days, sooner if exploitable.
- Monthly: `npm audit`, review of the six runtime dependencies, bundle-size report.
- Quarterly: re-read the PRD's security section against the code; run the import fuzz corpus; check browser support matrix.
- Any new runtime dependency: ADR + measured size delta + a written reason it cannot be 60 lines of local code.

## 10. Browser and device support

| Browser            | Minimum | Notes                                                 |
| ------------------ | ------- | ----------------------------------------------------- |
| Chrome / Edge      | 111+    | Primary target                                        |
| Safari (iOS/macOS) | 16.4+   | Canvas, IndexedDB, PWA install, Wake Lock (iOS 16.4+) |
| Firefox            | 115+    | PWA install not supported; app still works in a tab   |
| Samsung Internet   | 21+     | Tested on one device per release                      |

Graceful degradation: no Wake Lock → weaving mode works, screen may sleep. No `OffscreenCanvas` in a worker → text conversion falls back to the main thread with a progress indicator. No `navigator.storage.persist` → warning only.

## 11. Monitoring

- No analytics, no error reporting, no third-party scripts (privacy, and it is the product's claim).
- Optional external uptime check on the production URL (a plain HTTP GET once an hour), outside the app.
- Bug reports come from the owner or from GitHub Issues; each gets a reproduction, a failing test, and a fix.

## 12. Cost

Hosting is free on both platforms for this size. There is no database, no functions, no storage cost. The only recurring cost is the domain, if one is bought.

## 13. Incident playbook

| Symptom                       | First check                                            | Action                                                                           |
| ----------------------------- | ------------------------------------------------------ | -------------------------------------------------------------------------------- |
| Blank page after deploy       | Console error, `index.html` fetched, base path         | Revert the commit; redeploy                                                      |
| "Old version" reports         | SW revision, `index.html` cache headers                | Bump SW, verify update prompt appears                                            |
| Import fails for a valid file | Schema mismatch, migration order                       | Fix validation, add the file to fixtures                                         |
| Data loss report              | Whether storage was cleared by the browser or the user | Cannot recover; explain, and check quota handling is working                     |
| Arabic text renders broken    | Font load failure, `ctx.direction`, browser version    | Check font preload and `document.fonts.ready`; reproduce on the reported browser |
