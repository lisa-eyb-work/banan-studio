import type { ReactElement } from 'react';
import { documentStore } from '../../app/document';
import { useDocumentVersion } from '../../app/useDocument';
import { useUi } from '../../app/store';
import { t } from '../../lib/i18n';
import { Num, NumPair } from '../../ui/Num';

/**
 * The phone's colour strip: choosing a colour and drawing a knot is the most repeated action, so
 * it should never cost a trip through a panel. One tap picks the colour and arms the pencil.
 */
export function QuickBar(): ReactElement {
  const version = useDocumentVersion();
  const doc = documentStore.doc;
  const activeColor = useUi((state) => state.activeColor);
  const setActiveColor = useUi((state) => state.setActiveColor);
  const setTool = useUi((state) => state.setTool);
  const status = useUi((state) => state.status);

  return (
    <div className="quickbar" data-version={version}>
      <span className="quickbar__pos">
        {status ? (
          <>
            {t('status.row')} <Num value={status.row + 1} numerals={doc.numerals} /> ·{' '}
            {t('status.col')} <Num value={status.col + 1} numerals={doc.numerals} />
          </>
        ) : (
          <>
            {t('status.size')}:{' '}
            <NumPair left={doc.width} right={doc.height} separator="×" numerals={doc.numerals} />
          </>
        )}
      </span>
      <div className="quickbar__colours" role="group" aria-label={t('palette.active')}>
        {doc.palette.map((entry, index) => (
          <button
            key={entry.id}
            type="button"
            className={`quickbar__chip${index === activeColor ? ' quickbar__chip--active' : ''}`}
            style={{ background: entry.hex }}
            aria-pressed={index === activeColor}
            aria-label={`${entry.name} — ${entry.hex}`}
            onClick={() => {
              setActiveColor(index);
              setTool('pencil');
            }}
          />
        ))}
      </div>
    </div>
  );
}
