import { useMemo, useState, type ReactElement } from 'react';
import { documentStore } from '../../app/document';
import { useDocumentVersion } from '../../app/useDocument';
import { RowProgressCommand } from '../../core/commands/progress-commands';
import { firstOpenRow, rowGuide, rowsDone } from '../../core/model/guide';
import { t } from '../../lib/i18n';
import { Num } from '../../ui/Num';

interface GuideScreenProps {
  onClose: () => void;
}

/**
 * The table-side guide: one row at a time, one knot at a time, in the order the hands work. It
 * remembers where the maker stopped, because a bracelet takes more than one sitting.
 */
export function GuideScreen({ onClose }: GuideScreenProps): ReactElement {
  const version = useDocumentVersion();
  const doc = documentStore.doc;
  const [row, setRow] = useState(() => {
    const open = firstOpenRow(documentStore.doc);
    return open === -1 ? 0 : open;
  });
  const [index, setIndex] = useState(0);

  // `version` is the document's revision counter: it changes on every edit, so the guide recomputes.
  const guide = useMemo(() => rowGuide(doc, row), [doc, row, version]); // eslint-disable-line react-hooks/exhaustive-deps
  const done = rowsDone(doc);
  const current = guide.knots[Math.min(index, Math.max(0, guide.knots.length - 1))];

  const goRow = (next: number): void => {
    const clamped = Math.min(Math.max(0, next), Math.max(0, doc.height - 1));
    setRow(clamped);
    setIndex(0);
  };

  const markDone = (): void => {
    documentStore.apply(new RowProgressCommand(row, true));
    goRow(row + 1);
  };

  return (
    <div className="guide" role="dialog" aria-modal="true" aria-label={t('guide.title')}>
      <div className="guide__card" data-version={version}>
        <header className="guide__head">
          <div>
            <h2>{t('guide.title')}</h2>
            <p className="preview__hint">{t('craft.knotsHint')}</p>
          </div>
          <button type="button" className="ghost-button" onClick={onClose}>
            {t('guide.close')}
          </button>
        </header>

        <div className="guide__row">
          <strong className="guide__rowTitle">
            {t('guide.row')} <Num value={row + 1} numerals={doc.numerals} /> {t('guide.of')}{' '}
            <Num value={doc.height} numerals={doc.numerals} />
          </strong>
          <span className="guide__chip">
            {guide.direction === 'ltr' ? t('knots.ltr') : t('knots.rtl')}
          </span>
          <span className="guide__chip">
            {t('guide.threads')} <Num value={guide.threads} numerals={doc.numerals} />
          </span>
          <span className="guide__chip">
            {guide.knots[0]?.kind === 'backward' ? t('knots.backward') : t('knots.forward')}
          </span>
        </div>

        <div className="guide__strip" role="list">
          {guide.knots.map((knot, position) => (
            <button
              key={knot.col}
              type="button"
              role="listitem"
              className={`guide__knot${position === index ? ' guide__knot--current' : ''}${
                knot.colour < 0 ? ' guide__knot--gap' : ''
              }`}
              aria-current={position === index}
              aria-label={`${t('guide.knot')} ${position + 1}`}
              onClick={() => setIndex(position)}
            >
              <span
                className="guide__swatch"
                style={knot.hex ? { background: knot.hex } : undefined}
                aria-hidden="true"
              />
              <span className="guide__knotNum">
                <Num value={position + 1} numerals={doc.numerals} />
              </span>
              {position === 0 ? <span className="guide__start">{t('guide.start')}</span> : null}
              {knot.colourChange ? (
                <span className="guide__change" aria-hidden="true">
                  ↻
                </span>
              ) : null}
            </button>
          ))}
        </div>

        <div className="guide__current">
          <span className="guide__currentNum">
            {t('guide.knot')} <Num value={index + 1} numerals={doc.numerals} /> {t('guide.of')}{' '}
            <Num value={guide.knots.length} numerals={doc.numerals} />
          </span>
          {current?.hex ? (
            <span className="guide__currentColour">
              <span
                className="guide__swatch guide__swatch--large"
                style={{ background: current.hex }}
                aria-hidden="true"
              />
              <strong>{current.name}</strong>
              <span className="guide__code">{current.code}</span>
            </span>
          ) : (
            <span className="guide__currentColour guide__currentColour--gap">{t('guide.gap')}</span>
          )}
          {current?.colourChange ? (
            <span className="guide__changeNote">{t('guide.colourChange')}</span>
          ) : null}
        </div>

        {guide.gaps > 0 ? (
          <p className="guide__note">
            {t('guide.gaps')} <Num value={guide.gaps} numerals={doc.numerals} />
          </p>
        ) : null}

        <div className="guide__actions">
          <button
            type="button"
            className="ghost-button"
            onClick={() => setIndex((value) => Math.max(0, value - 1))}
            disabled={index === 0}
          >
            {t('guide.prev')}
          </button>
          <button
            type="button"
            className="ghost-button"
            onClick={() =>
              setIndex((value) => Math.min(Math.max(0, guide.knots.length - 1), value + 1))
            }
            disabled={index >= guide.knots.length - 1}
          >
            {t('guide.next')}
          </button>
          <button type="button" className="primary-button" onClick={markDone}>
            {t('guide.done')}
          </button>
        </div>

        <div className="guide__progress">
          <div className="guide__bar">
            <span
              className="guide__barFill"
              style={{ width: `${doc.height ? (done / doc.height) * 100 : 0}%` }}
            />
          </div>
          <span className="guide__progressText">
            {t('preview.done')} <Num value={done} numerals={doc.numerals} /> {t('guide.of')}{' '}
            <Num value={doc.height} numerals={doc.numerals} />
          </span>
        </div>
      </div>
    </div>
  );
}
