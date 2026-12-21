import { useState } from 'react';
import { calculateCost } from '../../core/cost/calculate';
import { formatMinorAsInput, formatMoney, parseAmountToMinor } from '../../core/cost/money';
import { patternSizeMm } from '../../core/model/document';
import { SettingsCommand } from '../../core/commands/palette-commands';
import { documentStore } from '../../app/document';
import { useDocumentVersion } from '../../app/useDocument';
import { Num } from '../../ui/Num';
import { t } from '../../lib/i18n';

const WASTE_PRESETS = [0, 5, 10, 15] as const;
const CURRENCIES = ['EGP', 'SAR', 'AED', 'USD', 'EUR', 'KWD', 'QAR', 'JOD'] as const;

export function CostPanel(): React.ReactElement {
  useDocumentVersion();
  const doc = documentStore.doc;
  const cost = calculateCost(doc);
  const size = patternSizeMm(doc);
  const numerals = doc.numerals;
  const [extra, setExtra] = useState(formatMinorAsInput(doc.extraCostsMinor));

  const setWaste = (value: number): void => {
    documentStore.apply(new SettingsCommand('waste', { wastePct: value }));
  };

  const setCurrency = (value: string): void => {
    documentStore.apply(new SettingsCommand('currency', { currency: value }));
  };

  const commitExtra = (): void => {
    const minor = parseAmountToMinor(extra);
    if (minor === null) {
      setExtra(formatMinorAsInput(doc.extraCostsMinor));
      return;
    }
    if (minor !== doc.extraCostsMinor) {
      documentStore.apply(new SettingsCommand('extra costs', { extraCostsMinor: minor }));
    }
  };

  return (
    <section className="panel" aria-label={t('cost.title')}>
      <header className="panel__header">
        <h2>{t('cost.title')}</h2>
        <select
          className="field__select field__select--inline"
          value={doc.currency}
          onChange={(event) => setCurrency(event.target.value)}
          aria-label={t('cost.currency')}
        >
          {CURRENCIES.map((code) => (
            <option key={code} value={code}>
              {code}
            </option>
          ))}
        </select>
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
            <Num value={(size.widthMm / 10).toFixed(1)} numerals={numerals} /> ×{' '}
            <Num value={(size.heightMm / 10).toFixed(1)} numerals={numerals} /> {t('cost.cm')}
          </dd>
        </div>
      </dl>

      <div className="cost-total">
        <span>{t('cost.total')}</span>
        <strong>
          {cost.hasPrices
            ? formatMoney(cost.packTotalMinor, cost.currency, numerals)
            : t('cost.noPrices')}
        </strong>
      </div>

      {cost.hasPrices && cost.packTotalMinor !== cost.totalMinor ? (
        <p className="field__hint">
          {t('cost.byBeads')}: {formatMoney(cost.totalMinor, cost.currency, numerals)}
        </p>
      ) : null}

      <div className="field">
        <span className="field__label">{t('cost.waste')}</span>
        <div className="chips chips--tight">
          {WASTE_PRESETS.map((value) => (
            <button
              key={value}
              type="button"
              className={`chip chip--small${doc.wastePct === value ? ' chip--active' : ''}`}
              onClick={() => setWaste(value)}
            >
              {value}%
            </button>
          ))}
        </div>
      </div>

      <label className="field">
        <span className="field__label">
          {t('cost.extra')} ({doc.currency})
        </span>
        <input
          className="field__input"
          inputMode="decimal"
          value={extra}
          onChange={(event) => setExtra(event.target.value)}
          onBlur={commitExtra}
        />
      </label>

      <ul className="cost-lines">
        {cost.lines.map((line) => (
          <li key={line.entry.id} className="cost-line">
            <span className="cost-line__chip" style={{ background: line.entry.hex }} />
            <span className="cost-line__name">
              {line.entry.name}
              <span className="cost-line__meta">
                <Num value={line.chartCount} numerals={numerals} /> ·{' '}
                {line.beadType?.label ?? t('bead.noType')}
              </span>
            </span>
            <span className="cost-line__count">
              {line.unitCostMinor > 0
                ? formatMoney(line.subtotalMinor, cost.currency, numerals)
                : '—'}
            </span>
          </li>
        ))}
      </ul>

      {cost.beadTypes.length > 0 ? (
        <ul className="type-lines">
          {cost.beadTypes.map((type) => (
            <li key={type.beadType.id} className="type-line">
              <span>{type.beadType.label}</span>
              <span>
                <Num value={type.beads} numerals={numerals} /> · {t('cost.packs')}{' '}
                <Num value={type.packsNeeded} numerals={numerals} />
              </span>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
