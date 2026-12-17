import type { ProductComponent, CalculationTraceStep } from '../types/manufacturing';

export interface FabricCalculationInput {
  component: ProductComponent;
  componentTargetPieces: number;
  piecesPerPack: number;
}

export interface FabricCalculationOutput {
  stripsPerRoll: number | null; // Col AC = AA / AB
  piecesPerStrip: number | null; // Col AF = AD * AE
  piecesPerRoll: number | null; // Col AG = AC * AF (or manual override)
  requiredRollsExact: number | null; // Col AH = TargetPieces / AG
  requiredRollsRounded: number; // Col AI = INT(AH) + 1 (if AH > 0)
  achievablePieces: number; // Col AJ = AI * AG
  achievablePacks: number; // Col AK = AJ / piecesPerPack
  fabricCost: number; // Col AM
  warnings: string[];
  traces: {
    piecesPerRoll: CalculationTraceStep;
    rollsRounded: CalculationTraceStep;
    achievablePieces: CalculationTraceStep;
    fabricCost: CalculationTraceStep;
  };
}

/**
 * Pure Fabric Requirements Engine
 * Strictly preserves Excel rounding:
 *   Col AI = AH > 0 ? Math.floor(AH) + 1 : 0  (Excel INT(AH)+1, NOT CEILING!)
 */
export function calculateFabricRequirements(
  input: FabricCalculationInput
): FabricCalculationOutput {
  const { component, componentTargetPieces, piecesPerPack } = input;
  const warnings: string[] = [];

  const rollLengthM = component.rollLengthM && component.rollLengthM > 0 ? component.rollLengthM : null;
  const patternLengthM =
    component.patternLengthM && component.patternLengthM > 0 ? component.patternLengthM : null;
  const piecesPerMarker =
    component.piecesPerMarker && component.piecesPerMarker > 0 ? component.piecesPerMarker : null;
  const layerMode = component.layerMode === 2 ? 2 : 1;

  // Col AC = AA / AB
  const stripsPerRoll = rollLengthM !== null && patternLengthM !== null ? rollLengthM / patternLengthM : null;
  // Col AF = AD * AE
  const piecesPerStrip = piecesPerMarker !== null ? piecesPerMarker * layerMode : null;

  // Col AG = AC * AF, or manual override if pattern length / marker is missing
  let piecesPerRoll: number | null = null;
  let usedManualPiecesPerRoll = false;
  if (stripsPerRoll !== null && piecesPerStrip !== null) {
    piecesPerRoll = stripsPerRoll * piecesPerStrip;
  } else if (component.manualPiecesPerRoll && component.manualPiecesPerRoll > 0) {
    piecesPerRoll = component.manualPiecesPerRoll;
    usedManualPiecesPerRoll = true;
  }

  if (componentTargetPieces > 0 && (!piecesPerRoll || piecesPerRoll <= 0)) {
    warnings.push(`برای جزء «${component.name}» مشخصات الگو یا ظرفیت طاقه وارد نشده است.`);
  }

  // Col AH = TargetPieces / AG
  const requiredRollsExact =
    componentTargetPieces > 0 && piecesPerRoll && piecesPerRoll > 0
      ? componentTargetPieces / piecesPerRoll
      : componentTargetPieces === 0
      ? 0
      : null;

  // Col AI = IF(AH > 0, INT(AH) + 1, 0)
  // Critical Excel rule: even exact integers (e.g. 48.0 or 16.0) become 49 or 17!
  const requiredRollsRounded =
    requiredRollsExact !== null && requiredRollsExact > 0
      ? Math.floor(requiredRollsExact) + 1
      : 0;

  // Col AJ = AI * AG
  const achievablePieces =
    requiredRollsRounded > 0 && piecesPerRoll && piecesPerRoll > 0
      ? requiredRollsRounded * piecesPerRoll
      : 0;

  // Col AK = AJ / (H * I * J * L)
  const achievablePacks = piecesPerPack > 0 ? achievablePieces / piecesPerPack : 0;

  // Col AM = IF(X == 'کیلو', AI * Z * AL, AI * AA * AL)
  let fabricCost = 0;
  const unitPrice = Math.max(0, Number(component.fabricUnitPrice) || 0);
  if (requiredRollsRounded > 0 && unitPrice > 0) {
    if (component.purchaseUnit === 'کیلو') {
      const weight = Math.max(0, Number(component.rollWeightKg) || 0);
      if (weight <= 0) {
        warnings.push(`وزن طاقه برای پارچه کیلویی «${component.fabricType}» صفر است.`);
      }
      fabricCost = requiredRollsRounded * weight * unitPrice;
    } else {
      const length = Math.max(0, Number(component.rollLengthM) || 0);
      if (length <= 0) {
        warnings.push(`متراژ طاقه برای پارچه متری «${component.fabricType}» صفر است.`);
      }
      fabricCost = requiredRollsRounded * length * unitPrice;
    }
  }

  const isExactInteger =
    requiredRollsExact !== null &&
    requiredRollsExact > 0 &&
    Math.abs(requiredRollsExact - Math.round(requiredRollsExact)) < 1e-9;

  return {
    stripsPerRoll,
    piecesPerStrip,
    piecesPerRoll,
    requiredRollsExact,
    requiredRollsRounded,
    achievablePieces,
    achievablePacks,
    fabricCost,
    warnings,
    traces: {
      piecesPerRoll: {
        stepName: 'ظرفیت قطعه در هر طاقه',
        excelColumn: 'AG',
        excelFormula: usedManualPiecesPerRoll ? 'ورود مستقیم (AG)' : '(AA / AB) × (AD × AE)',
        explanationFa: usedManualPiecesPerRoll
          ? 'به دلیل نبودن قد الگو (AB)، تعداد قطعات هر طاقه به صورت مستقیم مطابق کاربرگ اکسل اعمال شده است.'
          : 'تعداد لت هر طاقه (متراژ طاقه تقسیم بر قد الگو) در تعداد قطعه هر لت (قطعه در پلات × تک‌لا/دولا) ضرب می‌شود.',
        inputs: usedManualPiecesPerRoll
          ? [{ label: 'ظرفیت مستقیم طاقه (AG)', value: piecesPerRoll ?? 0, unit: 'قطعه/طاقه' }]
          : [
              { label: 'متراژ طاقه (AA)', value: rollLengthM ?? 0, unit: 'متر' },
              { label: 'قد الگو (AB)', value: patternLengthM ?? 0, unit: 'متر' },
              { label: 'قطعه در پلات (AD)', value: piecesPerMarker ?? 0, unit: 'قطعه' },
              { label: 'تک‌لا/دولا (AE)', value: layerMode, unit: 'لا' },
            ],
        outputValue: piecesPerRoll,
        outputUnit: 'قطعه/طاقه',
        compatibilityStatus: piecesPerRoll ? 'exact_match' : 'missing_input',
      },
      rollsRounded: {
        stepName: 'تعداد طاقه گردشده مورد نیاز',
        excelColumn: 'AI',
        excelFormula: 'INT(AH) + 1',
        explanationFa:
          'تعداد طاقه دقیق (تیراژ هدف تقسیم بر قطعات هر طاقه) با منطق اکسل INT(AH)+1 به عدد صحیح بالاتر گرد می‌شود.',
        inputs: [
          { label: 'تیراژ هدف جزء', value: componentTargetPieces, unit: 'قطعه' },
          { label: 'قطعات هر طاقه (AG)', value: piecesPerRoll ?? 0, unit: 'قطعه/طاقه' },
          { label: 'تعداد طاقه دقیق (AH)', value: requiredRollsExact ?? 0, unit: 'طاقه' },
        ],
        outputValue: requiredRollsRounded,
        outputUnit: 'طاقه',
        compatibilityStatus: 'exact_match',
        assumptions: isExactInteger
          ? [
              'توجه: مقدار دقیق طاقه عدد صحیح بوده است؛ مطابق فرمول INT(AH)+1 در اکسل یک طاقه مازاد لحاظ شد.',
            ]
          : undefined,
      },
      achievablePieces: {
        stepName: 'تیراژ تولید واقعی متناسب با طاقه',
        excelColumn: 'AJ',
        excelFormula: 'AI × AG',
        explanationFa:
          'تعداد طاقه‌های گردشده خریداری‌شده در ظرفیت قطعه هر طاقه ضرب می‌شود تا تیراژ واقعی قابل تولید مشخص گردد.',
        inputs: [
          { label: 'تعداد طاقه گردشده (AI)', value: requiredRollsRounded, unit: 'طاقه' },
          { label: 'قطعات هر طاقه (AG)', value: piecesPerRoll ?? 0, unit: 'قطعه/طاقه' },
        ],
        outputValue: achievablePieces,
        outputUnit: 'قطعه',
        compatibilityStatus: 'exact_match',
      },
      fabricCost: {
        stepName: 'هزینه کل خرید پارچه',
        excelColumn: 'AM',
        excelFormula:
          component.purchaseUnit === 'کیلو' ? 'AI × Z × AL' : 'AI × AA × AL',
        explanationFa:
          component.purchaseUnit === 'کیلو'
            ? 'برای پارچه‌های کیلویی، تعداد طاقه گردشده در وزن هر طاقه و قیمت هر کیلو ضرب می‌شود.'
            : 'برای پارچه‌های متری، تعداد طاقه گردشده در متراژ هر طاقه و قیمت هر متر ضرب می‌شود.',
        inputs: [
          { label: 'تعداد طاقه گردشده (AI)', value: requiredRollsRounded, unit: 'طاقه' },
          component.purchaseUnit === 'کیلو'
            ? { label: 'وزن طاقه (Z)', value: component.rollWeightKg ?? 0, unit: 'کیلوگرم' }
            : { label: 'متراژ طاقه (AA)', value: component.rollLengthM ?? 0, unit: 'متر' },
          { label: 'قیمت واحد (AL)', value: unitPrice, unit: 'تومان' },
        ],
        outputValue: fabricCost,
        outputUnit: 'تومان',
        compatibilityStatus: 'exact_match',
      },
    },
  };
}
