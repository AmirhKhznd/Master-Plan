import type { BOMItem, CalculationTraceStep } from '../types/manufacturing';

export interface AccessoryCalculationInput {
  bomItems: BOMItem[];
  plannedProductPieces: number;
  applyWasteAllowance: boolean;
}

export interface AccessoryLineResult {
  materialId: string;
  materialName: string;
  category: BOMItem['category'];
  unit: string;
  legacyQty: number;
  withWasteQty: number;
  wastePercent: number;
}

export interface AccessoryCalculationOutput {
  threadPerPiece: number; // Col AP = AN * AO
  threadTotal: number; // Col AQ = AP * P
  accessoryTotals: AccessoryLineResult[];
  trace: CalculationTraceStep;
}

/**
 * Pure Accessory & Packaging MRP Engine
 * Preserves Excel thread formula:
 *   AP = AN * AO (stitchLineCount * threadPerLine)
 *   AQ = AP * P (threadPerPiece * plannedProductPieces)
 * Separates legacy consumption from optional planning waste allowance (default 0%).
 */
export function calculateAccessoryRequirements(
  input: AccessoryCalculationInput
): AccessoryCalculationOutput {
  const { bomItems, plannedProductPieces, applyWasteAllowance } = input;
  const qtyPieces = Math.max(0, Number(plannedProductPieces) || 0);

  let threadPerPiece = 0;
  let threadTotal = 0;

  const accessoryTotals: AccessoryLineResult[] = bomItems.map((item) => {
    let perPiece = Math.max(0, Number(item.consumptionPerPiece) || 0);
    if (
      item.stitchLineCount !== undefined &&
      item.threadPerLine !== undefined &&
      (item.materialId === 'mat-thread' || item.materialName.includes('نخ'))
    ) {
      perPiece = Math.max(0, item.stitchLineCount) * Math.max(0, item.threadPerLine);
      threadPerPiece = perPiece;
    }

    const legacyQty = perPiece * qtyPieces;
    const wastePercent = Math.max(0, Number(item.wasteAllowancePercent) || 0);
    const withWasteQty = applyWasteAllowance
      ? legacyQty * (1 + wastePercent / 100)
      : legacyQty;

    if (item.materialId === 'mat-thread' || item.materialName.includes('نخ')) {
      threadTotal += applyWasteAllowance ? withWasteQty : legacyQty;
    }

    return {
      materialId: item.materialId,
      materialName: item.materialName,
      category: item.category,
      unit: item.unit,
      legacyQty,
      withWasteQty,
      wastePercent,
    };
  });

  return {
    threadPerPiece,
    threadTotal,
    accessoryTotals,
    trace: {
      stepName: 'محاسبه مصرف نخ و ملزومات',
      excelColumn: 'AP / AQ',
      excelFormula: 'AP = AN × AO , AQ = AP × P',
      explanationFa:
        'مصرف نخ هر قطعه از ضرب تعداد خط دوخت (AN) در مصرف نخ هر خط (AO) به دست می‌آید و برای کل ماه در تیراژ تولیدی (P) ضرب می‌شود.',
      inputs: [
        { label: 'مصرف هر قطعه (AP)', value: threadPerPiece, unit: 'واحد' },
        { label: 'تیراژ تولید (P)', value: qtyPieces, unit: 'قطعه' },
      ],
      outputValue: threadTotal,
      outputUnit: 'واحد',
      compatibilityStatus: 'exact_match',
    },
  };
}
