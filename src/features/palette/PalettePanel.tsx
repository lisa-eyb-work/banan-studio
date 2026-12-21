import { countByColor } from '../../core/model/cells';
import { duplicateHexGroups, needsOutline } from '../../core/model/palette';
import { documentStore } from '../../app/document';
import { useDocumentVersion } from '../../app/useDocument';
import { useUi } from '../../app/store';
import { Num } from '../../ui/Num';
import { t } from '../../lib/i18n';

export function PalettePanel(): React.ReactElement {
  useDocumentVersion();
  const activeColor = useUi((state) => state.activeColor);
  const setActiveColor = useUi((state) => state.setActiveColor);
  const setEditingBead = useUi((state) => state.setEditingBead);
  const doc = documentStore.doc;
  const counts = countByColor(doc.cells, doc.palette.length);
  const duplicates = duplicateHexGroups(doc.palette);
  const numerals = doc.numerals;

  return (
    <section className="panel" aria-label={t('palette.title')}>
      <header className="panel__header">
        <h2>{t('palette.title')}</h2>
        <span className="panel__meta">
          {t('palette.colours')} <Num value={doc.palette.length} numerals={numerals} />
        </span>
      </header>

      <div className="swatches" role="listbox" aria-label={t('palette.title')}>
        {doc.palette.map((entry, index) => {
          const flagged = [...duplicates.keys()].includes(entry.hex.toUpperCase());
          return (
            <div
              key={entry.id}
              className={`swatch${index === activeColor ? ' swatch--active' : ''}`}
            >
              <button
                type="button"
                role="option"
                aria-selected={index === activeColor}
                className="swatch__main"
                onClick={() => setActiveColor(index)}
                title={`${entry.name} — ${entry.hex}`}
              >
                <span
                  className={`swatch__chip${needsOutline(entry.hex) ? ' swatch__chip--outline' : ''}`}
                  style={{ background: entry.hex }}
                />
                <span className="swatch__body">
                  <span className="swatch__name">
                    {entry.name}
                    {flagged ? (
                      <span className="swatch__flag" title={t('bead.duplicateHex')}>
                        !
                      </span>
                    ) : null}
                  </span>
                  <span className="swatch__count">
                    {t('status.beads')} <Num value={counts[index] ?? 0} numerals={numerals} />
                  </span>
                </span>
              </button>
              <button
                type="button"
                className="swatch__edit"
                onClick={() => setEditingBead(index)}
                aria-label={`${t('bead.edit')} ${entry.name}`}
              >
                ⋯
              </button>
            </div>
          );
        })}
      </div>

      {doc.palette.length === 0 ? <p className="panel__hint">{t('palette.empty')}</p> : null}

      <button
        type="button"
        className="primary-button panel__action"
        onClick={() => setEditingBead(-1)}
      >
        {t('palette.add')}
      </button>
    </section>
  );
}
