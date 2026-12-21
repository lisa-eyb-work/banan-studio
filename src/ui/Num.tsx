import { formatInt } from '../core/cost/money';
import type { NumeralStyle } from '../core/model/document';

/**
 * Every number on screen goes through here.
 *
 * Arabic-Indic digits are bidi class AN: inside an RTL paragraph they are ordered as a block,
 * and a sequence of two numbers can come out looking reversed. Isolating the run with
 * `dir="ltr"` and `unicode-bidi: isolate` makes the glyph order explicit, so ٥١ × ٧١ always
 * renders as the two values in that order and never as a mirror of them.
 */
export function Num({
  value,
  numerals,
}: {
  value: number;
  numerals: NumeralStyle;
}): React.ReactElement {
  return (
    <span dir="ltr" style={{ unicodeBidi: 'isolate' }} className="num">
      {formatInt(value, numerals)}
    </span>
  );
}

/** Two values joined by a separator, each isolated separately so neither can flip. */
export function NumPair({
  left,
  right,
  separator,
  numerals,
}: {
  left: number;
  right: number;
  separator: string;
  numerals: NumeralStyle;
}): React.ReactElement {
  return (
    <span className="num-pair">
      <Num value={left} numerals={numerals} />
      <span aria-hidden="true"> {separator} </span>
      <Num value={right} numerals={numerals} />
    </span>
  );
}
