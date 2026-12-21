import { Suspense, lazy, useEffect, useRef, useState, type ReactElement } from 'react';
import { documentStore } from '../../app/document';
import { useDocumentVersion } from '../../app/useDocument';
import { craftOf } from '../../core/model/document';
import { summariseKnots } from '../../core/model/knots';
import { paintBracelet } from '../../render/bracelet-preview';
import { kindOf } from '../../render/three/piece';
import { supportsWebGL2 } from '../../render/three/support';
import { t } from '../../lib/i18n';
import { Num } from '../../ui/Num';

type ViewMode = 'cylinder' | 'flat' | 'three';

/** Its own chunk: nothing in it is downloaded until the maker opens the 3D view. */
const Preview3D = lazy(() =>
  import('./Preview3D').then((module) => ({ default: module.Preview3D })),
);

/**
 * The 3D view is on by default and off only when the build says so or the device has no WebGL2,
 * where the 2D preview is simply what the maker gets (no error, no empty stage). The flag stays
 * for local work; production does not depend on it.
 */
function threeAvailable(): boolean {
  return import.meta.env.VITE_ENABLE_3D !== 'false' && supportsWebGL2();
}

/**
 * The finished piece, live. It repaints from the document on every change, and on a narrow
 * screen it starts flat (a wrapped band would be squeezed) with one button to wrap it.
 */
export function BraceletPreview({ onClose }: { onClose: () => void }): ReactElement {
  const version = useDocumentVersion();
  const doc = documentStore.doc;
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const hostRef = useRef<HTMLDivElement | null>(null);
  // The cylinder now fits itself to both axes, so it is the honest default on every screen;
  // the flat strip stays one tap away as the fallback Ahmed asked for.
  const [mode, setMode] = useState<ViewMode>('cylinder');
  const [slow3d, setSlow3d] = useState(false);
  const kind = kindOf(doc);
  // An earring is not a band: wrapping it into a tube produces a shape that is not the piece, so it
  // keeps the 2D preview until the flat 3D panel exists (D-37).
  const [has3d] = useState(() => threeAvailable() && kindOf(documentStore.doc) !== 'earring');
  const title = t(`preview.title.${kind}` as 'preview.title');
  const worn = t(`preview.worn.${kind}` as 'preview.title');
  const wrap = t(`preview.wrap.${kind}` as 'preview.title');
  const summary = summariseKnots(doc);

  useEffect(() => {
    const canvas = canvasRef.current;
    const host = hostRef.current;
    if (!canvas || !host) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const width = host.clientWidth;
    const height = host.clientHeight;
    if (width === 0 || height === 0) return;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    const context = canvas.getContext('2d');
    if (!context) return;
    context.setTransform(dpr, 0, 0, dpr, 0, 0);
    paintBracelet(context, doc, {
      width,
      height,
      flat: mode === 'flat',
      spread: 0.85,
      padding: mode === 'flat' ? 12 : 12,
      background: '#FBF7EE',
      rims: mode === 'cylinder',
      rowLines: false,
    });
  }, [doc, mode, version]);

  return (
    <div className="preview" role="dialog" aria-modal="true" aria-label={title}>
      <div className="preview__card">
        <header className="preview__head">
          <div>
            <h2>{title}</h2>
            <p className="preview__hint">
              {craftOf(doc) === 'knots' ? t('craft.knotsHint') : t('craft.beads')} · {worn}
            </p>
            {slow3d ? <p className="preview__hint">{t('preview.threeSlow')}</p> : null}
          </div>
          <button type="button" className="ghost-button" onClick={onClose}>
            {t('common.close')}
          </button>
        </header>

        {mode === 'three' && has3d ? (
          <Suspense
            fallback={
              <div className="preview__stage preview__stage--fallback">
                <p>{t('preview.threeLoading')}</p>
              </div>
            }
          >
            <Preview3D
              onSlow={() => {
                setSlow3d(true);
                setMode('cylinder');
              }}
            />
          </Suspense>
        ) : (
          <div className="preview__stage" ref={hostRef}>
            <canvas ref={canvasRef} />
          </div>
        )}

        <div className="preview__controls">
          <button
            type="button"
            className={`chip${mode === 'cylinder' ? ' chip--active' : ''}`}
            onClick={() => setMode('cylinder')}
          >
            {wrap}
          </button>
          <button
            type="button"
            className={`chip${mode === 'flat' ? ' chip--active' : ''}`}
            onClick={() => setMode('flat')}
          >
            {t('preview.flat')}
          </button>
          {has3d ? (
            <button
              type="button"
              className={`chip${mode === 'three' ? ' chip--active' : ''}`}
              onClick={() => setMode('three')}
            >
              {t('preview.three')}
            </button>
          ) : null}
        </div>

        <dl className="preview__facts">
          <div>
            <dt>{t('preview.knots')}</dt>
            <dd>
              <Num value={summary.tied} numerals={doc.numerals} /> ·{' '}
              <Num value={summary.rows} numerals={doc.numerals} /> {t('preview.rows')}
            </dd>
          </div>
          <div>
            <dt>{t('knots.threads')}</dt>
            <dd>
              <Num value={summary.threadsUsed} numerals={doc.numerals} />
            </dd>
          </div>
          <div>
            <dt>{t('knots.colours')}</dt>
            <dd>
              <Num value={summary.coloursInPalette} numerals={doc.numerals} />
            </dd>
          </div>
          <div>
            <dt>{t('preview.done')}</dt>
            <dd>
              <Num value={summary.rowsComplete} numerals={doc.numerals} /> /{' '}
              <Num value={summary.rows} numerals={doc.numerals} />
            </dd>
          </div>
        </dl>
      </div>
    </div>
  );
}
