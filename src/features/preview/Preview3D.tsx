import { useEffect, useRef, useState, type ReactElement } from 'react';
import { documentStore } from '../../app/document';
import { useDocumentVersion } from '../../app/useDocument';
import { t } from '../../lib/i18n';
import { Num } from '../../ui/Num';
import { createBandScene, supportsWebGL2, type Scene3D } from '../../render/three/scene';
import type { ViewMode } from '../../render/presentation';

/**
 * The 3D preview, in its own lazy chunk: nothing here loads until the maker asks for it, so the
 * first paint never pays for WebGL (the rule this phase was given).
 */
/**
 * Below this the 3D preview is not worth the battery, and 2D is the honest answer. Evidence builds
 * set VITE_FPS_GATE=0 to shoot the model on a software renderer; the shipped build keeps 24.
 */
const FPS_GATE = Number(import.meta.env.VITE_FPS_GATE ?? 24);

export function Preview3D({
  mode,
  onSlow,
}: {
  mode: ViewMode;
  onSlow?: (fps: number) => void;
}): ReactElement {
  const version = useDocumentVersion();
  const numerals = documentStore.doc.numerals;
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const hostRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<Scene3D | null>(null);
  const [failed] = useState(() => !supportsWebGL2());
  const onSlowRef = useRef(onSlow);
  useEffect(() => {
    onSlowRef.current = onSlow;
  }, [onSlow]);
  const [stats, setStats] = useState<{
    drawCalls: number;
    triangles: number;
    knots: number;
  } | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const host = hostRef.current;
    if (!canvas || !host) return;
    if (failed) return;
    let scene: Scene3D;
    try {
      scene = createBandScene(canvas, documentStore.doc);
    } catch {
      return;
    }
    sceneRef.current = scene;
    const applySize = (): void => {
      const rect = host.getBoundingClientRect();
      scene.resize(rect.width, rect.height);
    };
    applySize();
    const observer = new ResizeObserver(applySize);
    observer.observe(host);
    const timer = window.setTimeout(() => setStats(scene.stats()), 400);
    // Give the device two seconds of real frames, then decide once. Below the gate the caller drops
    // back to the 2D preview instead of leaving the maker with a stuttering model.
    const gate = window.setTimeout(() => {
      const fps = scene.fps();
      if (fps > 0 && fps < FPS_GATE) onSlowRef.current?.(fps);
    }, 2000);
    return () => {
      window.clearTimeout(timer);
      window.clearTimeout(gate);
      observer.disconnect();
      sceneRef.current = null;
      scene.dispose();
    };
  }, [failed]);

  useEffect(() => {
    sceneRef.current?.setDocument(documentStore.doc);
  }, [version]);

  // The view only swaps the body under the beads; the beads are the same instanced mesh either way.
  useEffect(() => {
    sceneRef.current?.setMode(mode);
    // The bead count and the triangles are the same in every view; the draw calls are not, so the
    // line under the stage is re-read after the view has rendered once.
    const timer = window.setTimeout(() => {
      const scene = sceneRef.current;
      if (scene) setStats(scene.stats());
    }, 120);
    return () => window.clearTimeout(timer);
  }, [mode]);

  if (failed) {
    return (
      <div className="preview__stage preview__stage--fallback">
        <p>{t('preview.threeUnsupported')}</p>
      </div>
    );
  }

  return (
    <>
      <div className="preview__stage preview__stage--3d" ref={hostRef}>
        <canvas ref={canvasRef} />
      </div>
      {/* Two visible zoom buttons next to the angles: a pinch is a gesture, and a gesture with no
          button beside it is invisible on a phone. */}
      <div className="preview__view" role="group" aria-label={t('preview.view')}>
        <button type="button" className="chip" onClick={() => sceneRef.current?.setView('front')}>
          {t('preview.viewFront')}
        </button>
        <button type="button" className="chip" onClick={() => sceneRef.current?.setView('side')}>
          {t('preview.viewSide')}
        </button>
        <button type="button" className="chip" onClick={() => sceneRef.current?.setView('top')}>
          {t('preview.viewTop')}
        </button>
        <button
          type="button"
          className="chip preview__zoom"
          aria-label={t('preview.zoomOut')}
          onClick={() => sceneRef.current?.zoomBy(1 / 1.35)}
        >
          <span aria-hidden="true">−</span>
        </button>
        <button
          type="button"
          className="chip preview__zoom"
          aria-label={t('preview.zoomIn')}
          onClick={() => sceneRef.current?.zoomBy(1.35)}
        >
          <span aria-hidden="true">+</span>
        </button>
      </div>
      {stats ? (
        <p className="preview__stats" aria-live="polite">
          {t('preview.threeStats')}: <Num value={stats.knots} numerals={numerals} />{' '}
          {t('preview.statKnots')} · <Num value={stats.drawCalls} numerals={numerals} />{' '}
          {t('preview.statDraws')} · <Num value={stats.triangles} numerals={numerals} />{' '}
          {t('preview.statTriangles')}
        </p>
      ) : null}
    </>
  );
}
