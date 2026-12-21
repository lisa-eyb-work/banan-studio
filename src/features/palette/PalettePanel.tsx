import type { ReactElement } from 'react';
import { countByColor } from '../../core/model/cells';
import { documentStore } from '../../app/document';
import { useDocumentVersion } from '../../app/useDocument';
import { useUi } from '../../app/store';
import { Num } from '../../ui/Num';
import { t } from '../../lib/i18n';

export function PalettePanel(): ReactElement {
  const version = useDocumentVersion();
  const activeColor = useUi((state) => state.activeColor);
  const setActiveColor = useUi((state) => state.setActiveColor);
  const doc = documentStore.doc;
  void version;
  const counts = countByColor(doc.cells, doc.palette.length);
  const numerals = doc.numerals;

  return (
    <section className="panel" aria-label={t('palette.title')}>
      <header className="panel__header">
        <h2>{t('palette.title')}</h2>
        <span className="panel__meta">
          <Num value={doc.palette.length} numerals={numerals} />
        </span>
      </header>
      <div className="swatches" role="listbox" aria-label={t('palette.title')}>
        {doc.palette.map((entry, index) => (
          <button
            key={entry.id}
            type="button"
            role="option"
            aria-selected={index === activeColor}
            className={`swatch${index === activeColor ? ' swatch--active' : ''}`}
            onClick={() => setActiveColor(index)}
            title={`${entry.name} — ${entry.hex}`}
          >
            <span className="swatch__chip" style={{ background: entry.hex }} />
            <span className="swatch__body">
              <span className="swatch__name">{entry.name}</span>
              <span className="swatch__count">
                <Num value={counts[index] ?? 0} numerals={numerals} />
              </span>
            </span>
          </button>
        ))}
      </div>
      {doc.palette.length === 0 ? <p className="panel__hint">{t('palette.empty')}</p> : null}
    </section>
  );
}
