# 3D preview plan (phase 3D)

Status: plan only. No 3D code until the row-by-row guide, the verified DMC palette and PDF export
ship. The 2D preview stays as the fallback and is never removed.

## 1. Library

- `three` (WebGL2) + `@react-three/fiber` + `@react-three/drei` (only `OrbitControls`,
  `Instances`, `useGLTF`). Pinned exact versions, like every other dependency.
- No physics engine, no glTF exporter in the client, no WebGPU path in v1 of this phase.
- Measured sizes, checked 2026-12-21:
  - `three@0.180` `three.module.min.js` = 331 KB minified (cdn.jsdelivr.net/npm/three@0.180.0/build/).
  - Bundlephobia for `three` = 181 KB min+gzip; a tree-shaken minimal scene reports ~118-125 KB
    gzip in the three.js forum thread on r181 growth.
  - So budget: 3D chunk ≈ 180-220 KB gzip including R3F, before any model.
- The 3D code is a **lazy chunk**: `import('./three/Preview3D')` only when the user opens the 3D
  preview. The main bundle does not grow. The PWA precaches the app shell only; the 3D chunk is
  runtime-cached the first time it is used, so install size stays what it is today and offline 3D
  works after the first open.

## 2. Models: licence first

Nothing ships without a recorded licence and a source URL.

- **Mannequin body: procedural, built in code.** Capsule torso, cylinder neck, no face, no ears,
  no textures. Cost ~0 KB, licence irrelevant because we author it. It also guarantees the "no
  features" look Ahmed asked for instead of a stylised face we would have to fight.
- **Ear close-up (earring view):** if a sculpted head is wanted, use a CC0 1.0 model and record it.
  Candidate: mint.gg "Headless Display Mannequin", 18,980 triangles, 1.3 MB GLB, static, no rig,
  CC0 1.0, commercial use, no attribution (mint.gg/free-3d-models/collection/mannequins, checked
  2026-12-21). A static mesh is enough: the mannequin turns, it is not skinned.
- Rules: `public/models/LICENSE.txt` lists every file, its source URL and its licence; a model
  without an entry does not get imported. Nothing from an unknown origin, ever.

## 3. Instancing

- One `InstancedMesh` per bead material (i.e. per palette colour), not one mesh per bead. A 17 × 87
  bracelet is 1,479 knots in 3 draw calls plus the thread.
- Bead geometry: one low-poly torus/sphere (≈200 triangles) shared by every instance. Per-instance
  colour via `instanceColor` for the palette, so adding a colour does not add a draw call.
- Knot geometry: a flattened torus (donut) tilted to the row direction, which is what a knot
  actually looks like; the thread is a single `TubeGeometry` along the row path, not a mesh per
  segment.
- Per-instance matrix is computed once per pattern change (pure function, unit-tested), never per
  frame. Animation moves the camera and the whole group, so the instance buffer is static during
  playback.
- Budget: ≤ 6 draw calls, ≤ 40k triangles for the bracelet scene.

## 4. Performance gate (measured, not assumed)

- Test on a mid-range phone profile in the browser, not on desktop: 4× CPU throttle + a 390 px
  viewport, sampling `requestAnimationFrame` deltas for 5 s.
- Ship gate: median ≥ 45 fps and ≤ 120 MB JS heap on the pattern we ship as demo. Below 30 fps the
  app falls back to 2D automatically and says so once, in one line.
- `renderer.setPixelRatio(Math.min(2, devicePixelRatio))`, no shadows in v1 of this phase (one baked
  contact shadow texture instead), and `frameloop` stops when the preview is closed or the tab is
  hidden.

## 5. Fallback and rollback

- 2D canvas preview (today's cylinder + flat strip) stays the default until the 3D gate passes.
- `FLAGS.preview3d` (env `VITE_ENABLE_3D`) turns the 3D entry point on. Off = the button does not
  exist.
- Automatic fallback: no WebGL2, context lost, or the fps gate failing twice in a row → 2D, with a
  single quiet line, no dialog.
- Rollback is deleting the lazy chunk and the flag: the 2D path has no dependency on 3D code.

## 6. Shapes: a system, not a list

`shape` = a 3D model + a rule that maps the pattern onto it. Adding a shape = one file, no engine
change.

```ts
interface Shape {
  id: string;
  /** Where beads sit on the surface: a closed path of slots, in order. */
  slots: Slot[]; // { position: Vec3, normal: Vec3, tangent: Vec3 }
  /** Slots around the loop; the pattern's rows wrap onto these. */
  slotCount: number;
  /** How many rows fit across the shape's width at the widest point. */
  maxRowsAcross: number;
  seam: { slotIndex: number; label: string };
}
mapPattern(shape, pattern) => { beads: Placement[]; overflow: number; empty: number };
```

Shapes for v1 of this phase:

| Shape               | Model                                | Pattern wraps                                        | Seam                           |
| ------------------- | ------------------------------------ | ---------------------------------------------------- | ------------------------------ |
| Bracelet (band)     | open cylinder, radius from knot size | rows around the circumference, knots across the band | under the wrist                |
| Full hoop earring   | torus                                | rows around the tube                                 | at the top, hidden by the hook |
| Half hoop           | half torus + two end caps            | rows along the arc, both directions from the centre  | both ends, capped              |
| Drop earring        | teardrop / triangle / square plate   | rows fill the plate face, outside-in                 | bottom tip                     |
| Stud earring        | disc                                 | rows spiral from the centre out                      | centre back                    |
| Ring                | short cylinder                       | rows around, knots across                            | palm side                      |
| Pendant / medallion | disc with a bail                     | rows fill the face                                   | top, under the bail            |

### Earrings are a path, not a surface (D-15)

Banan's earrings are hollow brick-stitch shapes: a closed path about three beads wide that runs
around and comes back on itself, with a small two-row cluster at the top and a gold hook. So an
earring shape is **`{ path: Point[], beadWidth: 1|2|3, cluster: Pattern, hanger: Point }`**, and
`mapOntoPath(path, width, pattern)` places beads in brick order along it (alternating rows offset by
half a bead) and **refuses a path whose width is inconsistent** rather than smoothing it. In 2D the
path is drawn as a bead line with stitch-direction marks, so the maker knows which way to work.
v1 shapes: chevron/triangle, diamond, square, circle, heart, drop, half arc.

### When the pattern does not divide the shape

This is the case that must never be silent:

- `slotCount` is fixed by the shape's geometry. If `pattern.height` does not divide it, the last
  slot is left as an **empty slot**, drawn as a visible gap with the thread showing, and the
  preview says "صف ناقص: ٧ خانات" in the facts row.
- If the pattern is longer than the shape holds, the extra rows are **overflow**: not wrapped,
  not scaled, not hidden. The preview draws them stacked at the seam with a warning colour and the
  facts row says "زيادة: ١٢ عقدة".
- Nothing is rescaled to fit. A bracelet that is 3 mm too long is a fact the maker needs, not a
  rounding error to hide.
- `mapPattern` is a pure function with unit tests: exact fit, short by one, long by one, and a
  shape whose `slotCount` is prime relative to the pattern width.

## 7. Animation

- Idle: the object rotates slowly (±18° around its axis) and the mannequin breathes (a 3 s sine on
  scale/position of the torso, amplitude 0.4%). No skinning needed.
- Interaction: drag rotates, pinch zooms, double tap resets. No auto-spin while the user drags.
- `prefers-reduced-motion` stops all motion and leaves a static three-quarter view.

## 8. Order of work in this phase

1. `Shape` type, `mapPattern`, and its tests on the existing 2D bracelet data (no rendering).
2. Lazy 3D chunk with the bracelet only, instanced knots, camera + idle motion.
3. Mannequin (procedural) and the wrist placement.
4. The other six shapes, one file each.
5. Ear close-up with the CC0 model, if the procedural mannequin is not enough.
6. fps/heap measurement on the mid-range profile, then the flag flips on.
