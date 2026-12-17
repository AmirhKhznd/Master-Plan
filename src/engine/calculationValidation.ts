import type { ScenarioAggregationResult, ComponentCalculationResult } from '../types/manufacturing';

export interface ParityCheckItem {
  id: string;
  label: string;
  excelReference: string;
  excelValue: number;
  calculatedValue: number;
  tolerance: number;
  passed: boolean;
}

/**
 * Validates Scenario 1 (MP 5-6-7 range A111:FS195) calculated results
 * against exact observed values from the source workbook.
 */
export function validateExcelParity(
  summary: ScenarioAggregationResult,
  componentResults: ComponentCalculationResult[]
): ParityCheckItem[] {
  const row117 = componentResults.find((r) => r.productName === 'سلانیک یقه گرد کوچک');
  const row162 = componentResults.find(
    (r) => r.productName === 'شلوار مدل جدید 2 سایز 75  80  85'
  );

  const checks: Array<Omit<ParityCheckItem, 'passed'>> = [
    {
      id: 'sum-p',
      label: 'جمع کل تیراژ برنامه‌ریزی‌شده (ستون P)',
      excelReference: 'MP 5-6-7!P183',
      excelValue: 77920,
      calculatedValue: summary.totalPlannedPieces,
      tolerance: 0.001,
    },
    {
      id: 'sum-aj',
      label: 'جمع کل تیراژ تولید واقعی (ستون AJ)',
      excelReference: 'MP 5-6-7!AJ183',
      excelValue: 83076.08499762726,
      calculatedValue: summary.totalAchievablePieces,
      tolerance: 0.0001,
    },
    {
      id: 'sum-am',
      label: 'کل سرمایه مورد نیاز خرید پارچه (ستون AM)',
      excelReference: 'MP 5-6-7!AM183',
      excelValue: 40418400000,
      calculatedValue: summary.totalPrimaryFabricCost,
      tolerance: 1,
    },
    {
      id: 'woven-cost',
      label: 'مبلغ خرید کتان (شامل لینن)',
      excelReference: 'MP 5-6-7!AM184',
      excelValue: 4813950000,
      calculatedValue: summary.fabricBreakdown.wovenCottonLinenCost,
      tolerance: 1,
    },
    {
      id: 'fleece-cost',
      label: 'مبلغ خرید دورس و سلانیک',
      excelReference: 'MP 5-6-7!AM187',
      excelValue: 33109750000,
      calculatedValue: summary.fabricBreakdown.fleeceAndSelanikCost,
      tolerance: 1,
    },
    {
      id: 'ribbing-20',
      label: 'مبلغ خرید کشبافت عمومی (۲۰٪ دورس)',
      excelReference: 'MP 5-6-7!AM188',
      excelValue: 6621950000,
      calculatedValue: summary.fabricBreakdown.generalRibbing20PercentCost,
      tolerance: 1,
    },
    {
      id: 'total-fabric',
      label: 'جمع کل پارچه',
      excelReference: 'MP 5-6-7!AM189',
      excelValue: 47040350000,
      calculatedValue: summary.fabricBreakdown.totalFabricWithRibbing,
      tolerance: 1,
    },
    {
      id: 'grand-total',
      label: 'جمع کل مواد و ملزومات',
      excelReference: 'MP 5-6-7!AM193',
      excelValue: 49912350000,
      calculatedValue: summary.grandTotalMaterialsCost,
      tolerance: 1,
    },
    {
      id: 'row162-int-plus-1',
      label: 'آزمون گرد کردن INT(48)+1=49 (شلوار مدل جدید ۲)',
      excelReference: 'MP 5-6-7!AI162',
      excelValue: 49,
      calculatedValue: row162?.requiredRollsRounded ?? 0,
      tolerance: 0,
    },
    {
      id: 'row117-cutting-hrs',
      label: 'ساعت برش ردیف ۱ (سلانیک یقه گرد کوچک)',
      excelReference: 'MP 5-6-7!CM117',
      excelValue: 4.3120567375886525,
      calculatedValue: row117?.cuttingHours ?? 0,
      tolerance: 0.0001,
    },
    {
      id: 'row117-sewing-hrs',
      label: 'ساعت دوخت داخل ردیف ۱ (سلانیک یقه گرد کوچک)',
      excelReference: 'MP 5-6-7!EU117',
      excelValue: 5.16548463356974,
      calculatedValue: row117?.sewingHours ?? 0,
      tolerance: 0.0001,
    },
  ];

  return checks.map((c) => ({
    ...c,
    passed: Math.abs(c.excelValue - c.calculatedValue) <= c.tolerance,
  }));
}
