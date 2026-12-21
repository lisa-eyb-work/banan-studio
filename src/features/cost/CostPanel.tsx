import type { ReactElement } from 'react';
import { calculateCost } from '../../core/cost/calculate';
import { Num } from '../../ui/Num';
import { patternSizeMm } from '../../core/model/document';
import { documentStore } from '../../app/document';
import { useDocumentVersion } from '../../app/useDocument';
import { t } from '../../lib/i18n';

export function CostPanel(): ReactElement {
  useDocumentVersion();
  const doc = documentStore.doc;
  const cost = calculateCost(doc);
  const size = patternSizeMm(doc);
  const numerals = doc.numerals;

  return (
    <section className="panel" aria-label={t('cost.title')}>
      <header className="panel__header">
        <h2>{t('cost.title')}</h2>
        <span className="panel__meta">{doc.currency}</span>
      </header>
      <dl className="stats">
        <div className="stat">
          <dt>{t('cost.beads')}</dt>
          <dd>
            <Num value={cost.totalBeads} numerals={numerals} />
          </dd>
        </div>
        <div className="stat">
          <dt>{t('cost.colors')}</dt>
          <dd>
            <Num value={cost.lines.length} numerals={numerals} />
          </dd>
        </div>
        <div className="stat">
          <dt>{t('cost.size')}</dt>
          <dd>
            {(size.widthMm / 10).toFixed(1)} × {(size.heightMm / 10).toFixed(1)} سم
          </dd>
        </div>
      </dl>
      <p className="panel__hint">{t('cost.noPrices')}</p>
      <ul className="cost-lines">
        {cost.lines.map((line) => (
          <li key={line.entry.id} className="cost-line">
            <span className="cost-line__chip" style={{ background: line.entry.hex }} />
            <span className="cost-line__name">{line.entry.name}</span>
            <span className="cost-line__count">
              <Num value={line.chartCount} numerals={numerals} />
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
