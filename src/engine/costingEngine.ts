import type { ComponentCalculationResult, ProductComponent } from '../types/manufacturing';

export interface FabricCostBreakdown {
  wovenCottonLinenCost: number; // کتان + لینن
  singleJerseyCost: number; // پنبه یکرو ساده + طرح دار
  dedicatedRibbingCost: number; // کشبافت اختصاصی (لگ کبریتی)
  fleeceAndSelanikCost: number; // دورس دونخ + دورس خارخورده + دورس سه نخ + سلانیک
  generalRibbing20PercentCost: number; // 0.2 * fleeceAndSelanikCost (AM188)
  totalPrimaryFabricCost: number;
  totalFabricWithRibbing: number;
}

export interface AccessoriesAndPackagingBudget {
  threadZipButtonBudget: number; // 1,000,000,000 (AS187)
  elasticBudget: number; // 1,250,000,000 (AW184)
  sizeLabelBudget: number; // 90,000,000 (AY184)
  cellophaneBudget: number; // 400,000,000 (BN184)
  labelBudget: number; // 60,000,000 (BP184)
  hangTagBudget: number; // 62,000,000 (BR184)
  safetyPinBudget: number; // 10,000,000 (BT184)
  totalAccessoriesAndPackaging: number; // 2,872,000,000 (AM191)
  calculatedThreadMeters: number;
}

export const EXCEL_ACCESSORIES_BUDGET_DEFAULTS: Omit<
  AccessoriesAndPackagingBudget,
  'totalAccessoriesAndPackaging' | 'calculatedThreadMeters'
> = {
  threadZipButtonBudget: 1_000_000_000,
  elasticBudget: 1_250_000_000,
  sizeLabelBudget: 90_000_000,
  cellophaneBudget: 400_000_000,
  labelBudget: 60_000_000,
  hangTagBudget: 62_000_000,
  safetyPinBudget: 10_000_000,
};

export function classifyFabricBucket(
  fabricType: string
): 'cotton' | 'single_jersey' | 'ribbing' | 'fleece_and_residual' {
  const f = (fabricType || '').trim();
  if (f === 'کتان' || f.includes('کتان')) return 'cotton';
  if (f.includes('پنبه یکرو')) return 'single_jersey';
  if (f.includes('کشبافت')) return 'ribbing';
  return 'fleece_and_residual'; // دورس دونخ, دورس خارخورده, دورس سه نخ, سلانیک, و لینن (باقیمانده AM187 در اکسل)
}

/**
 * Pure Costing Engine
 * Preserves exact Excel fabric bucket rollups and the 20% general ribbing rule (AN188 = 0.2).
 */
export function calculateFabricCostBreakdown(
  results: ComponentCalculationResult[],
  componentsById: Map<string, ProductComponent>
): FabricCostBreakdown {
  let wovenCottonLinenCost = 0;
  let singleJerseyCost = 0;
  let dedicatedRibbingCost = 0;
  let fleeceAndSelanikCost = 0;

  for (const res of results) {
    const comp = componentsById.get(res.componentId);
    if (!comp || res.fabricCost <= 0) continue;
    const bucket = classifyFabricBucket(comp.fabricType);
    if (bucket === 'cotton') wovenCottonLinenCost += res.fabricCost;
    else if (bucket === 'single_jersey') singleJerseyCost += res.fabricCost;
    else if (bucket === 'ribbing') dedicatedRibbingCost += res.fabricCost;
    else fleeceAndSelanikCost += res.fabricCost;
  }

  const totalPrimaryFabricCost =
    wovenCottonLinenCost +
    singleJerseyCost +
    dedicatedRibbingCost +
    fleeceAndSelanikCost;

  // Excel cell AM188: 0.2 * مبلغ خرید دورس
  const generalRibbing20PercentCost = fleeceAndSelanikCost * 0.2;
  const totalFabricWithRibbing = totalPrimaryFabricCost + generalRibbing20PercentCost;

  return {
    wovenCottonLinenCost,
    singleJerseyCost,
    dedicatedRibbingCost,
    fleeceAndSelanikCost,
    generalRibbing20PercentCost,
    totalPrimaryFabricCost,
    totalFabricWithRibbing,
  };
}

export function calculateAccessoriesBudgetSummary(
  results: ComponentCalculationResult[],
  scaleFactorToScenario1 = 1
): AccessoriesAndPackagingBudget {
  const calculatedThreadMeters = results.reduce((sum, r) => sum + r.threadTotal, 0);

  // If user scales scenario or edits quantities, scale the lump-sum budget proportionally only if requested;
  // for exact baseline Scenario 1, scaleFactorToScenario1 === 1 yields exact 2,872,000,000.
  const b = EXCEL_ACCESSORIES_BUDGET_DEFAULTS;
  const scale = Math.max(0, scaleFactorToScenario1);
  const threadZipButtonBudget = Math.round(b.threadZipButtonBudget * scale);
  const elasticBudget = Math.round(b.elasticBudget * scale);
  const sizeLabelBudget = Math.round(b.sizeLabelBudget * scale);
  const cellophaneBudget = Math.round(b.cellophaneBudget * scale);
  const labelBudget = Math.round(b.labelBudget * scale);
  const hangTagBudget = Math.round(b.hangTagBudget * scale);
  const safetyPinBudget = Math.round(b.safetyPinBudget * scale);

  const totalAccessoriesAndPackaging =
    threadZipButtonBudget +
    elasticBudget +
    sizeLabelBudget +
    cellophaneBudget +
    labelBudget +
    hangTagBudget +
    safetyPinBudget;

  return {
    threadZipButtonBudget,
    elasticBudget,
    sizeLabelBudget,
    cellophaneBudget,
    labelBudget,
    hangTagBudget,
    safetyPinBudget,
    totalAccessoriesAndPackaging,
    calculatedThreadMeters,
  };
}
