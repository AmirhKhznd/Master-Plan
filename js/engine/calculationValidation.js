(function (root) {
  'use strict';

  function validateExcelParity(summary, componentResults, secondarySummary, secondaryResults) {
    var row1 = componentResults.find(function (r) { return r.productId === 'prod-1'; });
    var row33 = componentResults.find(function (r) { return r.productId === 'prod-33'; });

    var acc = summary.accessoriesAndPackagingBudget || {};
    var checks = [
      {
        id: 'planned-pieces',
        label: 'جمع کل تیراژ هدف ماهانه سناریو ۱ (ستون P)',
        excelReference: 'MP 5-6-7!P183',
        excelValue: 77920,
        actualValue: summary.totalPlannedPieces,
        passed: Math.abs(summary.totalPlannedPieces - 77920) < 0.01,
      },
      {
        id: 'achievable-pieces',
        label: 'جمع کل تیراژ واقعی متناسب با طاقه (ستون AJ)',
        excelReference: 'MP 5-6-7!AJ183',
        excelValue: 83076.085,
        actualValue: summary.totalAchievablePieces,
        passed: Math.abs(summary.totalAchievablePieces - 83076.08499762726) < 0.05,
      },
      {
        id: 'primary-fabric-cost',
        label: 'سرمایه خرید پارچه اصلی (AM183)',
        excelReference: 'MP 5-6-7!AM183',
        excelValue: 40418400000,
        actualValue: summary.totalPrimaryFabricCost,
        passed: Math.abs(summary.totalPrimaryFabricCost - 40418400000) < 1,
      },
      {
        id: 'cotton-fabric-cost',
        label: 'مبلغ خرید کتان (AM184)',
        excelReference: 'MP 5-6-7!AM184',
        excelValue: 4813950000,
        actualValue: summary.fabricBreakdown.wovenCottonCost,
        passed: Math.abs((summary.fabricBreakdown.wovenCottonCost || 0) - 4813950000) < 1,
      },
      {
        id: 'single-jersey-cost',
        label: 'مبلغ خرید پنبه یکرو (AM185)',
        excelReference: 'MP 5-6-7!AM185',
        excelValue: 698250000,
        actualValue: summary.fabricBreakdown.singleJerseyCost,
        passed: Math.abs((summary.fabricBreakdown.singleJerseyCost || 0) - 698250000) < 1,
      },
      {
        id: 'dedicated-ribbing-cost',
        label: 'مبلغ خرید کشبافت اختصاصی (AM186)',
        excelReference: 'MP 5-6-7!AM186',
        excelValue: 1796450000,
        actualValue: summary.fabricBreakdown.dedicatedRibbingCost,
        passed: Math.abs((summary.fabricBreakdown.dedicatedRibbingCost || 0) - 1796450000) < 1,
      },
      {
        id: 'fleece-selanik-cost',
        label: 'مبلغ خرید دورس و سلانیک (AM187)',
        excelReference: 'MP 5-6-7!AM187',
        excelValue: 33109750000,
        actualValue: summary.fabricBreakdown.fleeceAndSelanikCost,
        passed: Math.abs((summary.fabricBreakdown.fleeceAndSelanikCost || 0) - 33109750000) < 1,
      },
      {
        id: 'general-ribbing-20',
        label: 'کشبافت عمومی ۲۰٪ (AM188)',
        excelReference: 'MP 5-6-7!AM188',
        excelValue: 6621950000,
        actualValue: summary.fabricBreakdown.generalRibbing20PercentCost,
        passed: Math.abs(summary.fabricBreakdown.generalRibbing20PercentCost - 6621950000) < 1,
      },
      {
        id: 'total-fabric-with-ribbing',
        label: 'جمع کل پارچه با کشبافت عمومی ۲۰٪ (AM189)',
        excelReference: 'MP 5-6-7!AM189',
        excelValue: 47040350000,
        actualValue: summary.fabricBreakdown.totalFabricWithRibbing,
        passed: Math.abs(summary.fabricBreakdown.totalFabricWithRibbing - 47040350000) < 1,
      },
      {
        id: 'accessories-total',
        label: 'ملزومات، خرجکار و بسته‌بندی (AM191)',
        excelReference: 'MP 5-6-7!AM191',
        excelValue: 2872000000,
        actualValue: acc.totalAccessoriesAndPackagingCost || 0,
        passed: Math.abs((acc.totalAccessoriesAndPackagingCost || 0) - 2872000000) < 1,
      },
      {
        id: 'grand-total-materials',
        label: 'کل سرمایه مواد، ملزومات و بسته‌بندی (AM193)',
        excelReference: 'MP 5-6-7!AM193',
        excelValue: 49912350000,
        actualValue: summary.grandTotalMaterialsCost,
        passed: Math.abs(summary.grandTotalMaterialsCost - 49912350000) < 1,
      },
      {
        id: 'row117-cr-cutting-sewing',
        label: 'ظرفیت برش و دوخت داخل ردیف ۱۱۷ (CL=300, EU=5.17)',
        excelReference: 'CM117=4.312 · EU117=5.165',
        excelValue: 5.16548463356974,
        actualValue: row1 && row1.sewingHours !== null ? row1.sewingHours : 0,
        passed: Boolean(
          row1 &&
          row1.cuttingHours !== null &&
          Math.abs(row1.cuttingHours - 4.3120567375886525) < 0.005 &&
          row1.sewingHours !== null &&
          Math.abs(row1.sewingHours - 5.16548463356974) < 0.005
        ),
      },
      {
        id: 'excel-eu184-verified',
        label: 'تطبیق جمع ساعت دوخت تاییدشده اکسل (EU184 بدون فرضیات)',
        excelReference: 'MP 5-6-7!EU184=5.165',
        excelValue: 5.16548463356974,
        actualValue: summary.capacitySummary ? summary.capacitySummary.verifiedSewingHoursRequired : 0,
        passed: Boolean(
          summary.capacitySummary &&
          Math.abs(summary.capacitySummary.verifiedSewingHoursRequired - 5.16548463356974) < 0.01
        ),
      },
      {
        id: 'row33-int-rounding',
        label: 'گرد کردن INT(AH)+1 و مصرف نخ ردیف ۱۱۷',
        excelReference: 'AI162=49 · AQ184=600,000',
        excelValue: 49,
        actualValue: row33 ? row33.requiredRollsRounded : 0,
        passed: Boolean(
          row33 &&
          row33.requiredRollsRounded === 49 &&
          Math.abs((acc.calculatedThreadMeters || 0) - 600000) < 1
        ),
      },
    ];

    if (secondarySummary && Array.isArray(secondaryResults)) {
      var s2PackMatch = componentResults.every(function (r1) {
        var r2 = secondaryResults.find(function (x) { return x.componentId === r1.componentId; });
        return r2 && r2.plannedPacks === r1.plannedPacks + 5;
      });
      checks.push({
        id: 'scenario-2-o-n-plus-5',
        label: 'قانون اشتقاق سناریو ۲ از سناریو ۱ (O = N + 5)',
        excelReference: 'MP 5-6-7!O117:O166 = N+5',
        excelValue: summary.totalPlannedPieces,
        actualValue: secondarySummary.totalPlannedPieces,
        passed: s2PackMatch && secondarySummary.totalPlannedPieces > summary.totalPlannedPieces,
      });
    }

    return checks;
  }

  var api = { validateExcelParity: validateExcelParity };
  root.MP = root.MP || {};
  Object.assign(root.MP, api);
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
