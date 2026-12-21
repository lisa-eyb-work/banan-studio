import type { PatternDocument } from '../core/model/document';
import { kindOf, type PieceKind } from './three/piece';

/**
 * How one piece type is shown in each of the three views. Every kind declares all three, so a new
 * kind cannot inherit another kind's body by accident: the editor only offers the modes a kind has
 * defined here, and the paint and the 3D scene read the body from this table instead of guessing
 * from the pattern's shape (D-43, docs/presentation.md).
 */
export type ViewMode = 'three' | 'flat' | 'wrap';

/** What the 3D view stands the piece on. */
export type Body3D = 'wrist' | 'neck' | 'finger' | 'head';

/** The piece's own silhouette when it is laid flat. */
export type FlatShape = 'band' | 'ring' | 'crescent';

/** What the wrapped view wraps the pattern around. */
export type WrapBody = 'cylinder' | 'panel';

export interface Presentation {
  kind: PieceKind;
  labelAr: string;
  /** The body under the piece in the 3D view, and its real girth in millimetres. */
  body3d: { body: Body3D; girthMm: number | null; labelAr: string };
  /** The laid-flat view: the piece's own shape, never a rectangle. */
  flat: { shape: FlatShape; labelAr: string };
  /** The wrapped view: the body the pattern goes around, or the piece's own curve. */
  wrap: { body: WrapBody; labelAr: string };
  /** The modes this kind defines. The editor shows no other. */
  modes: ViewMode[];
}

const ALL_MODES: ViewMode[] = ['wrap', 'flat', 'three'];

export const PRESENTATIONS: Record<PieceKind, Presentation> = {
  bracelet: {
    kind: 'bracelet',
    labelAr: 'سوار',
    body3d: { body: 'wrist', girthMm: 170, labelAr: 'رسغ' },
    flat: { shape: 'band', labelAr: 'شريط مستقيم' },
    wrap: { body: 'cylinder', labelAr: 'السوار' },
    modes: ALL_MODES,
  },
  ring: {
    kind: 'ring',
    labelAr: 'خاتم',
    body3d: { body: 'finger', girthMm: 58, labelAr: 'صباع' },
    flat: { shape: 'ring', labelAr: 'حلقة الخاتم' },
    wrap: { body: 'cylinder', labelAr: 'الخاتم' },
    modes: ALL_MODES,
  },
  choker: {
    kind: 'choker',
    labelAr: 'تشوكر',
    body3d: { body: 'neck', girthMm: 360, labelAr: 'رقبة' },
    flat: { shape: 'band', labelAr: 'شريط مستقيم' },
    wrap: { body: 'cylinder', labelAr: 'التشوكر' },
    modes: ALL_MODES,
  },
  necklace: {
    kind: 'necklace',
    labelAr: 'عقد',
    body3d: { body: 'neck', girthMm: 360, labelAr: 'رقبة' },
    flat: { shape: 'band', labelAr: 'شريط مستقيم' },
    wrap: { body: 'cylinder', labelAr: 'العقد' },
    modes: ALL_MODES,
  },
  earring: {
    kind: 'earring',
    labelAr: 'حلق',
    body3d: { body: 'head', girthMm: null, labelAr: 'ودن' },
    flat: { shape: 'crescent', labelAr: 'شكل القطعة' },
    wrap: { body: 'panel', labelAr: 'انحناء القطعة' },
    modes: ALL_MODES,
  },
};

export function presentationOf(doc: PatternDocument): Presentation {
  return PRESENTATIONS[kindOf(doc)];
}

/** True when this piece type has defined the mode; the editor never shows one it has not. */
export function hasMode(presentation: Presentation, mode: ViewMode): boolean {
  return presentation.modes.includes(mode);
}
