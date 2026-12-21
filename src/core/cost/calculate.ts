import type { BeadType, PatternDocument, PaletteEntry } from '../model/document';
import { countByColor, countFilled } from '../model/cells';
import { roundHalfUpDiv } from './money';

export interface CostLine {
  paletteIndex: number;
  entry: PaletteEntry;
  beadType: BeadType | undefined;
  /** Beads in the chart (never inflated by waste). */
  chartCount: number;
  /** Beads to buy, after the waste allowance. */
  buyCount: number;
  share: number;
  unitCostMinor: number;
  /** Bead by bead, after waste. */
  subtotalMinor: number;
  packsNeeded: number;
  /** Whole packs, after waste. */
  packCostMinor: number;
  /** The amount this colour contributes to the headline total, in the basis its type is priced. */
  lineCostMinor: number;
  lineBasis: 'per_pack' | 'per_bead' | 'none';
}

export interface BeadTypeCost {
  beadType: BeadType;
  beads: number;
  packsNeeded: number;
  packCostMinor: number;
  beadCostMinor: number;
}

export interface CostSummary {
  totalBeads: number;
  lines: CostLine[];
  beadTypes: BeadTypeCost[];
  hasPrices: boolean;
  currency: string;
  wastePct: number;
  extraMinor: number;
  /** Bead-by-bead estimate, after waste (R-COST-1/2). Not what a shop charges. */
  totalMinor: number;
  /**
   * The headline: what the beads actually cost to buy, i.e. whole packs where a type is priced
   * per pack, plus extra costs. Every colour line and every type line adds up to exactly this.
   */
  packTotalMinor: number;
}

export function beadsWithWaste(count: number, wastePct: number): number {
  if (count <= 0) return 0;
  const pct = Math.max(0, wastePct);
  // ceil(count * (100 + waste) / 100) in integers, so 100 beads + 10% is 110, never 109.99...
  return Math.ceil((count * (100 + pct)) / 100);
}

export function costPerBeadMinor(beadType: BeadType): number {
  if (beadType.unitPriceMinor <= 0) return 0;
  if (beadType.priceBasis === 'per_bead') return beadType.unitPriceMinor;
  return roundHalfUpDiv(beadType.unitPriceMinor, Math.max(1, beadType.packSize));
}

export function packsNeeded(beads: number, packSize: number): number {
  if (beads <= 0) return 0;
  return Math.ceil(beads / Math.max(1, packSize));
}

export function calculateCost(doc: PatternDocument): CostSummary {
  const counts = countByColor(doc.cells, doc.palette.length);
  const totalBeads = countFilled(doc.cells);
  const beadTypeIndex = new Map(doc.beadTypes.map((type) => [type.id, type] as const));
  const lines: CostLine[] = [];
  const perType = new Map<string, BeadTypeCost>();
  let hasPrices = false;

  doc.palette.forEach((entry, index) => {
    const chartCount = counts[index] ?? 0;
    if (chartCount === 0) return;
    const beadType = entry.beadTypeId ? beadTypeIndex.get(entry.beadTypeId) : undefined;
    const buyCount = beadsWithWaste(chartCount, doc.wastePct);
    const unitCostMinor = beadType ? costPerBeadMinor(beadType) : 0;
    const subtotalMinor = unitCostMinor * buyCount;
    const packs =
      beadType && beadType.priceBasis === 'per_pack' ? packsNeeded(buyCount, beadType.packSize) : 0;
    const packCostMinor = beadType ? packs * beadType.unitPriceMinor : 0;
    const pricedPerPack = Boolean(
      beadType && beadType.priceBasis === 'per_pack' && beadType.unitPriceMinor > 0,
    );
    const lineBasis =
      !beadType || beadType.unitPriceMinor <= 0 ? 'none' : pricedPerPack ? 'per_pack' : 'per_bead';
    if (beadType && beadType.unitPriceMinor > 0) hasPrices = true;
    lines.push({
      paletteIndex: index,
      entry,
      beadType,
      chartCount,
      buyCount,
      share: totalBeads === 0 ? 0 : chartCount / totalBeads,
      unitCostMinor,
      subtotalMinor,
      packsNeeded: packs,
      packCostMinor,
      lineCostMinor: pricedPerPack ? packCostMinor : subtotalMinor,
      lineBasis,
    });
    if (beadType) {
      const current = perType.get(beadType.id) ?? {
        beadType,
        beads: 0,
        packsNeeded: 0,
        packCostMinor: 0,
        beadCostMinor: 0,
      };
      current.beads += buyCount;
      current.beadCostMinor += subtotalMinor;
      current.packsNeeded += packs;
      current.packCostMinor += packCostMinor;
      perType.set(beadType.id, current);
    }
  });

  const beadTypes = Array.from(perType.values());
  const extra = Math.max(0, doc.extraCostsMinor);
  const totalMinor = beadTypes.reduce((sum, type) => sum + type.beadCostMinor, 0) + extra;
  const packTotalMinor =
    beadTypes.reduce(
      (sum, type) =>
        sum +
        (type.beadType.priceBasis === 'per_pack' && type.beadType.unitPriceMinor > 0
          ? type.packCostMinor
          : type.beadCostMinor),
      0,
    ) + extra;

  return {
    totalBeads,
    lines,
    beadTypes,
    hasPrices,
    currency: doc.currency,
    wastePct: doc.wastePct,
    extraMinor: extra,
    totalMinor,
    packTotalMinor,
  };
}
