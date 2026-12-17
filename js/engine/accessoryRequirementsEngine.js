(function (root) {
  'use strict';

  var EXCEL_ACCESSORIES_BUDGET = {
    threadZipButtonBudget: 1000000000, // MP 5-6-7!AS187
    elasticBudget: 1250000000,         // MP 5-6-7!AW184
    sizeLabelBudget: 90000000,         // MP 5-6-7!AY184
    cellophaneBudget: 400000000,       // MP 5-6-7!BN184
    labelBudget: 60000000,             // MP 5-6-7!BP184
    hangTagBudget: 62000000,           // MP 5-6-7!BR184
    safetyPinBudget: 10000000,         // MP 5-6-7!BT184
    totalAccessoriesAndPackagingCost: 2872000000, // MP 5-6-7!AM191
  };

  function calculateComponentBomRequirements(
    bomItems,
    achievablePieces,
    applyWasteAllowance,
    materials,
    plannedTargetPieces
  ) {
    var matMap = new Map((materials || []).map(function (m) { return [m.id, m]; }));
    var threadTotalUnits = 0;
    var plannedThreadUnits = 0;
    var workbookBomCost = 0;
    var extraBomCost = 0;
    var itemsBreakdown = [];
    var plannedQty = plannedTargetPieces != null ? Number(plannedTargetPieces) : Number(achievablePieces);

    for (var i = 0; i < bomItems.length; i++) {
      var item = bomItems[i];
      var wasteFactor = applyWasteAllowance ? 1 + (item.wasteAllowancePercent || 0) / 100 : 1;
      var totalUnits = achievablePieces * (item.consumptionPerPiece || 0) * wasteFactor;
      var plannedUnits = plannedQty * (item.consumptionPerPiece || 0) * wasteFactor;
      var mat = matMap.get(item.materialId);
      var unitCost = item.unitCost != null ? item.unitCost : (mat ? mat.unitCost : 0);
      var lineCost = totalUnits * unitCost;

      if (item.materialId === 'mat-thread' || item.sourceColumn === 'AN:AQ') {
        threadTotalUnits += totalUnits;
        plannedThreadUnits += plannedUnits;
      }

      if (item.sourceColumn) {
        // Items already represented inside AM191 workbook budget
        workbookBomCost += lineCost;
      } else {
        // User-added BOM items beyond the base workbook budget
        extraBomCost += lineCost;
      }

      itemsBreakdown.push({
        bomId: item.id,
        materialId: item.materialId,
        materialName: item.materialName,
        category: item.category,
        unit: item.unit,
        totalUnits: totalUnits,
        unitCost: unitCost,
        lineCost: lineCost,
        isWorkbookBaselineItem: Boolean(item.sourceColumn),
      });
    }

    return {
      threadTotalUnits: threadTotalUnits,
      plannedThreadUnits: plannedThreadUnits,
      workbookBomCost: workbookBomCost,
      extraBomCost: extraBomCost,
      dynamicBomCost: workbookBomCost + extraBomCost,
      itemsBreakdown: itemsBreakdown,
    };
  }

  function calculateFabricAndWorkbookSummary(componentResults, calculatedThreadMeters, dynamicBomTotal) {
    var totalPrimaryFabricCost = 0;
    var wovenCottonLinenCost = 0;
    var wovenCottonCost = 0;
    var linenCost = 0;
    var singleJerseyCost = 0;
    var dedicatedRibbingCost = 0;
    var fleeceAndSelanikPureCost = 0;
    var extraBomCost = 0;

    for (var i = 0; i < componentResults.length; i++) {
      var res = componentResults[i];
      totalPrimaryFabricCost += res.fabricCost;
      extraBomCost += res.extraBomCost || 0;
      var ft = res.fabricType || '';

      if (ft === 'کتان') {
        wovenCottonCost += res.fabricCost;
        wovenCottonLinenCost += res.fabricCost;
      } else if (ft === 'لینن') {
        linenCost += res.fabricCost;
        wovenCottonLinenCost += res.fabricCost;
      } else if (ft.indexOf('پنبه یکرو') !== -1) {
        singleJerseyCost += res.fabricCost;
      } else if (ft === 'کشبافت') {
        dedicatedRibbingCost += res.fabricCost;
      } else if (ft.indexOf('دورس') !== -1 || ft === 'سلانیک') {
        fleeceAndSelanikPureCost += res.fabricCost;
      }
    }

    // Excel MP 5-6-7!AM187 equals totalPrimaryFabricCost minus (AM184+AM185+AM186) so AM188=0.2*AM187=6,621,950,000
    var fleeceAndSelanikCost = Math.max(0, totalPrimaryFabricCost - wovenCottonCost - singleJerseyCost - dedicatedRibbingCost);
    var generalRibbing20PercentCost = fleeceAndSelanikCost * 0.2;
    var totalFabricWithRibbing = totalPrimaryFabricCost + generalRibbing20PercentCost;

    // Workbook AM191 + only user-added extra BOM items (never double-counting AN:AQ workbook thread)
    var referenceTotal = EXCEL_ACCESSORIES_BUDGET.totalAccessoriesAndPackagingCost;
    var totalAccessoriesAndPackagingCost = referenceTotal + extraBomCost;
    var calculatedDynamicBom = Number(dynamicBomTotal) || 0;
    var bomVarianceVsReference = calculatedDynamicBom - referenceTotal;

    var grandTotalMaterialsCost = totalFabricWithRibbing + totalAccessoriesAndPackagingCost;

    return {
      totalPrimaryFabricCost: totalPrimaryFabricCost,
      fabricBreakdown: {
        wovenCottonCost: wovenCottonCost,
        linenCost: linenCost,
        wovenCottonLinenCost: wovenCottonLinenCost,
        singleJerseyCost: singleJerseyCost,
        dedicatedRibbingCost: dedicatedRibbingCost,
        fleeceAndSelanikPureCost: fleeceAndSelanikPureCost,
        fleeceAndSelanikCost: fleeceAndSelanikCost,
        generalRibbing20PercentCost: generalRibbing20PercentCost,
        totalFabricWithRibbing: totalFabricWithRibbing,
      },
      accessoriesAndPackagingBudget: Object.assign({}, EXCEL_ACCESSORIES_BUDGET, {
        calculatedThreadMeters: calculatedThreadMeters,
        referenceWorkbookBudget: referenceTotal,
        calculatedDynamicBomTotal: calculatedDynamicBom,
        bomVarianceVsReference: bomVarianceVsReference,
        extraBomCost: extraBomCost,
        totalAccessoriesAndPackagingCost: totalAccessoriesAndPackagingCost,
      }),
      grandTotalMaterialsCost: grandTotalMaterialsCost,
    };
  }

  var api = {
    EXCEL_ACCESSORIES_BUDGET: EXCEL_ACCESSORIES_BUDGET,
    calculateComponentBomRequirements: calculateComponentBomRequirements,
    calculateFabricAndWorkbookSummary: calculateFabricAndWorkbookSummary,
  };
  root.MP = root.MP || {};
  Object.assign(root.MP, api);
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
