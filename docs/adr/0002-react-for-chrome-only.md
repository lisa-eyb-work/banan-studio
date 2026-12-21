# 0002 — React for the interface chrome only

**Status:** accepted. **Date:** 2026-12-21.

## Context

The app is one screen with panels, dialogs, sheets and lists, plus a canvas that must not re-render on every pointer move.

## Decision

React 19 renders the chrome. The pattern document lives outside React, in a store mutated only through commands; the canvas is mounted once by a host component and updated imperatively by the renderer.

## Consequences

- Re-render storms over typed arrays are avoided; React never sees `cells`.
- Components subscribe to narrow slices (active colour, tool, selection summary), so a stroke repaints the canvas without re-rendering the toolbar.
- Cost: two state models to keep in sync (UI state and document state) and a discipline that must be enforced in review. Accepted.
