import * as THREE from 'three';
import type { PatternDocument } from '../../core/model/document';
import { bandGeometry, flatGeometry, type BandGeometry, type FlatGeometry } from './band';
import { bodyOf, girthOf, type PieceBody } from './piece';

/**
 * The 3D preview: one instanced knot mesh for the whole band, coloured from the palette, on a
 * simple cylinder body. Loaded on demand (its own chunk), never on the first paint.
 */
export interface Scene3D {
  resize(width: number, height: number): void;
  setDocument(doc: PatternDocument): void;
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

  // The band body: a thin open cylinder the knots sit on, so no light leaks between them.
  const bodyMaterial = new THREE.MeshStandardMaterial({
    color: 0x2e2a26,
    roughness: 0.95,
    metalness: 0,
  });
  let body: THREE.Mesh | null = null;
  let limb: THREE.Mesh | null = null;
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

  // A bead, not a donut and not a gem: a lathe profile that is round across and slightly flat along
  // the cord, with a real hole through it (the profile stops short of the axis at both poles). The
  // lathe's own normals are smooth, so no face reads as a hard triangle; the segment count is picked
  // from the piece's knot count so a 2,414-knot bracelet does not pay for a 145-knot ring's detail.
  // A real 2 mm bead is round: 1.9 mm across the cord and 1.7 mm along it, a ratio of 1.12. An
  // earlier profile was 1.9 by 1.0 (ratio 1.9), which read as a grain of rice rather than a bead.
  const beadProfile = [
    new THREE.Vector2(0.16, -0.85),
    new THREE.Vector2(0.44, -0.79),
    new THREE.Vector2(0.72, -0.62),
    new THREE.Vector2(0.89, -0.36),
    new THREE.Vector2(0.95, 0),
    new THREE.Vector2(0.89, 0.36),
    new THREE.Vector2(0.72, 0.62),
    new THREE.Vector2(0.44, 0.79),
    new THREE.Vector2(0.16, 0.85),
  ];
  const beadSegments = (knotCount: number): number => (knotCount > 1500 ? 12 : 18);
  const buildKnotGeometry = (knotCount: number): THREE.LatheGeometry => {
    const lathe = new THREE.LatheGeometry(beadProfile, beadSegments(knotCount));
    // The lathe turns around +Y; the placement code points a bead's hole along +Z, so turn it once
    // here instead of composing an extra rotation per instance.
    lathe.rotateX(Math.PI / 2);
    return lathe;
  };
  let knotGeometry = buildKnotGeometry(0);
  const knotMaterial = new THREE.MeshStandardMaterial({ roughness: 0.62, metalness: 0.05 });
  let knots: THREE.InstancedMesh | null = null;

  const piece: PieceBody = bodyOf(doc);
  const flat: boolean = piece.kind === 'earring';
  let geometry: BandGeometry = bandGeometry(doc, doc.beadMm, piece.around);
  let panel: FlatGeometry = flatGeometry(doc, doc.beadMm);
  const matrix = new THREE.Matrix4();
  const quaternion = new THREE.Quaternion();
  const scale = new THREE.Vector3();
  const position = new THREE.Vector3();
  const tangent = new THREE.Vector3();
  const axisZ = new THREE.Vector3(0, 0, 1);
  const colour = new THREE.Color();
  let triangles = 0;

  /** Half the model's size in millimetres, per axis: the framing fits both, not a bounding sphere. */
  let fitHalfWidth = 100;
  let fitHalfHeight = 100;
  /** Where the maker is looking from, and how far in. 1 = the whole piece in frame. */
  const view = { azimuth: 0, elevation: 0.22, zoom: 1 };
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
    camera.position.set(
      distance * flatness * Math.sin(view.azimuth),
      distance * Math.sin(view.elevation),
      distance * flatness * Math.cos(view.azimuth),
    );
    camera.lookAt(0, 0, 0);
    camera.near = Math.max(0.5, distance * 0.04);
    camera.far = distance * 3 + fitRadius * 8;
    camera.updateProjectionMatrix();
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
    if (knots) {
      group.remove(knots);
      knots.dispose();
      knots = null;
    }
    const placements = flat ? panel.placements : geometry.placements;
    const wantedSegments = beadSegments(placements.length);
    if (knotGeometry.parameters.segments !== wantedSegments) {
      knotGeometry.dispose();
      knotGeometry = buildKnotGeometry(placements.length);
    }

    if (earAssembly) {
      group.remove(earAssembly);
      earAssembly.traverse((child) => {
        if (child instanceof THREE.Mesh) child.geometry.dispose();
      });
      earAssembly = null;
      hanger = null;
    }
    if (flat) {
      // An ear in millimetres: a 60 mm shell, a darker bowl and a lobe. The piece hangs from the
      // lobe at a real attachment point and swings from it.
      const assembly = new THREE.Group();
      // The ear is a silhouette, not three balls: primitives read as a bean with wings. A bezier
      // outline extruded a few millimetres gives the helix a real edge and the lobe its shape, and
      // the bowl in front of it is what makes it read as an ear and not as a leaf.
      const outline = new THREE.Shape();
      outline.moveTo(0, -34);
      outline.bezierCurveTo(6, -36.5, 10.5, -32, 11.5, -26);
      outline.bezierCurveTo(13.5, -18, 14, -6, 12, 3);
      outline.bezierCurveTo(10.5, 13, 6.5, 20.5, 0, 22);
      outline.bezierCurveTo(-6.5, 23.5, -11, 18, -11, 9);
      outline.bezierCurveTo(-11, 1, -7.5, -5, -5.5, -11);
      outline.bezierCurveTo(-3.5, -19, -4, -27, 0, -34);
      const shell = new THREE.Mesh(
        new THREE.ExtrudeGeometry(outline, {
          depth: 5,
          bevelEnabled: true,
          bevelSize: 2.4,
          bevelThickness: 2.4,
          bevelSegments: 4,
          curveSegments: 16,
        }),
        limbMaterial,
      );
      shell.position.z = -6;
      const bowl = new THREE.Mesh(new THREE.SphereGeometry(1, 26, 20), innerEarMaterial);
      bowl.scale.set(6.6, 11.5, 3.2);
      bowl.position.set(-1.2, -2.5, 1.4);
      const concha = new THREE.Mesh(new THREE.SphereGeometry(1, 22, 16), innerEarMaterial);
      concha.scale.set(3.2, 6.2, 2);
      concha.position.set(-2.4, -7.5, 2.6);
      // The ring the piece is threaded through, at the lobe.
      const hook = new THREE.Mesh(new THREE.TorusGeometry(3.1, 0.55, 8, 24), limbMaterial);
      hook.position.set(0, -33.4, 2.4);
      assembly.add(shell, bowl, concha, hook);
      assembly.rotation.y = -0.28;
      const pivot = new THREE.Group();
      pivot.position.set(0, -35, 2.4);
      hanger = pivot;
      swing = 0;
      swingSpeed = 0;
      swingClock = 0;
      assembly.add(pivot);
      // Centre the ear plus the hanging piece on the origin, so the camera's look-at is the middle of
      // what the maker sees rather than the middle of the ear.
      const top = 29;
      const bottom = -35 - 1.5 - panel.height;
      assembly.position.y = -(top + bottom) / 2;
      earAssembly = assembly;
      group.add(assembly);
    } else {
      const bodyGeometry = new THREE.CylinderGeometry(
        geometry.radius,
        geometry.radius,
        geometry.width + geometry.knotMm * 0.6,
        96,
        1,
        true,
      );
      body = new THREE.Mesh(bodyGeometry, bodyMaterial);
      body.rotation.x = Math.PI / 2;
      group.add(body);

      const girth = girthOf(doc, piece);
      if (piece.girthMm !== null && girth > 0) {
        const limbRadius = Math.max(1, girth / (2 * Math.PI) - geometry.knotMm * 0.9);
        const limbLength = Math.max(
          geometry.width + 34,
          CONTEXT_MM[piece.kind] * 2.4,
          limbRadius * 1.5,
        );
        limb = new THREE.Mesh(
          new THREE.CylinderGeometry(limbRadius, limbRadius, limbLength, 64, 1, true),
          limbMaterial,
        );
        group.add(limb);
      }
    }

    const count = placements.length;
    knots = new THREE.InstancedMesh(knotGeometry, knotMaterial, Math.max(1, count));
    knots.instanceMatrix.setUsage(THREE.StaticDrawUsage);
    const colours = new Float32Array(Math.max(1, count) * 3);
    for (let index = 0; index < count; index += 1) {
      const placement = placements[index];
      if (flat) {
        const dot = placement as { x: number; y: number };
        // The lattice is centred on its own middle; hang it from the lobe instead: the piece's top
        // edge sits 3 mm under the attachment point.
        position.set(dot.x, dot.y - panel.height / 2 - 1.5, 0);
        quaternion.identity();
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
      const wireLength = Math.max(0.6, panel.height / 2 - highest + 1.5);
      const wire = new THREE.Mesh(
        new THREE.CylinderGeometry(0.45, 0.45, wireLength, 8),
        limbMaterial,
      );
      wire.position.y = -wireLength / 2;
      hanger.add(wire);
    } else {
      group.add(knots);
    }
    triangles = count * (knotGeometry.index ? knotGeometry.index.count / 3 : 0);

    // Frame the piece itself, not the body around it: the whole piece has to sit inside the frame
    // the moment the model opens, on any screen, and the maker zooms in from there. The radius comes
    // from the piece's own millimetres, so a 17 cm bracelet and a 36 cm choker are both framed.
    const contextMm = CONTEXT_MM[piece.kind];
    if (flat) {
      // The ear and the piece that hangs from it, together, at their real sizes.
      const top = 29;
      const bottom = -35 - 1.5 - panel.height;
      fitHalfHeight = (top - bottom) / 2;
      fitHalfWidth = Math.max(14, panel.width / 2) + 3;
    } else {
      const girth = girthOf(doc, piece);
      const limbRadius =
        piece.girthMm !== null && girth > 0
          ? Math.max(1, girth / (2 * Math.PI) - geometry.knotMm * 0.9)
          : geometry.radius;
      // The body's own size decides the frame: its radius across and the context span along it.
      fitHalfWidth = Math.max(geometry.radius, limbRadius) + geometry.knotMm;
      fitHalfHeight = Math.max(geometry.width, contextMm) / 2;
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
      hanger.rotation.z = swing;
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
      earAssembly?.traverse((child) => {
        if (child instanceof THREE.Mesh) child.geometry.dispose();
      });
      bodyMaterial.dispose();
      innerEarMaterial.dispose();
      knotMaterial.dispose();
      knotGeometry.dispose();
      renderer.dispose();
    },
    stats(): { drawCalls: number; triangles: number; knots: number } {
      return {
        drawCalls: renderer.info.render.calls,
        triangles: Math.round(triangles),
        knots: geometry.placements.length,
      };
    },
  };
}
