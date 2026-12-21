import { EMPTY } from '../core/model/cells';
import { createDocument, type PatternDocument } from '../core/model/document';
import { parseProjectText } from '../core/io/parse';
import braceletFile from './bracelet-pattern.json';
import earringFile from './earring-leaf.json';
import chokerFile from './choker-medallion.json';
import chevronFile from './banan-earring-chevron.json';
import wideBraceletFile from './banan-bracelet-wide.json';
import necklaceFile from './banan-necklace-pendant.json';
import ringFile from './banan-ring-band.json';
import fringeFile from './banan-bracelet-fringe.json';
import crescentFile from './banan-earring-crescent.json';
import starChokerFile from './banan-choker-star.json';
import waveFile from './banan-bracelet-wave.json';

/**
 * The catalogue the app opens with: a finished piece (coloured) and the same size as an empty
 * template. Every entry is a real project file, parsed through the same import path a user's file
 * takes, so a product can never be something the editor cannot open.
 */
export interface Product {
  id: string;
  nameAr: string;
  nameEn: string;
  /** What the piece is, in the user's terms. */
  kindAr: string;
  stitchAr: string;
  /** The coloured pattern. */
  document: PatternDocument;
}

function load(file: unknown): PatternDocument {
  return parseProjectText(JSON.stringify(file));
}

export const PRODUCTS: Product[] = [
  {
    id: 'banan-bracelet',
    nameAr: 'سوار بنان',
    nameEn: 'Banan bracelet',
    kindAr: 'سوار عُقد',
    stitchAr: 'عُقد (نول مغربي)',
    document: load(braceletFile),
  },
  {
    id: 'banan-earring-leaf',
    nameAr: 'حلق ورقة',
    nameEn: 'Leaf earring',
    kindAr: 'حلق',
    stitchAr: 'غرزة طوب (brick)',
    document: load(earringFile),
  },
  {
    id: 'banan-earring-chevron',
    nameAr: 'حلق شيفرون',
    nameEn: 'Chevron earring',
    kindAr: 'حلق',
    stitchAr: 'غرزة طوب (brick)',
    document: load(chevronFile),
  },
  {
    id: 'banan-bracelet-wide',
    nameAr: 'إسورة عريضة',
    nameEn: 'Wide bracelet',
    kindAr: 'إسورة',
    stitchAr: 'peyote',
    document: load(wideBraceletFile),
  },
  {
    id: 'banan-necklace-pendant',
    nameAr: 'عقد بمعلّقة',
    nameEn: 'Necklace with pendant',
    kindAr: 'عقد',
    stitchAr: 'peyote',
    document: load(necklaceFile),
  },
  {
    id: 'banan-ring-band',
    nameAr: 'خاتم عنابي',
    nameEn: 'Burgundy ring',
    kindAr: 'خاتم',
    stitchAr: 'peyote',
    document: load(ringFile),
  },
  {
    id: 'banan-bracelet-fringe',
    nameAr: 'إسورة بشراشيب',
    nameEn: 'Fringe bracelet',
    kindAr: 'إسورة',
    stitchAr: 'peyote',
    document: load(fringeFile),
  },
  {
    id: 'banan-earring-crescent',
    nameAr: 'حلق هلال',
    nameEn: 'Crescent earring',
    kindAr: 'حلق',
    stitchAr: 'غرزة طوب (brick)',
    document: load(crescentFile),
  },
  {
    id: 'banan-choker-star',
    nameAr: 'تشوكر نجمة',
    nameEn: 'Star choker',
    kindAr: 'تشوكر',
    stitchAr: 'peyote',
    document: load(starChokerFile),
  },
  {
    id: 'banan-bracelet-wave',
    nameAr: 'إسورة موجة',
    nameEn: 'Wave bracelet',
    kindAr: 'إسورة',
    stitchAr: 'peyote',
    document: load(waveFile),
  },
  {
    id: 'banan-choker-medallion',
    nameAr: 'تشوكر عنابي',
    nameEn: 'Burgundy choker',
    kindAr: 'تشوكر',
    stitchAr: 'peyote',
    document: load(chokerFile),
  },
];

/** The same piece with every cell empty: the template the maker colours from scratch. */
export function blankOf(product: Product): PatternDocument {
  const source = product.document;
  const blank = createDocument({
    name: `${product.nameAr} — قالب فاضي`,
    width: source.width,
    height: source.height,
    stitch: source.stitch,
  });
  blank.palette = source.palette.map((entry) => ({ ...entry }));
  blank.cells.fill(EMPTY);
  blank.numerals = source.numerals;
  blank.startSide = source.startSide;
  blank.firstRowAt = source.firstRowAt;
  blank.beadMm = source.beadMm;
  blank.currency = source.currency;
  return blank;
}

export function findProduct(id: string): Product | undefined {
  return PRODUCTS.find((product) => product.id === id);
}
