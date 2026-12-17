import type { Product, ProductComponent, CalculationTraceStep } from '../types/manufacturing';

export interface ProductionQuantityInput {
  product: Product;
  component: ProductComponent;
  plannedPacks: number;
}

export interface ProductionQuantityOutput {
  piecesPerPack: number;
  plannedProductPieces: number; // Col P or Q
  componentTargetPieces: number; // Target pieces for fabric/capacity of this component
  trace: CalculationTraceStep;
}

/**
 * Pure Production Quantity Engine
 * Preserves Excel formulas:
 *   Col P (Scenario 1) = H * I * J * L * N
 *   Col Q (Scenario 2) = H * I * J * L * O
 * For split-pattern sets (2 components), each component requires plannedProductPieces / H
 * unless legacyFullSetTargetMultiplier is set (Excel row 144-145 historical parity).
 */
export function calculateProductionQuantity(
  input: ProductionQuantityInput
): ProductionQuantityOutput {
  const { product, component, plannedPacks } = input;
  const H = Math.max(0, Number(product.piecesPerProduct) || 0);
  const I = Math.max(0, Number(product.modelCount) || 0);
  const J = Math.max(0, Number(product.sizeCount) || 0);
  const L = Math.max(0, Number(product.colorCount) || 0);
  const N = Math.max(0, Number(plannedPacks) || 0);

  const piecesPerPack = H * I * J * L;
  const plannedProductPieces = piecesPerPack * N;

  let componentTargetPieces = plannedProductPieces;
  const assumptions: string[] = [];

  if (product.hasSplitPattern && H > 1) {
    if (component.legacyFullSetTargetMultiplier) {
      componentTargetPieces = plannedProductPieces;
      assumptions.push(
        'مطابق ردیف ۱۴۴-۱۴۵ فایل مرجع اکسل (کراب دامن بلند کتان)، هدف جزء برابر کل قطعات ست (بدون تقسیم بر ۲) لحاظ شده است.'
      );
    } else {
      componentTargetPieces = plannedProductPieces / H;
      assumptions.push(
        `به دلیل تفکیک الگوی بالا/پایین در ست ${H} تکه، نیاز هر جزء برابر کل قطعات تقسیم بر ${H} محاسبه می‌شود.`
      );
    }
  }

  return {
    piecesPerPack,
    plannedProductPieces,
    componentTargetPieces,
    trace: {
      stepName: 'محاسبه تیراژ برنامه‌ریزی‌شده قطعات',
      excelColumn: 'P / Q',
      excelFormula: 'H × I × J × L × N',
      explanationFa:
        'تعداد قطعات تولیدی یک ماهه از حاصل‌ضرب تعداد قطعات هر محصول (H)، تعداد مدل (I)، تعداد سایز (J)، تعداد رنگ (L) و تعداد پک برنامه‌ریزی‌شده (N) به دست می‌آید.',
      inputs: [
        { label: 'قطعات هر محصول (H)', value: H, unit: 'قطعه' },
        { label: 'تعداد مدل (I)', value: I, unit: 'مدل' },
        { label: 'تعداد سایز (J)', value: J, unit: 'سایز' },
        { label: 'تعداد رنگ (L)', value: L, unit: 'رنگ' },
        { label: 'تعداد پک (N)', value: N, unit: 'پک' },
      ],
      outputValue: componentTargetPieces,
      outputUnit: 'قطعه',
      compatibilityStatus: 'exact_match',
      assumptions: assumptions.length > 0 ? assumptions : undefined,
    },
  };
}
