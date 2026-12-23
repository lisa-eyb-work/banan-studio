import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { PatternDocument } from '../../core/model/document';
import { bandGeometry, flatGeometry, type BandGeometry, type FlatGeometry } from './band';
import { bodyOf, girthOf, type PieceBody } from './piece';
import { presentationOf, type ViewMode } from '../presentation';
import { EMPTY } from '../../core/model/cells';

/**
 * The 3D preview: one instanced knot mesh for the whole band, coloured from the palette, on a
 * simple cylinder body. Loaded on demand (its own chunk), never on the first paint.
 */
export interface Scene3D {
  resize(width: number, height: number): void;
  setDocument(doc: PatternDocument): void;
  /** Which of the piece's three presentations is on screen. The beads are the same in all three. */
  setMode(mode: ViewMode): void;
  dispose(): void;
  stats(): { drawCalls: number; triangles: number; knots: number };
  /** Frames per second over the last measured second; 0 until there is enough data. */
  fps(): number;
  /** Multiply the current zoom. 1 keeps the whole piece in frame. */
  zoomBy(factor: number): void;
  /** Jump to a named angle, keeping the current zoom. */
  setView(view: ViewPreset): void;
}

export type ViewPreset = 'front' | 'side' | 'top';
/**
 * The head the hanging pieces are shown on: "Infinite" 3D head scan by Lee Perry-Smith, CC BY 3.0
 * (see public/models/HEAD-LICENSE.txt). The scan is scaled so the head comes out at a real 23 cm
 * (chin to crown is 5.0 units, so one unit is 46 mm) and the ear at 5.8 cm. The anchor below is the
 * lobe, measured from the mesh's own vertices: the right ear's lowest band (y 0.65-0.80) sits at
 * x 1.49-1.57 with its front edge at z 0.45, so the piercing is x 1.56, y 0.74, z 0.26.
 */
const HEAD_SCALE = 46;
const HEAD_EAR = { x: 1.56, y: 0.74, z: 0.26 };
/** The radius of the gentle curve a hanging piece takes in the wrapped view, in millimetres. */
const PANEL_BEND = 40;
const HEAD_URL = 'models/head.glb';

/**
 * How much of the body a product shot shows, in millimetres along the body: a wrist, a finger, a
 * neck. The piece is never scaled to fill the frame — a 20 mm band on a 170 mm wrist has to read as
 * a thin band — so the frame is this real span and the piece keeps its honest share of it.
 */
const CONTEXT_MM: Record<PieceBody['kind'], number> = {
  bracelet: 90,
  ring: 40,
  choker: 120,
  necklace: 140,
  earring: 40,
};

/** Cheap capability check, run before the component ever creates a renderer. */
export { supportsWebGL2 } from './support';

export function createBandScene(canvas: HTMLCanvasElement, doc: PatternDocument): Scene3D {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, 1, 1, 4000);
  const group = new THREE.Group();
  scene.add(group);

  scene.add(new THREE.HemisphereLight(0xffffff, 0x9a8f80, 1.15));
  const key = new THREE.DirectionalLight(0xffffff, 1.35);
  key.position.set(60, 90, 110);
  scene.add(key);
  const fill = new THREE.DirectionalLight(0xffffff, 0.35);
  fill.position.set(-90, -30, -60);
  scene.add(fill);

  // The band body: the surface the knots sit on, so no light leaks between them. It is the body
  // behind the band, not a black liner: a dark colour showed between every pair of knots and read as
  // a solid inside the piece (Ahmed, 22 Dec). It also sits strictly behind the bead layer and is
  // closed at both ends, so the inside of the tube can never be seen (D-43).
  const bodyMaterial = new THREE.MeshStandardMaterial({
    color: 0xd9c3a6,
    roughness: 0.92,
    metalness: 0,
    side: THREE.DoubleSide,
  });
  // The backing of a hanging piece: the felt the beads are sewn to, cut to the piece's own outline
  // (one quad per occupied cell), never a rectangle behind it.
  const backingMaterial = new THREE.MeshStandardMaterial({
    color: 0xd9c9b2,
    roughness: 0.95,
    metalness: 0,
    side: THREE.DoubleSide,
  });
  let body: THREE.Mesh | null = null;
  let limb: THREE.Mesh | null = null;
  const threadMaterial = new THREE.MeshStandardMaterial({
    color: 0x6b5544,
    roughness: 0.95,
    metalness: 0,
  });
  let backing: THREE.Mesh | null = null;
  let thread: THREE.InstancedMesh | null = null;
  let mode: ViewMode = 'three';
  let placementCount = 0;
  // The hanging assembly: the ear, and the hanger the piece swings from.
  let earAssembly: THREE.Group | null = null;
  let hanger: THREE.Group | null = null;
  let swing = 0;
  let swingSpeed = 0;
  let swingClock = 0;
  const limbMaterial = new THREE.MeshStandardMaterial({
    color: 0xc9ab8c,
    roughness: 0.85,
    metalness: 0,
    side: THREE.DoubleSide,
  });
  // A hanging piece sits on a light, neutral backing: the panel is there to hold the knots, not to be
  // a black slab behind them (the preview should read as a product, not as an editor).
  // A hanging piece hangs from an ear, so the ear is the body: the same skin as the wrist, with a
  // darker bowl and a lobe the piece is attached to. No backing panel (D-41).
  const innerEarMaterial = new THREE.MeshStandardMaterial({
    color: 0xb08f74,
    roughness: 0.9,
    metalness: 0,
  });
  const conchaMaterial = new THREE.MeshStandardMaterial({
    color: 0x8a6852,
    roughness: 0.95,
    metalness: 0,
  });
  // Skin, not plastic: a little sheen and a warm edge are what stop the ear reading as a moulded
  // shell. Physical material costs more per fragment, but the ear is a few thousand fragments.
  const skinMaterial = new THREE.MeshPhysicalMaterial({
    color: 0xd3aa8d,
    roughness: 0.62,
    metalness: 0,
    sheen: 0.6,
    sheenColor: new THREE.Color(0xffd7c2),
    sheenRoughness: 0.7,
    clearcoat: 0.06,
    clearcoatRoughness: 0.8,
  });
  const metalMaterial = new THREE.MeshStandardMaterial({
    color: 0xd8cfbe,
    roughness: 0.3,
    metalness: 0.9,
  });

  // A bead, not a donut and not a gem: a lathe profile with a real hole through it and flat end
  // faces. The extent along the thread is exactly the bead's diameter, and the pitch the lattice
  // gives a bead is that same diameter, so neighbours press face to face the way strung beads do:
  // contact comes from the bead's own size, not from a step we chose (D-44). A rounded pole left a
  // visible gap at every join and read as beads floating on a curve.
  const beadProfile = (knotMm: number): THREE.Vector2[] => {
    const r = knotMm / 2;
    const h = knotMm / 2;
    return [
      new THREE.Vector2(0.18 * r, -h),
      new THREE.Vector2(0.62 * r, -h),
      new THREE.Vector2(0.9 * r, -0.86 * h),
      new THREE.Vector2(r, -0.45 * h),
      new THREE.Vector2(r, 0.45 * h),
      new THREE.Vector2(0.9 * r, 0.86 * h),
      new THREE.Vector2(0.62 * r, h),
      new THREE.Vector2(0.18 * r, h),
    ];
  };
  const beadSegments = (knotCount: number): number => (knotCount > 1500 ? 12 : 18);
  const buildKnotGeometry = (knotCount: number, knotMm: number): THREE.LatheGeometry => {
    const lathe = new THREE.LatheGeometry(beadProfile(knotMm), beadSegments(knotCount));
    // The lathe turns around +Y; the placement code points a bead's hole along +Z, so turn it once
    // here instead of composing an extra rotation per instance.
    lathe.rotateX(Math.PI / 2);
    return lathe;
  };
  let knotMmBuilt = doc.beadMm;
  let knotGeometry = buildKnotGeometry(0, doc.beadMm);
  const knotMaterial = new THREE.MeshStandardMaterial({ roughness: 0.62, metalness: 0.05 });
  let knots: THREE.InstancedMesh | null = null;

  const piece: PieceBody = bodyOf(doc);
  // A hanging piece is a panel in every view: an earring, and a neck piece too short to go round.
  const flat: boolean = piece.hanging;
  let geometry: BandGeometry = bandGeometry(doc, doc.beadMm, piece.around);
  let panel: FlatGeometry = flatGeometry(doc, doc.beadMm);
  const matrix = new THREE.Matrix4();
  const quaternion = new THREE.Quaternion();
  const scale = new THREE.Vector3();
  const position = new THREE.Vector3();
  const tangent = new THREE.Vector3();
  const rowAxis = new THREE.Vector3(0, 1, 0);
  const axisZ = new THREE.Vector3(0, 0, 1);
  const colour = new THREE.Color();
  let triangles = 0;

  /** Half the model's size in millimetres, per axis: the framing fits both, not a bounding sphere. */
  let fitHalfWidth = 100;
  let fitHalfHeight = 100;
  /** What the camera looks at: the origin for a band, the ear for a hanging piece. */
  const target = new THREE.Vector3();
  /** Where the maker is looking from, and how far in. 1 = the whole piece in frame. */
  const view = flat
    ? { azimuth: 1.15, elevation: 0.04, zoom: 1 }
    : { azimuth: 0, elevation: 0.22, zoom: 1 };
  const MIN_ZOOM = 0.6;
  const MAX_ZOOM = 4;

  /**
   * Put the camera where the piece fits the frame in both directions, then move it around the piece
   * by the view's angle and zoom. Fitting the vertical field of view alone leaves a tall piece wider
   * than a phone screen, so the smaller of the two fields decides the distance.
   */
  const applyCamera = (): void => {
    const vertical = (camera.fov * Math.PI) / 180;
    const horizontal = 2 * Math.atan(Math.tan(vertical / 2) * Math.max(0.1, camera.aspect));
    // Fit the height in the vertical field and the width in the horizontal one, and take the further
    // of the two: a tall narrow earring on a wide stage then fills the frame instead of floating.
    const byHeight = (fitHalfHeight * 1.08) / Math.tan(vertical / 2);
    const byWidth = (fitHalfWidth * 1.08) / Math.tan(horizontal / 2);
    const distance = Math.max(byHeight, byWidth) / view.zoom;
    const fitRadius = Math.hypot(fitHalfWidth, fitHalfHeight);
    const flatness = Math.cos(view.elevation);
    // Orbit around the target, not around the origin: a hanging piece is viewed at the ear, which
    // is 12 cm off the centreline, and orbiting the origin put the camera inside the head.
    camera.position.set(
      target.x + distance * flatness * Math.sin(view.azimuth),
      target.y + distance * Math.sin(view.elevation),
      target.z + distance * flatness * Math.cos(view.azimuth),
    );
    camera.lookAt(target);
    camera.near = Math.max(0.5, distance * 0.04);
    camera.far = distance * 3 + fitRadius * 8;
    camera.updateProjectionMatrix();
  };

  let head: THREE.Group | null = null;
  let headRequested = false;
  /**
   * The head asset, loaded once and cached in the scene. A missing file is not a crash: the piece
   * still hangs where the lobe would be, so the preview keeps working and only the body is absent.
   */
  const loadHead = (): void => {
    if (headRequested) return;
    headRequested = true;
    new GLTFLoader().load(
      `${import.meta.env.BASE_URL}${HEAD_URL}`,
      (gltf) => {
        const model = gltf.scene;
        const box = new THREE.Box3().setFromObject(model);
        const centre = new THREE.Vector3();
        box.getCenter(centre);
        model.position.sub(centre);
        model.scale.setScalar(HEAD_SCALE);
        model.traverse((child) => {
          if (child instanceof THREE.Mesh) {
            child.material = skinMaterial;
            child.castShadow = false;
          }
        });
        // The head belongs to the model view only: it may arrive while another view is on screen.
        model.visible = piece.kind === 'earring' && mode === 'three';
        head = model;
        group.add(model);
        applyCamera();
        renderer.render(scene, camera);
      },
      undefined,
      () => {
        // No head: the earring still hangs from where the lobe is, on its own.
      },
    );
  };

  /**
   * The backing of a hanging piece: one continuous surface, cut to the outline of the occupied
   * cells. The outline is traced around the occupied cells (the chart is a grid, so the edge steps,
   * the way a beaded piece's edge steps) and triangulated as one shape, holes included. A quad per
   * cell left a grid of squares behind the beads; this leaves a single felt shape (D-43).
   */
  const buildBacking = (bend: number): THREE.Mesh => {
    const mm = panel.knotMm;
    const width = Math.max(1, Math.round(panel.width / mm));
    const height = Math.max(1, Math.round(panel.height / mm));
    const taken = new Set(panel.placements.map((dot) => dot.row * width + dot.col));
    const at = (row: number, col: number): boolean =>
      row >= 0 && col >= 0 && row < height && col < width && taken.has(row * width + col);
    const left = (col: number): number => (col - width / 2) * mm;
    const right = (col: number): number => (col + 1 - width / 2) * mm;
    const top = (row: number): number => (height / 2 - row) * mm;
    const bottom = (row: number): number => (height / 2 - row - 1) * mm;
    // Directed boundary edges, wound so the piece is on the left of each one.
    const edges = new Map<string, [number, number]>();
    const add = (ax: number, ay: number, bx: number, by: number): void => {
      edges.set(`${ax},${ay}`, [bx, by]);
    };
    for (let row = 0; row < height; row += 1) {
      for (let col = 0; col < width; col += 1) {
        if (!at(row, col)) continue;
        if (!at(row - 1, col)) add(left(col), top(row), right(col), top(row));
        if (!at(row, col + 1)) add(right(col), top(row), right(col), bottom(row));
        if (!at(row + 1, col)) add(right(col), bottom(row), left(col), bottom(row));
        if (!at(row, col - 1)) add(left(col), bottom(row), left(col), top(row));
      }
    }
    const loops: THREE.Vector2[][] = [];
    while (edges.size > 0) {
      const [start] = edges.keys();
      const loop: THREE.Vector2[] = [];
      let cursor = start;
      for (let guard = 0; guard < 4000; guard += 1) {
        const next = edges.get(cursor);
        if (!next) break;
        edges.delete(cursor);
        const [x, y] = cursor.split(',').map(Number);
        loop.push(new THREE.Vector2(x, y));
        cursor = `${next[0]},${next[1]}`;
        if (cursor === start) break;
      }
      if (loop.length >= 3) loops.push(loop);
    }
    // The largest loop is the outline; any other loop inside it is a hole.
    loops.sort((a, b) => Math.abs(THREE.ShapeUtils.area(b)) - Math.abs(THREE.ShapeUtils.area(a)));
    const [contour, ...holes] = loops;
    const flat = [...(contour ?? []), ...holes.flat()];
    const shape = new THREE.BufferGeometry();
    if (flat.length < 3) return new THREE.Mesh(shape, backingMaterial);
    const bendTo = (x: number): [number, number] => {
      const angle = bend > 0 ? x / bend : 0;
      return [
        bend > 0 ? bend * Math.sin(angle) : x,
        (bend > 0 ? bend * (1 - Math.cos(angle)) : 0) - mm * 0.45,
      ];
    };
    const points: number[] = [];
    for (const point of flat) {
      const [x, z] = bendTo(point.x);
      // The mesh hangs from the panel's top, the same shift the beads take.
      points.push(x, point.y - panel.height / 2 - 0.6, z);
    }
    const index = THREE.ShapeUtils.triangulateShape(contour ?? [], holes);
    shape.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
    shape.setIndex(index.flat());
    shape.computeVertexNormals();
    return new THREE.Mesh(shape, backingMaterial);
  };

  /**
   * The thread: one strand through every run of beads in a row, so the beads read as strung tight
   * instead of floating apart. The beads are pulled together along the thread as well.
   */
  const buildThread = (bend: number): THREE.InstancedMesh => {
    const mm = panel.knotMm;
    const rows = new Map<number, number[]>();
    for (const dot of panel.placements) {
      const list = rows.get(dot.row);
      if (list) list.push(dot.col);
      else rows.set(dot.row, [dot.col]);
    }
    const runs: { from: number; to: number; y: number }[] = [];
    const rowsTall = Math.max(1, Math.round(panel.height / mm));
    const colsWide = Math.max(1, Math.round(panel.width / mm));
    for (const [row, cols] of rows) {
      cols.sort((a, b) => a - b);
      let from = cols[0];
      let previous = cols[0];
      for (const col of [...cols.slice(1), Number.NaN]) {
        if (col !== previous + 1) {
          runs.push({ from, to: previous, y: ((rowsTall - 1) / 2 - row) * mm });
          from = col;
        }
        previous = col;
      }
    }
    const geometry = new THREE.CylinderGeometry(0.24, 0.24, 1, 6);
    geometry.rotateZ(Math.PI / 2);
    const mesh = new THREE.InstancedMesh(geometry, threadMaterial, Math.max(1, runs.length));
    const matrix = new THREE.Matrix4();
    const position = new THREE.Vector3();
    const quaternion = new THREE.Quaternion();
    const scale = new THREE.Vector3();
    runs.forEach((run, index) => {
      const x1 = (run.from - (colsWide - 1) / 2) * mm - mm * 0.34;
      const x2 = (run.to - (colsWide - 1) / 2) * mm + mm * 0.34;
      const mid = (x1 + x2) / 2;
      const angle = bend > 0 ? mid / bend : 0;
      position.set(
        bend > 0 ? bend * Math.sin(angle) : mid,
        run.y - panel.height / 2 - 0.6,
        (bend > 0 ? bend * (1 - Math.cos(angle)) : 0) - mm * 0.12,
      );
      scale.set(Math.max(0.1, x2 - x1), 1, 1);
      matrix.compose(position, quaternion, scale);
      mesh.setMatrixAt(index, matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
    return mesh;
  };

  /**
   * A ring laid flat: the piece seen face on, rows running round the finger and the knots across the
   * band stacking outward. A ring shown as a straight strip is a bracelet's shape, not its own.
   */
  const ringPlacements = (): { x: number; y: number; angle: number; colour: number }[] => {
    const mm = doc.beadMm;
    const rows = Math.max(1, doc.height);
    const across = Math.max(1, doc.width);
    const radius = Math.max(mm, (rows * mm) / (2 * Math.PI));
    const list: { x: number; y: number; angle: number; colour: number }[] = [];
    for (let row = 0; row < doc.height; row += 1) {
      for (let col = 0; col < doc.width; col += 1) {
        const colour = doc.cells[row * doc.width + col];
        if (colour === EMPTY) continue;
        const angle = (row / rows) * Math.PI * 2;
        const reach = radius + (col - (across - 1) / 2) * mm;
        list.push({ x: Math.cos(angle) * reach, y: Math.sin(angle) * reach, angle, colour });
      }
    }
    return list;
  };

  const rebuild = (): void => {
    geometry = bandGeometry(doc, doc.beadMm, piece.around);
    panel = flatGeometry(doc, doc.beadMm);
    if (body) {
      group.remove(body);
      body.geometry.dispose();
      body = null;
    }
    if (limb) {
      group.remove(limb);
      limb.geometry.dispose();
      limb = null;
    }
    if (backing) {
      group.remove(backing);
      backing.geometry.dispose();
      backing = null;
    }
    if (thread) {
      thread.parent?.remove(thread);
      thread.geometry.dispose();
      thread.dispose();
      thread = null;
    }
    if (knots) {
      // The beads hang off the pivot in the model view, so they are not always a child of the group.
      knots.parent?.remove(knots);
      knots.dispose();
      knots = null;
    }
    // Which lattice the beads use: the piece's own shape decides it, never the mode. A hanging piece
    // is a panel in every view; a band is a band in the wrapped and the model views and lies flat in
    // the flat view; a ring laid flat is a closed ring, not a straight strip. The bead geometry, the
    // material and the instancing are one set of objects for all three views, so a view can only
    // change the body under the beads (D-43).
    const ringView = mode === 'flat' && !flat && presentationOf(doc).flat.shape === 'ring';
    const onPlane = !ringView && (flat || mode === 'flat');
    const placements = ringView
      ? ringPlacements()
      : onPlane
        ? panel.placements
        : geometry.placements;
    placementCount = placements.length;
    const wantedSegments = beadSegments(placements.length);
    if (knotGeometry.parameters.segments !== wantedSegments || knotMmBuilt !== doc.beadMm) {
      knotGeometry.dispose();
      knotMmBuilt = doc.beadMm;
      knotGeometry = buildKnotGeometry(placements.length, doc.beadMm);
    }

    if (earAssembly) {
      group.remove(earAssembly);
      earAssembly.traverse((child) => {
        if (child instanceof THREE.Mesh) child.geometry.dispose();
      });
      earAssembly = null;
      hanger = null;
    }
    target.set(0, 0, 0);
    // The head belongs to the model view only: it stays loaded, but it is not in the other views.
    if (head) head.visible = piece.kind === 'earring' && mode === 'three';
    if (flat && mode !== 'three') {
      // A hanging piece away from the head: its own felt backing, cut to the piece's outline, and in
      // the wrapped view the gentle curve the piece takes as it hangs. No rectangle behind it.
      const bend = mode === 'wrap' ? PANEL_BEND : 0;
      backing = buildBacking(bend);
      group.add(backing);
      thread = buildThread(bend);
      group.add(thread);
    } else if (flat && piece.kind === 'earring') {
      // The model view: the head, the ear wire and the drop, all at their real sizes (D-42).
      const assembly = new THREE.Group();
      const lobeX = HEAD_EAR.x * HEAD_SCALE;
      const lobeY = HEAD_EAR.y * HEAD_SCALE;
      const lobeZ = HEAD_EAR.z * HEAD_SCALE;
      // A fish hook through the lobe: the shank goes up through the piercing, the arc lies against
      // the lobe's outer face and curls back over it, and the drop hangs from the eye 13 mm below.
      const hookCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(lobeX + 0.6, lobeY - 13, lobeZ + 0.5),
        new THREE.Vector3(lobeX + 0.6, lobeY - 9, lobeZ + 0.7),
        new THREE.Vector3(lobeX + 0.6, lobeY - 5, lobeZ + 0.7),
        new THREE.Vector3(lobeX + 0.6, lobeY - 1, lobeZ + 0.5),
        new THREE.Vector3(lobeX + 0.9, lobeY + 2.2, lobeZ - 0.4),
        new THREE.Vector3(lobeX + 1.4, lobeY + 4.2, lobeZ - 1.8),
        new THREE.Vector3(lobeX + 1.5, lobeY + 4.6, lobeZ - 3.4),
        new THREE.Vector3(lobeX + 0.8, lobeY + 3.2, lobeZ - 4.4),
      ]);
      const earWire = new THREE.Mesh(
        new THREE.TubeGeometry(hookCurve, 72, 0.55, 8, false),
        metalMaterial,
      );
      assembly.add(earWire);
      const pivot = new THREE.Group();
      pivot.position.set(lobeX, lobeY - 13, lobeZ);
      pivot.rotation.y = Math.PI / 2;
      const swingGroup = new THREE.Group();
      hanger = swingGroup;
      swing = 0;
      swingSpeed = 0;
      swingClock = 0;
      pivot.add(swingGroup);
      assembly.add(pivot);
      loadHead();
      earAssembly = assembly;
      group.add(assembly);
    } else if (flat) {
      // A neck piece whose chart is too short to go round the neck hangs from its chain instead of
      // being wrapped round a neck it cannot reach: the piece itself, its own size, on a chain that
      // leaves the top of the frame (D-45).
      const assembly = new THREE.Group();
      const pivot = new THREE.Group();
      const swingGroup = new THREE.Group();
      hanger = swingGroup;
      swing = 0;
      swingSpeed = 0;
      swingClock = 0;
      pivot.add(swingGroup);
      assembly.add(pivot);
      earAssembly = assembly;
      group.add(assembly);
    } else if (mode !== 'flat') {
      // A band: the surface the knots sit on, strictly behind the bead layer, closed at both ends
      // and in the colour of the body behind it, so nothing dark shows between the beads.
      const bandRadius = Math.max(2, geometry.radius - geometry.knotMm * 0.35);
      body = new THREE.Mesh(
        new THREE.CylinderGeometry(
          bandRadius,
          bandRadius,
          Math.max(2, geometry.width - geometry.knotMm * 0.25),
          96,
          1,
          false,
        ),
        bodyMaterial,
      );
      // The band's axis is vertical, the same axis the knots are placed around; turning the tube
      // on its side showed its cap as a disc behind the band.
      group.add(body);
      if (mode === 'three') {
        const girth = girthOf(doc, piece);
        if (piece.girthMm !== null && girth > 0) {
          const limbRadius = Math.max(1, girth / (2 * Math.PI) - geometry.knotMm * 0.9);
          const limbLength = Math.max(
            geometry.width + 34,
            CONTEXT_MM[piece.kind] * 2.4,
            limbRadius * 1.5,
          );
          limb = new THREE.Mesh(
            new THREE.CylinderGeometry(limbRadius, limbRadius, limbLength, 64, 1, false),
            limbMaterial,
          );
          group.add(limb);
        }
      }
    }

    const count = placements.length;
    knots = new THREE.InstancedMesh(knotGeometry, knotMaterial, Math.max(1, count));
    knots.instanceMatrix.setUsage(THREE.StaticDrawUsage);
    const colours = new Float32Array(Math.max(1, count) * 3);
    for (let index = 0; index < count; index += 1) {
      const placement = placements[index];
      if (ringView) {
        const dot = placement as { x: number; y: number; angle: number };
        position.set(dot.x, dot.y, 0);
        tangent.set(-Math.sin(dot.angle), Math.cos(dot.angle), 0);
        quaternion.setFromUnitVectors(axisZ, tangent);
        scale.set(1, 1, 1);
      } else if (flat) {
        const dot = placement as { x: number; y: number };
        // The lattice is centred on its own middle; hang it from the lobe instead, so row 0 is the
        // top row exactly as it is in the chart and the guide.
        const bend = mode === 'wrap' ? PANEL_BEND : 0;
        const angle = bend > 0 ? dot.x / bend : 0;
        position.set(
          bend > 0 ? bend * Math.sin(angle) : dot.x,
          dot.y - panel.height / 2 - 0.6,
          bend > 0 ? bend * (1 - Math.cos(angle)) : 0,
        );
        // The same rule as the band: the hole follows the thread. On a woven piece the thread runs
        // along the row, so the bead is turned a quarter turn and its hole lies across the piece
        // instead of staring at the camera. On the curved view the row turns with the curve.
        quaternion.setFromAxisAngle(rowAxis, Math.PI / 2 + angle);
        scale.set(1, 1, 1);
      } else {
        const band = placement as { angle: number; y: number };
        const cos = Math.cos(band.angle);
        const sin = Math.sin(band.angle);
        // The bead sits on the band; its hole follows the cord, which runs around the body along the
        // tangent at that point. Pointing the hole at the camera made every bead read as a ring.
        position.set(cos * geometry.radius, band.y, sin * geometry.radius);
        tangent.set(-sin, 0, cos);
        quaternion.setFromUnitVectors(axisZ, tangent);
        scale.set(1, 1, 1);
      }
      matrix.compose(position, quaternion, scale);
      knots.setMatrixAt(index, matrix);
      const entry = doc.palette[placement.colour];
      colour.set(entry?.hex ?? '#cccccc');
      colour.toArray(colours, index * 3);
    }
    if (count === 0) {
      // An InstancedMesh cannot be empty: park its single instance at zero scale.
      matrix.makeScale(0, 0, 0);
      knots.setMatrixAt(0, matrix);
    }
    knots.instanceColor = new THREE.InstancedBufferAttribute(colours, 3);
    knots.instanceMatrix.needsUpdate = true;
    if (flat && hanger) {
      hanger.add(knots);
      // A wire from the hook to the piece's own top row, so a shape with an empty top (a crescent)
      // still reads as attached to the lobe instead of floating under it.
      const highest = panel.placements.reduce((top, dot) => Math.max(top, dot.y), -Infinity);
      const wireLength = Math.max(0.6, panel.height / 2 - highest + 0.6);
      // On the ear the wire only closes the gap to the lobe; on a neck piece the same wire keeps
      // going up out of the frame, so the piece reads as hanging on a chain (D-45).
      const chainUp = piece.kind === 'earring' ? 0 : 34;
      if (chainUp > 0) {
        // A bead chain, not a rod: links the size of the cord's beads, so the piece reads as strung
        // on a necklace instead of pinned to a wire (D-45).
        const linkMm = 1.7;
        const links = Math.ceil((wireLength + chainUp) / linkMm);
        const chain = new THREE.InstancedMesh(
          new THREE.SphereGeometry(0.62, 10, 8),
          metalMaterial,
          links,
        );
        for (let link = 0; link < links; link += 1) {
          matrix.makeTranslation(0, chainUp - link * linkMm, 0);
          chain.setMatrixAt(link, matrix);
        }
        chain.instanceMatrix.needsUpdate = true;
        hanger.add(chain);
      } else {
        const wire = new THREE.Mesh(
          new THREE.CylinderGeometry(0.45, 0.45, wireLength, 8),
          limbMaterial,
        );
        wire.position.y = -wireLength / 2;
        hanger.add(wire);
      }
    } else {
      group.add(knots);
    }
    triangles = count * (knotGeometry.index ? knotGeometry.index.count / 3 : 0);

    // Frame the piece itself, not the body around it: the whole piece has to sit inside the frame
    // the moment the model opens, on any screen, and the maker zooms in from there. The radius comes
    // from the piece's own millimetres, so a 17 cm bracelet and a 36 cm choker are both framed.
    const contextMm = CONTEXT_MM[piece.kind];
    if (flat && mode === 'three' && piece.kind !== 'earring') {
      // The pendant and the chain above it: the piece fills the frame at its own size, and the
      // chain leaves the top edge, the way a necklace looks on a stand.
      const chainUp = 34;
      fitHalfHeight = (panel.height + 8 + chainUp) / 2;
      fitHalfWidth = Math.max(10, panel.width / 2 + 6);
      target.set(0, (chainUp - panel.height - 8) / 2, 0);
    } else if (flat && mode === 'three') {
      // The drop and the lobe it hangs from, at their real sizes; the head is cropped around them.
      // Far enough back that the head reads as a head (chin to crown), not as skin and a neck: the
      // drop is small at this distance, and the zoom button is how the maker gets closer.
      const top = 105;
      const bottom = -50;
      fitHalfHeight = (top - bottom) / 2;
      fitHalfWidth = Math.max(52, panel.width / 2 + 16);
      target.set(HEAD_EAR.x * HEAD_SCALE * 0.7, 15, 0);
    } else if (ringView) {
      const reach =
        Math.max(1, (doc.height * doc.beadMm) / (2 * Math.PI)) + (doc.width * doc.beadMm) / 2;
      fitHalfWidth = reach + 4;
      fitHalfHeight = reach + 4;
      target.set(0, 0, 0);
    } else if (onPlane) {
      // Laid flat, or wrapped on its own curve: the frame is the beads' own extent, not the chart's
      // bounding box, so an empty top row cannot push the piece out of frame.
      const xs = panel.placements.map((dot) => dot.x);
      const ys = panel.placements.map((dot) => dot.y);
      const minX = (xs.length ? Math.min(...xs) : 0) - panel.knotMm;
      const maxX = (xs.length ? Math.max(...xs) : 0) + panel.knotMm;
      const minY = (ys.length ? Math.min(...ys) : 0) - panel.knotMm;
      const maxY = (ys.length ? Math.max(...ys) : 0) + panel.knotMm;
      fitHalfWidth = Math.max(8, (maxX - minX) / 2) + 5;
      fitHalfHeight = Math.max(8, (maxY - minY) / 2) + 5;
      target.set(0, (minY + maxY) / 2 - panel.height / 2 - 0.6, 0);
    } else {
      const girth = girthOf(doc, piece);
      const limbRadius =
        piece.girthMm !== null && girth > 0
          ? Math.max(1, girth / (2 * Math.PI) - geometry.knotMm * 0.9)
          : geometry.radius;
      // The body's own size decides the frame: its radius across and the context span along it.
      fitHalfWidth = Math.max(geometry.radius, mode === 'three' ? limbRadius : 0) + geometry.knotMm;
      fitHalfHeight =
        Math.max(geometry.width, mode === 'three' ? contextMm : 0) / 2 + geometry.knotMm;
    }
    applyCamera();
  };

  rebuild();

  let frame = 0;
  let running = true;
  let last = 0;
  // The performance gate: a real measurement of this device, not an assumption.
  let framesInWindow = 0;
  let windowStart = 0;
  let measuredFps = 0;

  const loop = (time: number): void => {
    if (!running) return;
    frame = requestAnimationFrame(loop);
    if (windowStart === 0) windowStart = time;
    framesInWindow += 1;
    if (time - windowStart >= 1000) {
      measuredFps = (framesInWindow * 1000) / (time - windowStart);
      framesInWindow = 0;
      windowStart = time;
    }
    if (time - last < 1000 / 45) return;
    last = time;
    if (hanger) {
      // A pendulum on the lobe: gravity pulls it straight down, the pivot adds the restoring force,
      // and damping settles it. It only swings when something moved it — a finger or a resize.
      const dt = swingClock === 0 ? 0 : Math.min(0.05, (time - swingClock) / 1000);
      swingClock = time;
      swingSpeed += -swing * 24 * dt - swingSpeed * 2.2 * dt;
      swing += swingSpeed * dt;
      hanger.rotation.x = swing;
    }
    renderer.render(scene, camera);
  };

  const onVisibility = (): void => {
    if (document.hidden) {
      running = false;
      cancelAnimationFrame(frame);
    } else if (!running) {
      running = true;
      frame = requestAnimationFrame(loop);
    }
  };
  document.addEventListener('visibilitychange', onVisibility);
  frame = requestAnimationFrame(loop);

  // One finger turns the piece, two fingers pinch to zoom. Pointer events cover mouse, pen and touch,
  // so the same gestures work on a phone and on a desktop. There is no idle spin: the maker sets the
  // angle, and a piece that drifts on its own cannot be held at the angle they chose.
  const pointers = new Map<number, { x: number; y: number }>();
  let dragging = false;
  let lastX = 0;
  let lastY = 0;
  let pinchSpan = 0;
  const spread = (): number => {
    const [first, second] = [...pointers.values()];
    if (!first || !second) return 0;
    return Math.hypot(first.x - second.x, first.y - second.y);
  };
  const onPointerDown = (event: PointerEvent): void => {
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (pointers.size >= 2) {
      pinchSpan = spread();
      dragging = false;
    } else {
      dragging = true;
      lastX = event.clientX;
      lastY = event.clientY;
    }
    try {
      (event.target as Element).setPointerCapture?.(event.pointerId);
    } catch {
      // A capture is a nicety: without it the drag still tracks, it just stops at the edge.
    }
  };
  const onPointerMove = (event: PointerEvent): void => {
    if (!pointers.has(event.pointerId)) return;
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (pointers.size >= 2) {
      const next = spread();
      if (pinchSpan > 0 && next > 0) {
        view.zoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, (view.zoom * next) / pinchSpan));
        pinchSpan = next;
        applyCamera();
        renderer.render(scene, camera);
      }
      return;
    }
    if (!dragging) return;
    const dx = event.clientX - lastX;
    const dy = event.clientY - lastY;
    lastX = event.clientX;
    lastY = event.clientY;
    if (hanger) {
      // A finger on a hanging piece swings it; the angle buttons and the drag still turn the view.
      swingSpeed += dx * 0.07;
      return;
    }
    view.azimuth -= dx * 0.01;
    view.elevation = Math.min(1.3, Math.max(-1.3, view.elevation + dy * 0.008));
    applyCamera();
    renderer.render(scene, camera);
  };
  const onPointerUp = (event: PointerEvent): void => {
    pointers.delete(event.pointerId);
    if (pointers.size < 2) pinchSpan = 0;
    if (pointers.size === 0) dragging = false;
  };
  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerup', onPointerUp);
  canvas.addEventListener('pointercancel', onPointerUp);
  canvas.style.touchAction = 'none';

  return {
    resize(width: number, height: number): void {
      if (width === 0 || height === 0) return;
      renderer.setSize(width, height, false);
      // `setSize(..., false)` leaves the element's CSS size to its width/height attributes, which
      // are device pixels. On a 2x phone that made the canvas twice the stage, clipped to its
      // top-left quarter: the model looked half off-frame and the page grew wider than the screen.
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      camera.aspect = width / height;
      applyCamera();
      renderer.render(scene, camera);
    },
    fps(): number {
      return measuredFps;
    },
    zoomBy(factor: number): void {
      view.zoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, view.zoom * factor));
      applyCamera();
      renderer.render(scene, camera);
    },
    setView(preset: ViewPreset): void {
      if (preset === 'front') {
        view.azimuth = 0;
        view.elevation = 0.16;
      } else if (preset === 'side') {
        view.azimuth = Math.PI / 2;
        view.elevation = 0.16;
      } else {
        view.azimuth = 0;
        view.elevation = 1.25;
      }
      applyCamera();
      renderer.render(scene, camera);
    },
    setDocument(next: PatternDocument): void {
      if (next === doc) return;
      doc = next;
      rebuild();
      renderer.render(scene, camera);
    },
    setMode(next: ViewMode): void {
      if (next === mode) return;
      mode = next;
      // A flat or wrapped view is looked at face on; the model view keeps the piece's own angle.
      if (next !== 'three') {
        // A hanging piece's wrapped view is looked at from the side, or the curve reads as flat.
        view.azimuth = flat && next === 'wrap' ? 0.5 : 0;
        view.elevation = 0.12;
      } else {
        view.azimuth = flat ? 1.15 : 0;
        view.elevation = flat ? 0.04 : 0.22;
      }
      rebuild();
      renderer.render(scene, camera);
    },
    dispose(): void {
      running = false;
      cancelAnimationFrame(frame);
      document.removeEventListener('visibilitychange', onVisibility);
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('pointercancel', onPointerUp);
      knots?.dispose();
      body?.geometry.dispose();
      backing?.geometry.dispose();
      earAssembly?.traverse((child) => {
        if (child instanceof THREE.Mesh) child.geometry.dispose();
      });
      head?.traverse((child) => {
        if (child instanceof THREE.Mesh) child.geometry.dispose();
      });
      bodyMaterial.dispose();
      threadMaterial.dispose();
      backingMaterial.dispose();
      innerEarMaterial.dispose();
      conchaMaterial.dispose();
      skinMaterial.dispose();
      metalMaterial.dispose();
      knotMaterial.dispose();
      knotGeometry.dispose();
      renderer.dispose();
    },
    stats(): { drawCalls: number; triangles: number; knots: number } {
      return {
        drawCalls: renderer.info.render.calls,
        triangles: Math.round(triangles),
        knots: placementCount,
      };
    },
  };
}
