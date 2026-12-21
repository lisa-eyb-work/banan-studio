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
  subtotalMinor: number;
  packsNeeded: number;
  packCostMinor: number;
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
  /** Cost computed bead by bead, per R-COST-1/2. */
  totalMinor: number;
  /** Cost computed by whole packs; shown next to the bead total when they differ (R-COST-6). */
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
