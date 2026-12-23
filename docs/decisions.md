# Decisions

Numbered, dated, with the reason and who decided. A decision is never edited away: a later entry
says what it supersedes and why. Every commit that changes a decision adds its line in the same
commit.

- **D-1** (2026-12-21, Ahmed) — Build «بنان ستوديو» as a client-side web app per the PRD: no
  accounts, no cloud, Arabic UI, offline-capable.
- **D-2** (2026-12-21, Ahmed) — Default font Cairo; four OFL fonts bundled (Cairo, Amiri, Noto
  Naskh Arabic, IBM Plex Sans Arabic) with their licence files.
- **D-3** (2026-12-21, Ahmed) — Prices in integer minor units, EGP by default, changeable per
  project; the cost headline is the purchase total in whole packs.
- **D-4** (2026-12-21, Ahmed) — Exports: PNG and PDF. No photo import. No dark theme.
- **D-5** (2026-12-21, Ahmed) — Repository `lisa-eyb-work/banan-studio`, public, MIT for the code,
  CC BY 4.0 for the demo patterns; push directly to `main`, no branches or pull requests.
- **D-6** (2026-12-21, build) — The Arabic text pipeline runs on the main thread for now: font
  registration inside a worker hung in Chrome, and a hung import is worse than a synchronous one.
  Revisit when the worker path is proven; recorded so the compromise is visible, not forgotten.
- **D-7** (2026-12-21, Ahmed) — Brand: «من تطوير EYB Tech», real logo, `https://eybtech.com`, in
  footer, About and README, with every URL in one constants file (`src/lib/brand.ts`).
- **D-8** (2026-12-21, Ahmed) — The product's identity is the Arabic name «بنان ستوديو»; the craft
  label in the UI is «سوار عُقد» with «نول مغربي» as a small description underneath.
- **D-9** (2026-12-21, Ahmed) — «نحوّل المشروع كله لأساور»: bracelets are the only product in the
  UI; bead mode leaves the navigation and stays in the code behind a hidden flag, not deleted.
  **Superseded by D-15.**
- **D-10** (2026-12-21, Ahmed) — DMC codes must be verified against a documented public source; an
  unconfirmed code is omitted rather than guessed, and an approximate hex is labelled «تقريبي».
- **D-11** (2026-12-21, Ahmed) — In a bracelet, rows run around the wrist and knots stack across
  the band. The cylinder preview is built that way. «عدد الخيوط» and «عدد الألوان» are separate
  figures and must never be merged.
- **D-12** (2026-12-21, Ahmed) — The phone is the primary target, not the desktop: one-row header,
  one primary action plus a «⋯» sheet, 44×44 touch targets, safe-area insets, and DOM measurements
  at 360 / 390 / 430 before any stage is accepted.
- **D-13** (2026-12-21, Ahmed) — All ten ideas for 2.0 are approved and ordered: thread calculator →
  wrist sizes → guide with progress → Arabic letters → library and remix → photo to pattern →
  thread alternatives → product page → pricing → learning mode. See `docs/roadmap-2.0.md`.
- **D-14** (2026-12-21, Ahmed) — 3D preview is its own phase after v1, with a technical plan first
  (library, model licence, instancing, bundle size, fallback). The 2D preview stays as the
  fallback and is never removed. Shapes are a system (model + mapping function), not a fixed list.
  The mannequin is procedural (our own code, no face, no licence, no download).
- **D-15** (2026-12-21, Ahmed) — **Supersedes D-9.** Bead earrings are a second product and beads
  come back into the app as that product, not hidden. Bracelets are knots; earrings are brick
  stitch. A shape is a **closed path with a bead width (1/2/3), a top cluster and a hanger**, not a
  surface a pattern wraps around. Reason: Banan actually makes these earrings — hollow brick-stitch
  shapes with a small cluster and a gold hook — and a bracelet-only app cannot describe them.
  `mapPattern` becomes `mapOntoPath(path, width, pattern)`, which places beads in brick order and
  refuses a path whose width is inconsistent. v1 shapes: chevron/triangle, diamond, square, circle,
  heart, drop, half arc.
- **D-16** (2026-12-21, Ahmed) — Live documentation: `docs/plan.md` is the master plan with each
  stage's status and measurable acceptance criteria, and any stage that finishes updates
  `plan.md` and adds a line to `decisions.md` in the same commit.
- **D-17** (2026-12-21, Ahmed) — The README is Arabic primary with `README.en.md` as its English
  twin: Banan logo first, then EYB Tech, `@EYB-Tech` with `https://eybtech.com`, real app
  screenshots, idea, usage, features, credits. Written as the last step before deploy, not at the
  last minute.
- **D-18** (2026-12-21, build) — Guide rules, so the guide can never disagree with the pattern: a
  row holds one knot fewer than it has threads (a knot joins two threads); knots are numbered 1..N
  in the order the hands tie them, not by thread index; a row's direction and knot kind come from
  the pattern, never from the guide; an undecided knot is shown as a gap («خانة فاضية»), never as a
  colour; and marking a row done is an undoable command that is saved with the project.
- **D-19** (2026-12-21, Ahmed) — In the guide, the direction is words only, never an arrow: an
  arrow beside RTL text can point against the words, and people follow the arrow. The start of the
  row is marked on the first knot («البداية») instead. Every knot of the row is visible at once (the
  strip wraps); no horizontal scroller with cut-off ends. The row also shows how many threads it
  needs, so the maker lays them out before starting.
- **D-20** (2026-12-21, build) — The DMC list ships 29 shades, and a shade is in it only when two
  independent public charts agree on the code, the shade name and the colour value:
  `https://dmc.crazyartzone.com/` and the CrossStitchCreator RGB CSV on GitHub, both retrieved
  2026-12-21. The value is labelled approximate in the dialog because DMC publishes no
  machine-readable RGB table; the number and the name are the verified part. A code the two sources
  disagree on is not shipped at all (this is D-10 made concrete). The Arabic colour names are
  authored for this app, not translations of the DMC names.
- **D-21** (2026-12-21, build) — The PDF is written by ~120 lines of our own code instead of a PDF
  library: three A4 pages, each one a JPEG at export scale (2x), wrapped with a real xref table. A
  library would add more bytes than the feature, and the writer is covered by unit tests (structure,
  xref offsets, JPEG integrity, page size). Headless Chrome drops blob downloads in this sandbox, so
  the automated check reads the built bytes out of the page and validates them with poppler; the
  download path itself is the same one the PNG export uses.

- **D-22** (2026-12-21, build) — **PDF layout, second pass (supersedes the page order in D-21).** The first export had three
  sparse pages. Now the thread legend sits under the chart on page 1, so the person at the table
  reads pattern and colours without turning a page; page 2 is the details page (purpose, size,
  knot count, colour share as a percentage with a bar per colour, care, making tips, notes lines);
  page 3 is the product card with a chart thumbnail, the facts, colour chips and notes lines.
  Numbers stay Arabic-Indic, so print legibility is checked by rendering the PDF to images at
  190 dpi and reading them, not by reading the code.

- **D-23** (2026-12-21, build) — **README, last step before deploy (D-17 carried out).** `README.md` is Arabic and primary;
  `README.en.md` mirrors it. The Banan logo opens the page, the EYB Tech logo closes it and links
  to `eybtech.com`. Every screenshot is a real capture from `docs/screens/`, and the PDF link
  points at a real export in `docs/samples/banan-demo.pdf` — never a picture of a PDF.

- **D-24** (2026-12-21, build) — **Cloudflare Pages is live and deployed by direct upload.** Project `banan-studio`, live at
  https://banan-studio.pages.dev, built with `VITE_BASE=/` and uploaded as a zip of `dist`. The
  project is not connected to GitHub: a push does not deploy, so a release is an explicit build and
  upload. The trade-off is deliberate — it keeps the repo free of deploy credentials and does not
  hand Cloudflare write access to the repository. GitHub Pages stays the fallback at
  https://lisa-eyb-work.github.io/banan-studio/.
- **D-25** (2026-12-21, build) — Pinch zoom is ours, and it is computed from a gesture snapshot.
  Each `pointermove` anchors from the scale and offsets the gesture started with, never from the
  values it has already moved; re-anchoring an anchored view multiplied the offset every frame and
  threw the pattern off the canvas (Ahmed's phone bug). The offset is clamped so at least 48 px of
  the pattern always stays on the canvas, and a second finger arriving mid-stroke reverts whatever
  the first finger painted, so a pinch never leaves stray knots and never leaves cells changed
  without an undo entry. Native page zoom stays off (`touch-action: none`) and the app's own zoom
  controls remain the other way in.

- **D-26** (2026-12-21, Ahmed) — The work order is: collection analysis (the four reference videos),
  then the 3D phase, then the beadwork simulation. The simulation comes last because it is built on
  the 3D scene — thread colours, thread motion and real stitches — so it cannot be a flat-canvas
  feature. Its own plan is written after the analysis, because it will be built on the real pieces
  that come out of it, not on guesses. The 3D phase keeps D-14's rule: the 2D preview stays the
  default and is never removed.

- **D-27** (2026-12-21, Ahmed) — The pieces in the four reference videos are Ahmed's own work,
  published from other accounts that added their own marks. That statement is the basis for putting
  those pieces in the catalogue, and it is recorded here so anyone reading these files later can see
  where the claim came from. A size that was counted on a frame is written as a number; a size that
  was only estimated from a worn piece is written with «تقدير» next to it, in the product and in
  `docs/products.md`. A flat photo would upgrade an estimate to a counted number.
- **D-28** (2026-12-21, build) — Peyote and brick are real stitches now, not stubs: they share one
  staggered lattice (a bead is two units, every odd row shifts one unit), and they differ in what
  holds a row up — peyote threads through the two beads above, brick hangs from the V between two
  beads below, and a brick bead with no support is a reported issue. The canvas draws them
  staggered; drawing a brick chart on the square grid would show a chart the hands cannot follow.
- **D-29** (2026-12-21, Ahmed) — The design screen must open at the real size of the piece: as many
  beads across as its widest row, and as many rows down as the piece has. The half-bead shift of a
  staggered stitch is a detail of the drawing, never a dimension of the grid: nothing is rotated or
  reshaped to make the lattice fit. A guard test (`tests/unit/products.test.ts`) fails the build if
  a catalogue product's declared size stops matching the piece's own shape. The grid guides follow
  the same rule: on a staggered piece each row's guides shift with its beads, so no guide line cuts
  through a bead, and the maker still counts the beads across in every row.
- **D-30** (2026-12-21, main) — Every number on screen carries its label. A bare number is a bug: the
  status bar showed «١٥ × ٨٥» with nothing next to it and read as the wrong thing. A size is now
  written «N عرض × M صف», with a word on each number, because an Arabic line puts the width on the
  right and the height on the left and a reader can take the pair either way. One component
  (`src/ui/SizeLabel.tsx`) draws every size in the app, and `tests/unit/size-label.test.ts` fails the
  build if a card prints the height first or drops the words.

- **D-31** (2026-12-21, Ahmed) — A drag on a phone must leave one clean drawing, not a smear. The
  canvas now clears the whole backing store in device pixels (`setTransform(1,0,0,1,0,0)` then
  `clearRect(0,0,width,height)`) instead of clearing the transformed, DPR-scaled rectangle, and a
  gesture frame is coalesced: `setDocument(doc, false)` and `setViewport(viewport, false)` only mark
  state, and one `requestAnimationFrame` runs a single `draw()`. A `touchmove` burst can therefore
  never queue two paints that each accumulate the DPR transform. `scripts/touch-repro.mjs` drives
  real touch events (CDP `Input.dispatchTouchEvent`) through two drags and asserts the canvas buffer
  still equals CSS size × DPR.
- **D-32** (2026-12-21, Ahmed) — Nothing may paint outside the mobile sheet. Ahmed saw a small white
  bump escape from the tabs bar into the canvas on his phone. The sheet's children are clipped to the
  sheet (`overflow: hidden; isolation: isolate` on `.sidebar` in the phone media query), so a child
  that paints to its own rounded edge (the active tab) cannot leave a sliver outside the sheet's
  corner. Measured in Chrome at 360, 364, 412 and 768 px: every white child stays inside its parent
  and inside the viewport, so the bump was not reproducible off-device; the clip is the guard, and
  the search continues on Ahmed's own phone.

- **D-33** (2026-12-21, Ahmed) — One CSS class, one owner. The Arabic-text dialog's preview used the
  same class names as the bracelet preview overlay (`.preview`, `.preview__canvas`); the overlay's
  later rule (`position: fixed; inset: 0; z-index: 40`) won the cascade, lifted the dialog's bead grid
  out of the dialog and painted it over the dialog's own controls, above the modal (z-index 20). The
  dialog's preview is now `.text-preview*` and lives inside the card. The rule: a new component never
  reuses a class that another feature already styles, and the fix is the name, not a higher z-index.
- **D-34** (2026-12-21, Ahmed) — A dialog must scroll on a phone. The add-colour dialog could not
  reach «طريقة السعر»: `.modal` centred a card taller than the screen with `place-items: center`, so
  the overflow was clipped out of reach. `.modal` is now a flex overlay that scrolls
  (`align-items: flex-start` + `margin: auto` on the card, `overflow-y: auto`,
  `overscroll-behavior: contain`), which centres a short card and scrolls a tall one from the top.

- **D-35** (2026-12-21, Ahmed) — The 3D model takes the piece's shape from the piece. Which dimension
  runs around the body is a property of the piece, not a constant: a bracelet wraps its rows (142
  rows × 1.2 mm = 170.4 mm round the wrist), a choker wraps its beads across (170 × 2 mm = 340 mm
  round the neck) and its 11 rows are the band's width. `src/render/three/piece.ts` names the kind
  from the piece's own name (سوار/إسورة, تشوكر, عقد, خاتم, حلق), gives the body's real girth (wrist
  170 mm, neck 360 mm, finger 58 mm, none for an earring), and `bandGeometry` takes the around-axis
  as an argument. `tests/unit/piece.test.ts` fails the build if the bracelet and the choker ever come
  out at the same size. The reference body is a limb cylinder at that girth, drawn under the knots: the first attempt was
  invisible because it was rotated onto the camera axis, so the limb ran towards the viewer and hid
  behind the band instead of standing as an arm. Unrotated, the arm stands along the band's own axis
  and the 170.4 mm bracelet reads as a bracelet on a wrist.

- **D-36** (2026-12-21, Ahmed) — The preview names the piece it shows. The dialog used to say
  «معاينة السوار» over a choker, a ring or an earring; the title and the line under it now follow the
  piece's kind («معاينة التشوكر» · «القطعة على رقبة»), because a general word over a different object
  is the same mistake as a bare number (D-30). The kind comes from `piece.ts`, the same source the
  model's girth uses, so the title and the model can never disagree.

- **D-37** (2026-12-21, build) — The 3D preview only shows a piece that is a band. A bracelet, a
  choker, a necklace and a ring wrap a body; an earring does not, and wrapping its rows into a tube
  produced a shape that is not the piece (a crumpled knot of beads). An earring therefore keeps the
  2D preview and the 3D tab does not appear for it, until a flat 3D panel for hanging pieces exists.
  A wrong model is worse than no model. The same rule fixed the camera: it frames the band rather
  than the whole body, and a finger turns the model (pointer events, so touch works), which stops the
  idle spin while the finger is down. The flat panel landed later the same day: an earring is now a
  thin backing with its knots laid on a plane (`flatGeometry`), framed by its own panel, so every kind
  has an honest model and the 3D tab is back for all of them.

- **D-38** (2026-12-21, main) — The 3D preview has a performance gate, and it measures instead of
  assuming. The scene counts its own frames per second over each second; two seconds after the model
  opens, if that rate is under 24 the preview drops back to the 2D view and says why in one line
  («الجهاز ده بطيء في المجسّم…»), with nothing lost in the pattern. The scene's loop is capped at 45
  fps by design, so a healthy device reports about 45 and only a genuinely slow one falls through the
  gate. A frame-rate number is only reported with the device, browser and viewport it was measured on.

- **D-39** (2026-12-21, build) — A knot on the editor canvas is a shaded bead, not a flat disc, and a
  closed sheet is hidden rather than merely moved. Two phone reports drove this. The first: beads read
  flat. The history is on record and it is not a regression — the canvas has never drawn a sphere. The
  first renderer (commit `3c78b4a`) painted square cells; the flat disc arrived with the knots switch
  (`239bfa9`); the only spheres in the app are in the 3D preview. So the bead was redrawn as a small
  sphere: a radial gradient with light from the top-left, a soft rim and a specular dot, built once per
  colour and device size into an offscreen canvas and then blitted per bead (`beadSprite`). Building the
  gradient per bead per frame would cost real time on a phone; a blit does not — a 60-move drag on a
  393 px canvas holds 16.7 ms frames (max 18.2 ms) in headless Chrome. The second report: a rounded
  sliver under the toolrail and the size chip appearing to sit on the bar. Both came from one cause. The
  phone sheet is anchored 111 px above the viewport bottom and was pushed down by `100% + 100px`, which
  left about 11 px of the closed sheet inside the viewport, painting a rounded edge under the bar and
  taking taps in that band. Closed now also means `visibility: hidden` and `pointer-events: none`, with
  the visibility step delayed by the slide, so the animation is unchanged and nothing is left behind.

- **D-40** (2026-12-21, build) — The 3D preview shows a bead, at its real size, on the body it is worn
  on, and the maker moves the camera. Four reports from the phone landed at once and three of them
  had one cause each.
  _The bead._ It was a torus with a wide hole pointing along the radius, so every bead read as a ring
  seen face-on, and 8x14 segments made the faces hard triangles. It is now a lathe profile — round
  across, slightly flat along the cord, with a real hole through it — turned so the hole follows the
  cord (the tangent at that point on the band), with the lathe's own smooth normals. Segments come
  from the knot count (18 up to 1,500 knots, 12 above), so a 2,414-knot bracelet draws about 460k
  triangles instead of paying a 145-knot ring's detail 2,414 times.
  _The frame._ The model is never scaled to fill the frame. The frame is a real span of the body — a
  wrist 90 mm, a finger 40, a neck 120-140 — and the camera sits at the distance where that span fits
  the smaller of the two fields of view. A 20 mm band on a 170 mm wrist therefore reads as a thin
  band, which is the whole point; zooming in is the maker's move, not the default's.
  _The dialog wider than the screen._ `renderer.setSize(w, h, false)` leaves the canvas's CSS size to
  its width/height attributes, which are device pixels: on a 2x phone the canvas was twice the stage,
  clipped to its top-left quarter. That is why the model looked half off-frame and the page grew
  wider than the viewport (Chrome then shrank the whole page). The canvas now gets an explicit CSS
  size, and `.preview__stage--3d` is a 560x420 product frame on a wide screen instead of a 950x320
  letterbox.
  _The controls._ Two visible zoom buttons beside three angles (front, side, top), because a pinch
  with no button beside it is invisible on a phone; one finger orbits, two fingers pinch, and the
  idle spin is gone so the piece holds the angle the maker chose.

- **D-41** (2026-12-21, build) — An earring hangs from an ear. The flat backing panel is gone from the
  earring path: the model is a 56 mm ear — a bezier silhouette extruded with a bevel for the helix, a
  darker bowl and concha in front, a lobe — and a small wire ring at the lobe is the attachment point.
  Three balls read as a bean with wings (tried, rejected on a screenshot), and an extruded outline is
  what makes the shape legible. The piece hangs from that ring: its lattice is offset so its top edge
  sits 1.5 mm under the pivot, a thin wire reaches from the ring to the piece's own top row (a crescent
  has an empty top row, and without the wire the beadwork floats), and the hanger swings as a pendulum
  — gravity plus a restoring force, damped — so a finger drags it and it settles by itself. The
  attachment and the swing are what the piece needed; the ear itself is a simplified body, not a
  portrait: the bowl is an oval patch and there is no head around it.

## D-42 — رأس ماسح حقيقي بدل الودن المرسومة

الودن المرسومة بالإيد (D-41) ماكانتش مقنعة: ميل الودن، عمق الصدفة، وفصل الشحمة عن الصيوان كلهم كانوا تقدير. بقى الحلق بيتعرض على رأس ماسح حقيقي: «Infinite» — مسح رأس ثلاثي الأبعاد لـ Lee Perry-Smith، برخصة CC BY 3.0 Unported، من أمثلة three.js (`examples/models/gltf/LeePerrySmith/LeePerrySmith.glb`).

- الملف: `public/models/head.glb` — ١٧٬٦٨٤ مثلث، ٤٠٥ كيلوبايت، من غير تكستشرات.
- نص الرخصة كامل في الريبو جنب الملف: `public/models/HEAD-LICENSE.txt`، والنسبة في الـREADME.
- المقاس: الرأس ٢٣ سم من الذقن للتاج (وحدة المسح = ٤٦ مم)، والودن ٥٫٨ سم.
- نقطة التعليق مقاسة من رؤوس الشبكة نفسها: شحمة الودن اليمين عند x ١٫٤٩–١٫٥٧، وأول طرف أمامي عند z ٠٫٤٥، فمكان الخرم (١٫٥٦، ٠٫٧٤، ٠٫٢٦).
- الخطاف: سلك بيعدّي من الخرم، قوسه على وش الشحمة، والعين على ١٣ مم تحت الخرم، والقطعة بتتعلق من العين وبتتمايل بندول.

اللي لسه مش واقعي: الرأس عيناه مقفولتين وملامحه محايدة (مش بدون ملامح زي ما اتطلب)، والخرم نفسه مش محفور في الشبكة — السلك بيبان داخل في الشحمة وبس.

## D-43 — عرض القطعة: جسم لكل نوع، وخرز واحد للتلات أوضاع

العيوب اللي أحمد لقطها (٢٢ ديسمبر): جسم أسود بيبان بين الخرز، الحلق على مستطيل، و«لف الحلق» بيلف على نفس أسطوانة السوار.

- الجسم بقى حسب نوع القطعة: رسغ للسوار، صباع للخاتم، رقبة للتشوكر والعقد، رأس وودن للحلق. الجدول الملزم في `docs/presentation.md` والمصدر الوحيد في `src/render/presentation.ts`.
- جسم السوار بقى أسطوانة مقفولة بلون الجسم اللي وراها (مش أسود) وقاعدتها جوّه طبقة الخرز، فمفيش جسم داخلي بيبان من بره.
- الحلق: بانل (فيلت) مقصوص على حدود الخلايا المشغولة — مش مستطيل — وفي وضع اللف بينحني انحناء خفيف على مقاس القطعة بدل الأسطوانة.
- التلات أوضاع بقت كلها مشهد WebGL واحد: نفس `InstancedMesh` ونفس هندسة الخرزة ونفس المادة. الوضع بيغيّر الجسم اللي تحت الخرز بس. شبكة المربعات الملونة (رسم 2D) فضلت كاحتياطي للأجهزة اللي مالهاش WebGL2، مش كواحد من التلاتة.
- المحرر بيرسم أزرار الأوضاع من `presentationOf(doc).modes`، فالنوع اللي ما عرّفش وضع مش بيظهره.

## D-44 — الخرز بيتلاصق: المسافة بتطلع من قطر الخرزة، مش من خطوة ثابتة

أحمد لقط إن الخرز في وضع الـ3D لسه بينه فراغات، وفي الحقيقة الخرز بيتلاصق لأن الخيط بيشدّه.

- الخرزة بقت متولّدة من مقاس الباترون نفسه (`beadProfile(knotMm)`): قطرها عبر الخيط = `knotMm`، وطولها على الخيط = `knotMm` بالظبط، بأوجه مسطّحة عند الطرفين زي الخرزة المشدودة.
- الخريطة بتحط الخرزة كل `knotMm` على مسار الخيط (على السوار: قوس = `knotMm` من نصف القطر، وعلى القطعة المسطحة: خطوة الصف). يعني المسافة = قطر الخرزة، فالخرز بيلامس نفسه ومفيش فراغ، ومفيش خطوة مخترعة.
- أي تغيير في `doc.beadMm` بيعيد بناء الهندسة، فالعلاقة بين القطر والمسافة محفوظة.
- الخيط (شعيرة ٠٫٢٤ مم) شغّال في كل الأوضاع: ظاهر في الفراغات الصغيرة بين الخرز وفي أطراف كل صف.

## D-45 — الخاتم حلقة مقفولة، والعقد القصير بيتعلّق على سلسلة، والمحرر بيفتح على مقاس الخرزة

تلات حاجات اتصلحت بعد مراجعة أحمد للقطع التلاتة (٢٢–٢٣ ديسمبر):

- **الخاتم في الوضع المفرود بقى حلقة مقفولة.** الصفوف بتلف على دايرة قطرها = طول الصف في الخريطة، والخرز بيتكدّس لعبر الحلقة، فالشكل حلقة خاتم زي ما بيتلبس، مش شريط مستقيم (`ringPlacements` في `scene.ts`).
- **العقد القصير ما بيتلفّش على رقبة مش بتاعته.** الخريطة اللي طولها (على محور اللف) أقل من ٣ أرباع محيط الرقبة بتتعرض كقطعة معلّقة على سلسلة خرز، بحجمها الحقيقي، والسلسلة بتطلع بره الكادر — بدل ما تتلف على رقبة ٣٦ سم وتطلع زي حلقة منديل على عمود (`bodyOf` بترجّع `hanging`، و`scene.ts` بيعرضها في مسار البانل بسلسلة).
- **محور اللف بيتقرر من الخريطة، مش من النوع.** المحور اللي طول خرزه أقرب لمحيط الجسم هو اللي بيلف: تشوكر ١٧٠ عرض بيلف بالعرض، وعقد ٩ عرض × ٢٦ صف بيلف بالصفوف. النوع لوحده ماكانش كفاية لأن نفس النوع بيتخزّن بالاتجاهين.
- **المحرر بيفتح على مقاس الخرزة.** أرضية تكبير في `fitViewport` (`minScale`): السوار ٦ بكسل/خلية، والغُرزة المتعرجة ٨، والقطع الطويلة بتفتح على خرز باين بدل ما تفتح مصغّرة والخرز يتحوّل مربّعات. القطعة كلها لسه على بعد قرصة واحدة.

اللي لسه ناقص: السلسلة خط واحد مستقيم مش V على الرقبة، والتشوكر الطويل بيتأطّر على أسطوانة الرقبة زي السوار على الرسغ.
