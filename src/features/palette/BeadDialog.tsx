import { useState } from 'react';
import { documentStore } from '../../app/document';
import { useUi } from '../../app/store';
import {
  AddBeadTypeCommand,
  AddPaletteEntryCommand,
  EditPaletteEntryCommand,
  EditBeadTypeCommand,
  RemovePaletteEntryCommand,
  ReplaceColorCommand,
} from '../../core/commands/palette-commands';
import { countByColor } from '../../core/model/cells';
import {
  beadTypeById,
  newId,
  type BeadType,
  type PatternDocument,
  type PriceBasis,
} from '../../core/model/document';
import { DMC, dmcByCode } from '../../data/dmc';
import { createPaletteEntry, duplicateHexGroups, normaliseHex } from '../../core/model/palette';
import { formatMinorAsInput, parseAmountToMinor } from '../../core/cost/money';
import { t, tFill } from '../../lib/i18n';
import { Num } from '../../ui/Num';

const CURRENCIES = ['EGP', 'SAR', 'AED', 'USD', 'EUR', 'KWD', 'QAR', 'JOD'] as const;

export function BeadDialog(): React.ReactElement | null {
  const editing = useUi((state) => state.editingBead);
  if (editing === null) return null;
  return <BeadForm key={editing} editing={editing} doc={documentStore.doc} />;
}

interface BeadFormProps {
  editing: number;
  doc: PatternDocument;
}

function BeadForm({ editing, doc }: BeadFormProps): React.ReactElement {
  const setEditing = useUi((state) => state.setEditingBead);
  const existing = editing >= 0 ? doc.palette[editing] : undefined;
  const [name, setName] = useState(existing?.name ?? '');
  const [code, setCode] = useState(existing?.code ?? '');
  const [hex, setHex] = useState(existing?.hex ?? '#33538C');
  const [beadTypeId, setBeadTypeId] = useState<string | null>(
    existing?.beadTypeId ?? doc.beadTypes[0]?.id ?? null,
  );
  const [typeLabel, setTypeLabel] = useState('');
  const [basis, setBasis] = useState<PriceBasis>('per_pack');
  const [price, setPrice] = useState('');
  const [packSize, setPackSize] = useState('500');
  const [error, setError] = useState<string | null>(null);

  const counts = countByColor(doc.cells, doc.palette.length);
  const inUse = existing ? (counts[editing] ?? 0) : 0;
  const duplicates = duplicateHexGroups(doc.palette);
  const isDuplicate = [...duplicates.keys()].includes(normaliseHex(hex));

  const save = (): void => {
    const trimmedName = name.trim();
    if (trimmedName.length === 0) {
      setError(t('bead.errorName'));
      return;
    }
    let typeId = beadTypeId;
    const priceMinor = price.trim() === '' ? 0 : parseAmountToMinor(price);
    if (priceMinor === null) {
      setError(t('bead.errorPrice'));
      return;
    }
    const pack = Number(packSize);
    if (!Number.isInteger(pack) || pack < 1) {
      setError(t('bead.errorPack'));
      return;
    }

    if (typeLabel.trim().length > 0) {
      const created: BeadType = {
        id: newId('bt'),
        label: typeLabel.trim().slice(0, 200),
        sizeMm: doc.beadMm,
        priceBasis: basis,
        unitPriceMinor: priceMinor,
        packSize: pack,
        currency: doc.currency,
      };
      documentStore.apply(new AddBeadTypeCommand(created));
      typeId = created.id;
    } else if (typeId) {
      const current = beadTypeById(doc, typeId);
      if (current && priceMinor > 0) {
        documentStore.apply(
          new EditBeadTypeCommand(doc.beadTypes.indexOf(current), {
            ...current,
            priceBasis: basis,
            unitPriceMinor: priceMinor,
            packSize: pack,
          }),
        );
      }
    }

    const entry = createPaletteEntry(
      {
        id: existing?.id,
        code: code.trim(),
        name: trimmedName,
        hex,
        beadTypeId: typeId,
        symbol: existing?.symbol,
      },
      editing,
    );
    if (existing) documentStore.apply(new EditPaletteEntryCommand(editing, entry));
    else documentStore.apply(new AddPaletteEntryCommand(entry));
    setEditing(null);
  };

  const remove = (): void => {
    if (!existing || inUse > 0) return;
    documentStore.apply(new RemovePaletteEntryCommand(editing));
    setEditing(null);
  };

  const replace = (): void => {
    if (!existing) return;
    const target = doc.palette.findIndex((entry) => entry.hex === hex && entry.id !== existing.id);
    if (target < 0) {
      setError(t('bead.errorReplace'));
      return;
    }
    documentStore.apply(new ReplaceColorCommand(editing, target));
    setError(null);
  };

  const type = beadTypeById(doc, beadTypeId);

  return (
    <div
      className="modal"
      role="dialog"
      aria-modal="true"
      aria-label={existing ? t('bead.edit') : t('bead.add')}
    >
      <div className="modal__card">
        <h2>{existing ? t('bead.edit') : t('bead.add')}</h2>

        <label className="field">
          <span className="field__label">{t('dmc.pick')}</span>
          <select
            className="field__input"
            value={dmcByCode(code) ? dmcByCode(code)!.code : ''}
            onChange={(event) => {
              const picked = dmcByCode(event.target.value);
              if (!picked) return;
              setCode(picked.code);
              setName(picked.nameAr);
              setHex(picked.hex);
            }}
          >
            <option value="">{t('dmc.none')}</option>
            {DMC.map((colour) => (
              <option key={colour.code} value={colour.code}>
                {`${colour.code} — ${colour.nameAr}`}
              </option>
            ))}
          </select>
          <p className="field__hint">{t('dmc.approx')}</p>
        </label>

        <label className="field">
          <span className="field__label">{t('bead.name')}</span>
          <input
            className="field__input"
            value={name}
            maxLength={200}
            onChange={(event) => setName(event.target.value)}
          />
        </label>

        <div className="field field--row">
          <label className="field__inline field__inline--grow">
            <span className="field__label">{t('bead.code')}</span>
            <input
              className="field__input"
              value={code}
              maxLength={200}
              onChange={(event) => setCode(event.target.value)}
            />
          </label>
          <label className="field__inline">
            <span className="field__label">{t('bead.hex')}</span>
            <span className="colour-field">
              <input
                className="field__input colour-field__text"
                value={hex}
                maxLength={7}
                onChange={(event) => setHex(event.target.value)}
              />
              <input
                type="color"
                className="colour-field__picker"
                value={normaliseHex(hex)}
                onChange={(event) => setHex(event.target.value)}
                aria-label={t('bead.hex')}
              />
            </span>
          </label>
        </div>
        {isDuplicate ? <p className="guard">{t('bead.duplicateHex')}</p> : null}

        <label className="field">
          <span className="field__label">{t('bead.type')}</span>
          <select
            className="field__input"
            value={beadTypeId ?? ''}
            onChange={(event) => setBeadTypeId(event.target.value || null)}
          >
            <option value="">{t('bead.noType')}</option>
            {doc.beadTypes.map((entry) => (
              <option key={entry.id} value={entry.id}>
                {entry.label}
              </option>
            ))}
          </select>
        </label>

        <fieldset className="fieldset">
          <legend>{t('bead.newType')}</legend>
          <label className="field">
            <span className="field__label">{t('bead.typeLabel')}</span>
            <input
              className="field__input"
              value={typeLabel}
              placeholder={type?.label ?? t('bead.typeLabelHint')}
              onChange={(event) => setTypeLabel(event.target.value)}
            />
          </label>
          <div className="field field--row">
            <label className="field__inline">
              <span className="field__label">{t('bead.basis')}</span>
              <select
                className="field__input"
                value={basis}
                onChange={(event) => setBasis(event.target.value as PriceBasis)}
              >
                <option value="per_pack">{t('bead.perPack')}</option>
                <option value="per_bead">{t('bead.perBead')}</option>
              </select>
            </label>
            <label className="field__inline field__inline--grow">
              <span className="field__label">
                {basis === 'per_pack' ? t('bead.packPrice') : t('bead.beadPrice')} ({doc.currency})
              </span>
              <input
                className="field__input"
                inputMode="decimal"
                value={price}
                placeholder={type ? formatMinorAsInput(type.unitPriceMinor) : '0.00'}
                onChange={(event) => setPrice(event.target.value)}
              />
            </label>
            <label className="field__inline">
              <span className="field__label">{t('bead.packSize')}</span>
              <input
                className="field__number"
                inputMode="numeric"
                value={packSize}
                onChange={(event) => setPackSize(event.target.value)}
              />
            </label>
          </div>
          <p className="field__hint">{t('bead.moneyHint')}</p>
        </fieldset>

        {error ? <p className="guard guard--error">{error}</p> : null}

        <div className="modal__actions modal__actions--spread">
          <div className="modal__group">
            {existing ? (
              <>
                <button
                  type="button"
                  className="ghost-button"
                  onClick={remove}
                  disabled={inUse > 0}
                >
                  {t('bead.remove')}
                  {inUse > 0 ? (
                    <>
                      {' '}
                      ({t('status.beads')} <Num value={inUse} numerals={doc.numerals} />)
                    </>
                  ) : null}
                </button>
                <button type="button" className="ghost-button" onClick={replace}>
                  {t('bead.replace')}
                </button>
              </>
            ) : null}
          </div>
          <div className="modal__group">
            <button type="button" className="ghost-button" onClick={() => setEditing(null)}>
              {t('common.cancel')}
            </button>
            <button type="button" className="primary-button" onClick={save}>
              {t('common.save')}
            </button>
          </div>
        </div>
        {inUse > 0 ? <p className="field__hint">{t('bead.inUseHint')}</p> : null}
        <p className="field__hint">{tFill('bead.currencyHint', { currency: doc.currency })}</p>
      </div>
    </div>
  );
}

export { CURRENCIES };
