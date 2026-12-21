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
}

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
  const limbMaterial = new THREE.MeshStandardMaterial({ color: 0xc9ab8c, roughness: 0.85, metalness: 0 });
  // A hanging piece sits on a light, neutral backing: the panel is there to hold the knots, not to be
  // a black slab behind them (the preview should read as a product, not as an editor).
  const panelMaterial = new THREE.MeshStandardMaterial({
    color: 0xfaf5ec,
    roughness: 0.95,
    metalness: 0,
  });

  const knotGeometry = new THREE.TorusGeometry(0.86, 0.52, 8, 14);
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
  const radial = new THREE.Vector3();
  const axisZ = new THREE.Vector3(0, 0, 1);
  const colour = new THREE.Color();
  let triangles = 0;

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

    if (flat) {
      // A hanging piece is a flat panel: a thin backing with the knots laid on it, no limb.
      body = new THREE.Mesh(
        new THREE.BoxGeometry(panel.width + panel.knotMm * 1.2, panel.height + panel.knotMm * 1.2, panel.knotMm * 0.45),
        panelMaterial,
      );
      body.position.set(0, 0, -panel.knotMm * 0.5);
      group.add(body);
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
        const limbLength = Math.max(geometry.width + 34, limbRadius * 1.5);
        limb = new THREE.Mesh(
          new THREE.CylinderGeometry(limbRadius, limbRadius, limbLength, 64, 1, true),
          limbMaterial,
        );
        group.add(limb);
      }
    }

    const placements = flat ? panel.placements : geometry.placements;
    const count = placements.length;
    knots = new THREE.InstancedMesh(knotGeometry, knotMaterial, Math.max(1, count));
    knots.instanceMatrix.setUsage(THREE.StaticDrawUsage);
    const colours = new Float32Array(Math.max(1, count) * 3);
    for (let index = 0; index < count; index += 1) {
      const placement = placements[index];
      if (flat) {
        const dot = placement as { x: number; y: number };
        position.set(dot.x, dot.y, 0);
        quaternion.identity();
        scale.set(1, 1, 0.8);
      } else {
        const band = placement as { angle: number; y: number };
        const cos = Math.cos(band.angle);
        const sin = Math.sin(band.angle);
        radial.set(cos, 0, sin);
        position.set(cos * geometry.radius, band.y, sin * geometry.radius);
        quaternion.setFromUnitVectors(axisZ, radial);
        scale.set(1, 1, 0.62);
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
    group.add(knots);
    triangles = count * (knotGeometry.index ? knotGeometry.index.count / 3 : 0);

    // Frame the piece itself: a 22 mm choker on a 340 mm neck must not shrink to a thread, and a
    // flat earring is framed by its own panel.
    const span = flat
      ? Math.max(panel.width, panel.height) * 1.15
      : Math.max(geometry.width * 2.6, geometry.radius * 1.25);
    if (flat) {
      camera.position.set(0, 0, span * 1.75);
    } else {
      camera.position.set(0, span * 0.45, span * 2.0);
    }
    camera.lookAt(0, 0, 0);
    camera.near = Math.max(0.1, span * 0.02);
    camera.far = span * 20;
    camera.updateProjectionMatrix();
  };

  rebuild();

  const reduceMotion =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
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
    if (idleSpin) group.rotation.y += 0.004;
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

  // Turn the model with a finger. Pointer events cover mouse, pen and touch, so the same drag works
  // on a phone and on a desktop; the idle spin stops while a finger is down so the piece holds still.
  let dragging = false;
  let lastX = 0;
  // A flat piece starts straight on and stays there until a finger turns it: a product shot, not a
  // spinning turntable. A band keeps its slow idle turn.
  let idleSpin = !reduceMotion && !flat;
  const onPointerDown = (event: PointerEvent): void => {
    dragging = true;
    lastX = event.clientX;
    idleSpin = false;
    try {
      (event.target as Element).setPointerCapture?.(event.pointerId);
    } catch {
      // A capture is a nicety: without it the drag still tracks, it just stops at the edge.
    }
  };
  const onPointerMove = (event: PointerEvent): void => {
    if (!dragging) return;
    const dx = event.clientX - lastX;
    lastX = event.clientX;
    group.rotation.y += dx * 0.012;
    renderer.render(scene, camera);
  };
  const onPointerUp = (): void => {
    dragging = false;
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
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.render(scene, camera);
    },
    fps(): number {
      return measuredFps;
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
      bodyMaterial.dispose();
      panelMaterial.dispose();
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
