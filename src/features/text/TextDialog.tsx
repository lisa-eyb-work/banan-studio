import { useEffect, useMemo, useRef, useState } from 'react';
import { CellPatchBuilder } from '../../core/commands/cell-commands';
import { EMPTY } from '../../core/model/cells';
import type { PatternDocument } from '../../core/model/document';
import { documentStore } from '../../app/document';
import { useUi } from '../../app/store';
import { assetUrl } from '../../lib/brand';
import { t, tFill } from '../../lib/i18n';
import { useTextEngine } from './useTextEngine';
import type { BinaryMask } from '../../core/text/mask';

const FONTS = [
  { id: 'Cairo', label: 'القاهرة', file: 'fonts/cairo.woff2' },
  { id: 'Amiri', label: 'أميري', file: 'fonts/amiri.woff2' },
  { id: 'Noto Naskh Arabic', label: 'نسخ', file: 'fonts/noto-naskh.woff2' },
  { id: 'IBM Plex Sans Arabic', label: 'بلكس', file: 'fonts/plex-arabic.woff2' },
] as const;

const INK = '#33538C';
const HALO = '#5C77A8';

function ensurePaletteColor(doc: PatternDocument, hex: string): number {
  const existing = doc.palette.findIndex((entry) => entry.hex.toUpperCase() === hex.toUpperCase());
  if (existing >= 0) return existing;
  return -1;
}

export function TextDialog(): React.ReactElement | null {
  const open = useUi((state) => state.textOpen);
  const setTextOpen = useUi((state) => state.setTextOpen);
  const [text, setText] = useState('بنان');
  const [fontId, setFontId] = useState<(typeof FONTS)[number]['id']>('Cairo');
  const [width, setWidth] = useState(41);
  const [threshold, setThreshold] = useState(0.3);
  const [outline, setOutline] = useState(true);
  const engine = useTextEngine();
  const requestText = engine.request;
  const previewRef = useRef<HTMLCanvasElement | null>(null);

  const font = FONTS.find((entry) => entry.id === fontId) ?? FONTS[0];

  useEffect(() => {
    if (!open) return;
    if (text.trim().length === 0) return;
    requestText({
      text,
      family: font.id,
      weight: 900,
      widthBeads: width,
      pxPerBead: 8,
      threshold,
      fontUrl: assetUrl(font.file),
    });
  }, [open, text, font.id, font.file, width, threshold, requestText]);

  const blocked = engine.result?.minWidth != null && engine.result.minWidth > width;

  useEffect(() => {
    const canvas = previewRef.current;
    const result = engine.result;
    if (!canvas || !result) return;
    const cell = Math.max(4, Math.min(14, Math.floor(560 / Math.max(result.width, 1))));
    canvas.width = result.width * cell;
    canvas.height = result.height * cell;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const draw = (mask: BinaryMask, color: string): void => {
      ctx.fillStyle = color;
      for (let row = 0; row < mask.height; row += 1) {
        for (let col = 0; col < mask.width; col += 1) {
          if (mask.data[row * mask.width + col] === 1) {
            ctx.fillRect(col * cell, row * cell, cell - 1, cell - 1);
          }
        }
      }
    };
    if (outline) {
      const halo = new Uint8Array(result.mask.data.length);
      for (let row = 0; row < result.mask.height; row += 1) {
        for (let col = 0; col < result.mask.width; col += 1) {
          if (result.mask.data[row * result.mask.width + col] !== 1) continue;
          for (let dy = -1; dy <= 1; dy += 1) {
            for (let dx = -1; dx <= 1; dx += 1) {
              const y = row + dy;
              const x = col + dx;
              if (y < 0 || x < 0 || y >= result.mask.height || x >= result.mask.width) continue;
              halo[y * result.mask.width + x] = 1;
            }
          }
        }
      }
      draw({ ...result.mask, data: halo }, HALO);
    }
    draw(result.mask, INK);
  }, [engine.result, outline]);

  const summary = useMemo(() => {
    if (!engine.result) return null;
    return { height: engine.result.height, ms: engine.result.ms };
  }, [engine.result]);

  if (!open) return null;

  const convert = (): void => {
    const result = engine.result;
    if (!result || blocked) return;
    const doc = documentStore.doc;
    const builder = new CellPatchBuilder();
    const startCol = Math.floor((doc.width - result.width) / 2);
    const startRow = Math.floor((doc.height - result.height) / 2);
    const newEntries: PatternDocument['palette'] = [];
    if (ensurePaletteColor(doc, INK) < 0) {
      newEntries.push({
        id: `txt-ink-${Date.now()}`,
        code: '',
        name: 'نيلي',
        hex: INK,
        beadTypeId: null,
        symbol: String.fromCharCode(65 + doc.palette.length),
      });
    }
    if (outline && ensurePaletteColor(doc, HALO) < 0) {
      newEntries.push({
        id: `txt-halo-${Date.now()}`,
        code: '',
        name: 'نيلي فاتح',
        hex: HALO,
        beadTypeId: null,
        symbol: String.fromCharCode(65 + doc.palette.length + newEntries.length),
      });
    }

    const placed = (mask: BinaryMask, value: number, onlyEmpty: boolean): void => {
      for (let row = 0; row < mask.height; row += 1) {
        for (let col = 0; col < mask.width; col += 1) {
          if (mask.data[row * mask.width + col] !== 1) continue;
          const targetRow = startRow + row;
          const targetCol = startCol + col;
          if (targetRow < 0 || targetCol < 0 || targetRow >= doc.height || targetCol >= doc.width)
            continue;
          const index = targetRow * doc.width + targetCol;
          if (onlyEmpty && doc.cells[index] !== EMPTY) continue;
          builder.set(doc.cells, index, value);
        }
      }
    };

    const haloMask = new Uint8Array(result.mask.data.length);
    for (let row = 0; row < result.mask.height; row += 1) {
      for (let col = 0; col < result.mask.width; col += 1) {
        if (result.mask.data[row * result.mask.width + col] !== 1) continue;
        for (let dy = -1; dy <= 1; dy += 1) {
          for (let dx = -1; dx <= 1; dx += 1) {
            const y = row + dy;
            const x = col + dx;
            if (y < 0 || x < 0 || y >= result.mask.height || x >= result.mask.width) continue;
            haloMask[y * result.mask.width + x] = 1;
          }
        }
      }
    }

    // Palette entries must exist before cells point at them.
    for (const entry of newEntries) doc.palette.push(entry);
    const inkFinal = ensurePaletteColor(doc, INK);
    const haloFinal = outline ? ensurePaletteColor(doc, HALO) : inkFinal;
    if (outline) placed({ ...result.mask, data: haloMask }, haloFinal, false);
    placed(result.mask, inkFinal, false);
    const command = builder.build('text');
    if (!command.isEmpty) documentStore.apply(command);
    setTextOpen(false);
  };

  return (
    <div className="modal" role="dialog" aria-modal="true" aria-label={t('text.title')}>
      <div className="modal__card modal__card--wide">
        <h2>{t('text.title')}</h2>
        <label className="field">
          <span className="field__label">{t('text.title')}</span>
          <textarea
            className="field__input"
            value={text}
            rows={2}
            maxLength={120}
            onChange={(event) => setText(event.target.value)}
            placeholder={t('text.placeholder')}
          />
        </label>

        <div className="field">
          <span className="field__label">{t('text.font')}</span>
          <div className="chips">
            {FONTS.map((entry) => (
              <button
                key={entry.id}
                type="button"
                className={`chip${entry.id === font.id ? ' chip--active' : ''}`}
                onClick={() => setFontId(entry.id)}
                style={{ fontFamily: `"${entry.id}", serif` }}
              >
                {entry.label}
              </button>
            ))}
          </div>
        </div>

        <div className="field field--row">
          <label className="field__inline">
            <span className="field__label">{t('text.width')}</span>
            <input
              className="field__number"
              type="number"
              min={10}
              max={200}
              value={width}
              onChange={(event) =>
                setWidth(Math.max(10, Math.min(200, Number(event.target.value) || 10)))
              }
            />
          </label>
          <label className="field__inline field__inline--grow">
            <span className="field__label">{t('text.threshold')}</span>
            <input
              type="range"
              min={0.15}
              max={0.65}
              step={0.01}
              value={threshold}
              onChange={(event) => setThreshold(Number(event.target.value))}
            />
          </label>
          <label className="field__inline">
            <span className="field__label">{t('text.outline')}</span>
            <input
              type="checkbox"
              checked={outline}
              onChange={(event) => setOutline(event.target.checked)}
            />
          </label>
        </div>

        <div className="text-preview">
          <canvas ref={previewRef} className="text-preview__canvas" />
          {engine.pending ? (
            <span className="text-preview__status">{t('text.checking')}</span>
          ) : null}
        </div>

        {engine.error ? <p className="guard guard--error">{t('text.workerError')}</p> : null}
        {blocked && engine.result?.minWidth ? (
          <p className="guard">
            {tFill('text.guard', { min: engine.result.minWidth })}{' '}
            <button
              type="button"
              className="ghost-button"
              onClick={() => setWidth(engine.result!.minWidth!)}
            >
              {tFill('text.useWidth', { min: engine.result.minWidth })}
            </button>
          </p>
        ) : null}

        {summary ? (
          <p className="text-preview__meta">
            {t('text.height')}: {summary.height} · {t('text.ms')}: {summary.ms}ms
          </p>
        ) : null}

        <div className="modal__actions">
          <button type="button" className="ghost-button" onClick={() => setTextOpen(false)}>
            {t('common.cancel')}
          </button>
          <button
            type="button"
            className="primary-button"
            onClick={convert}
            disabled={blocked || !engine.result}
          >
            {t('text.convert')}
          </button>
        </div>
      </div>
    </div>
  );
}
