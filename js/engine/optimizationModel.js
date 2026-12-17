(function (root) {
  'use strict';

  var g = typeof window !== 'undefined' ? window : globalThis;
  var capEngine = (typeof module !== 'undefined' && module.exports) ? require('./capacityEngine.js') : g.MP;

  function generateOptimizationModel(db, scenarioId, calculations) {
    var sewRes = (db.resources || []).find(function (r) { return r.department === 'sewing_internal'; });
    var cutRes = (db.resources || []).find(function (r) { return r.department === 'cutting'; });
    var irnRes = (db.resources || []).find(function (r) { return r.department === 'ironing'; });
    var period = (db.periods || []).find(function (p) {
      return p.id === ((db.preferences && db.preferences.activePeriodId) || 'period-shahrivar');
    }) || (db.periods || [])[0];

    var cutCap = capEngine && capEngine.computeResourceCapacities ? capEngine.computeResourceCapacities(cutRes, period) : { effectiveMonthlyHours: 200 };
    var sewCap = capEngine && capEngine.computeResourceCapacities ? capEngine.computeResourceCapacities(sewRes, period) : { effectiveMonthlyHours: 200 };
    var irnCap = capEngine && capEngine.computeResourceCapacities ? capEngine.computeResourceCapacities(irnRes, period) : { effectiveMonthlyHours: 200 };

    return {
      modelName: 'Apparel_MP_5_6_7_Production_Mix_LP_MIP',
      generatedAt: new Date().toISOString(),
      scenarioId: scenarioId,
      horizon: {
        periodCode: (period && period.code) || 'MP-5-6-7-M6',
        weeks: [1, 2, 3, 4],
      },
      decisionVariables: {
        x_packs: 'Integer pack count per product model p',
        r_rolls: 'Integer rounded fabric rolls per component c (>= exact / piecesPerRoll + 1 when > 0)',
        w_alloc: 'Weekly piece allocation per component c and week w in {1..4}',
        y_ext: 'Binary outsourcing allocation decision per sewing operation and workshop',
      },
      objectiveFunction: {
        sense: 'minimize',
        description: 'Minimize total fabric + accessories + internal/external conversion cost minus priority-weighted demand satisfaction',
        currentEstimatedMaterialCost: calculations.summary.grandTotalMaterialsCost,
        currentTotalConversionAndMaterialCost: calculations.summary.totalConversionAndMaterialCost,
      },
      constraints: {
        cuttingCapacityHours: cutCap.effectiveMonthlyHours,
        internalSewingCapacityHours: sewCap.effectiveMonthlyHours,
        ironingCapacityHours: irnCap.effectiveMonthlyHours,
        weeklyBalance: 'sum_w(w_alloc[c,w]) <= componentTargetPieces[c]',
        externalWorkshopCapacities: (db.workshops || [])
          .filter(function (ws) { return ws.monthlyCapacityPieces; })
          .map(function (ws) {
            return { workshopId: ws.id, name: ws.name, monthlyCapacityPieces: ws.monthlyCapacityPieces };
          }),
      },
      variablesCount: calculations.componentResults.length,
    };
  }

  var api = { generateOptimizationModel: generateOptimizationModel };
  root.MP = root.MP || {};
  Object.assign(root.MP, api);
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
