import { useEffect, useRef, useState, type ReactElement } from 'react';
import { documentStore } from '../../app/document';
import { useDocumentVersion } from '../../app/useDocument';
import { craftOf } from '../../core/model/document';
import { summariseKnots } from '../../core/model/knots';
import { paintBracelet } from '../../render/bracelet-preview';
import { t } from '../../lib/i18n';
import { Num } from '../../ui/Num';

type ViewMode = 'cylinder' | 'flat';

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
      spread: 1.35,
      padding: mode === 'flat' ? 16 : 24,
      background: '#FBF7EE',
      rims: mode === 'cylinder',
      rowLines: false,
    });
  }, [doc, mode, version]);

  return (
    <div className="preview" role="dialog" aria-modal="true" aria-label={t('preview.title')}>
      <div className="preview__card">
        <header className="preview__head">
          <div>
            <h2>{t('preview.title')}</h2>
            <p className="preview__hint">
              {craftOf(doc) === 'knots' ? t('craft.knotsHint') : t('craft.beads')}
            </p>
          </div>
          <button type="button" className="ghost-button" onClick={onClose}>
            {t('common.close')}
          </button>
        </header>

        <div className="preview__stage" ref={hostRef}>
          <canvas ref={canvasRef} />
        </div>

        <div className="preview__controls">
          <button
            type="button"
            className={`chip${mode === 'cylinder' ? ' chip--active' : ''}`}
            onClick={() => setMode('cylinder')}
          >
            {t('preview.wrap')}
          </button>
          <button
            type="button"
            className={`chip${mode === 'flat' ? ' chip--active' : ''}`}
            onClick={() => setMode('flat')}
          >
            {t('preview.flat')}
          </button>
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
