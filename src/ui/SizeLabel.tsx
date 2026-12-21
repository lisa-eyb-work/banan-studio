import type { NumeralStyle } from '../core/model/document';
import { t } from '../lib/i18n';
import { Num } from './Num';

/**
 * The size of a piece, with a word on each number.
 *
 * In an Arabic line the two numbers swap places on screen: the width sits on the right and the
 * height on the left, so a bare «٧ × ٨» can be read backwards. Naming each number («٧ عرض × ٨ صف»)
 * means the order survives whatever direction the reader takes the line in. Every screen that
 * shows a size uses this one component, so the order is the same everywhere.
 */
export function SizeLabel({
  width,
  height,
  numerals,
}: {
  width: number;
  height: number;
  numerals: NumeralStyle;
}): React.ReactElement {
  return (
    <span className="size-label">
      {t('status.size')}: <Num value={width} numerals={numerals} /> {t('status.width')} ×{' '}
      <Num value={height} numerals={numerals} /> {t('status.height')}
    </span>
  );
}
