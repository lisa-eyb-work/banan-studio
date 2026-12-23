import type { PatternDocument } from '../../core/model/document';

/**
 * What a piece is worn on, and which of its two dimensions runs around the body.
 *
 * The pattern's rows run around the wrist on a bracelet (D-11), but a choker is the other way
 * round: its 170 beads across are the length that goes around the neck and its 11 rows are the
 * band's width. The 3D model takes this from the piece, never from one fixed rule, and the size on
 * the model comes from the piece's own girth — a 17 cm bracelet and a 36 cm choker are not the same
 * object at different zooms.
 */
export type PieceKind = 'bracelet' | 'ring' | 'choker' | 'necklace' | 'earring';

/** Which pattern dimension runs around the body. */
export type AroundAxis = 'rows' | 'across';

export interface PieceBody {
  kind: PieceKind;
  labelAr: string;
  around: AroundAxis;
  /** The body's real girth in millimetres, or null for a piece with no band (an earring). */
  girthMm: number | null;
  /** True when the chart is a panel that hangs, not a band that goes round a body. */
  hanging: boolean;
}

/** Real girths: a wrist, a neck, a finger. */
export const GIRTH_MM = { wrist: 170, neck: 360, finger: 58 } as const;

const BODIES: Record<PieceKind, PieceBody> = {
  bracelet: {
    kind: 'bracelet',
    labelAr: 'رسغ',
    around: 'rows',
    girthMm: GIRTH_MM.wrist,
    hanging: false,
  },
  ring: { kind: 'ring', labelAr: 'صباع', around: 'rows', girthMm: GIRTH_MM.finger, hanging: false },
  choker: {
    kind: 'choker',
    labelAr: 'رقبة',
    around: 'across',
    girthMm: GIRTH_MM.neck,
    hanging: false,
  },
  necklace: {
    kind: 'necklace',
    labelAr: 'رقبة',
    around: 'across',
    girthMm: GIRTH_MM.neck,
    hanging: false,
  },
  earring: { kind: 'earring', labelAr: 'ودن', around: 'rows', girthMm: null, hanging: true },
};

/** The kind named in the piece's own name; a name we do not recognise falls back to its shape. */
export function kindOf(doc: PatternDocument): PieceKind {
  const name = doc.name ?? '';
  if (name.includes('تشوكر')) return 'choker';
  if (name.includes('حلق')) return 'earring';
  if (name.includes('خاتم')) return 'ring';
  if (name.includes('سوار') || name.includes('إسورة') || name.includes('اسورة')) return 'bracelet';
  if (name.includes('عقد')) return 'necklace';
  // No name to go on: the longer dimension is the one that goes around the body.
  return doc.height * doc.beadMm >= doc.width * doc.beadMm ? 'bracelet' : 'choker';
}

export function bodyOf(doc: PatternDocument): PieceBody {
  const base = BODIES[kindOf(doc)];
  if (base.girthMm === null) return base;
  // Which dimension runs around the body is decided by the piece's own chart, not by its kind: a
  // choker drawn 170 across wraps across, but a necklace charted 9 across and 26 rows wraps its
  // rows. The axis whose bead length is nearer the body's real girth is the one that goes round,
  // so a chart stored the other way is still shown on the body the right way round (D-45).
  const rowsMm = doc.height * doc.beadMm;
  const acrossMm = doc.width * doc.beadMm;
  const around: AroundAxis =
    Math.abs(rowsMm - base.girthMm) <= Math.abs(acrossMm - base.girthMm) ? 'rows' : 'across';
  const aroundMm = around === 'rows' ? rowsMm : acrossMm;
  // A chart whose around-axis is far shorter than the neck is not a band that goes round it: the
  // 9 x 26 bead pendant panel is 52 mm long and no stretching makes it a collar, so it hangs from
  // the chain instead of being wrapped round a neck it cannot reach (D-45).
  const hanging =
    (base.kind === 'choker' || base.kind === 'necklace') && aroundMm < base.girthMm * 0.75;
  return { ...base, around, hanging };
}

/** The piece's girth in millimetres, measured along its around-axis. */
export function girthOf(doc: PatternDocument, body: PieceBody = bodyOf(doc)): number {
  const beads = body.around === 'rows' ? doc.height : doc.width;
  return beads * doc.beadMm;
}
