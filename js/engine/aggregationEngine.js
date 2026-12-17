(function (root) {
  'use strict';

  var g = typeof window !== 'undefined' ? window : globalThis;
  var qtyEngine = (typeof module !== 'undefined' && module.exports) ? require('./productionQuantityEngine.js') : g.MP;
  var fabEngine = (typeof module !== 'undefined' && module.exports) ? require('./fabricRequirementsEngine.js') : g.MP;
  var accEngine = (typeof module !== 'undefined' && module.exports) ? require('./accessoryRequirementsEngine.js') : g.MP;
  var capEngine = (typeof module !== 'undefined' && module.exports) ? require('./capacityEngine.js') : g.MP;
  var costEngine = (typeof module !== 'undefined' && module.exports) ? require('./costingEngine.js') : g.MP;
  var procEngine = (typeof module !== 'undefined' && module.exports) ? require('./procurementEngine.js') : g.MP;

  function evaluateWeeklyStatus(weeklyAllocation, targetPieces) {
    var wk = weeklyAllocation || {};
    var totalAllocated = (wk.week1 || 0) + (wk.week2 || 0) + (wk.week3 || 0) + (wk.week4 || 0);
    var delta = totalAllocated - targetPieces;
    if (totalAllocated === 0 && targetPieces > 0) {
      return { totalAllocated: 0, status: 'unallocated', delta: -targetPieces };
    }
    if (delta > 0.5) {
      return { totalAllocated: totalAllocated, status: 'over_allocated', delta: delta };
    }
    if (Math.abs(delta) <= 0.5) {
      return { totalAllocated: totalAllocated, status: 'balanced', delta: 0 };
    }
    return { totalAllocated: totalAllocated, status: 'partial', delta: delta };
  }

  function resolveDerivedScenarioPlans(db, scenarioId) {
    var scenario = (db.scenarios || []).find(function (s) { return s.id === scenarioId; });
    var activePeriodId = (db.preferences && db.preferences.activePeriodId) || (db.periods && db.periods[0] && db.periods[0].id) || 'period-shahrivar';
    var items = (db.planItems || []).filter(function (pi) {
      return pi.scenarioId === scenarioId && pi.isActive !== false && (!pi.periodId || pi.periodId === activePeriodId);
    });

    if (!scenario || scenario.scenarioMode !== 'derived_plus_5' || !scenario.baseScenarioId) {
      return items;
    }

    var offset = Number(scenario.packDeltaOffset != null ? scenario.packDeltaOffset : 5);
    var baseMap = new Map();
    (db.planItems || []).forEach(function (pi) {
      if (pi.scenarioId === scenario.baseScenarioId && pi.isActive !== false) {
        baseMap.set(pi.componentId, pi);
      }
    });

    return items.map(function (pi) {
      var baseItem = baseMap.get(pi.componentId);
      if (!baseItem) return pi;
      var derivedPacks = Math.max(0, (Number(baseItem.plannedPacks) || 0) + offset);
      if (derivedPacks === pi.plannedPacks) return pi;
      return Object.assign({}, pi, { plannedPacks: derivedPacks, derivedFromScenarioId: scenario.baseScenarioId });
    });
  }

  function allocateMonthlyToWeeks(db, scenarioId, method) {
    var calc = calculateScenarioPlan(db, scenarioId);
    var results = calc.componentResults.slice();
    var period = (db.periods || []).find(function (p) {
      return p.id === ((db.preferences && db.preferences.activePeriodId) || 'period-shahrivar');
    }) || (db.periods && db.periods[0]);

    var weeks = period && Array.isArray(period.weeks) && period.weeks.length === 4
      ? period.weeks
      : [
          { weekIndex: 1, workingDays: 6 },
          { weekIndex: 2, workingDays: 6 },
          { weekIndex: 3, workingDays: 6 },
          { weekIndex: 4, workingDays: 7 },
        ];
    var totalDays = weeks.reduce(function (a, w) { return a + (Number(w.workingDays) || 6); }, 0) || 25;
    var chosenMethod = method === 'equal_split' ? 'equal_split' : 'priority_capacity_balanced';

    // Track remaining cutting hour pool per week for balanced priority distribution
    var cutRes = (db.resources || []).find(function (r) { return r.department === 'cutting'; });
    var cutEffRate = capEngine.getEffectiveRateFactor(cutRes) * ((cutRes && cutRes.totalHourlyPieceCapacity) || 300);
    var weeklyCapAvail = weeks.map(function (w) {
      return (Number(w.workingDays) || 6) * ((cutRes && cutRes.shiftHours) || 8) * cutEffRate;
    });
    var weeklyPieceLoad = [0, 0, 0, 0];

    var planMap = new Map();
    results.sort(function (a, b) {
      if (a.priority !== b.priority) return a.priority - b.priority;
      return b.componentTargetPieces - a.componentTargetPieces;
    });

    for (var i = 0; i < results.length; i++) {
      var r = results[i];
      var target = Math.round(r.componentTargetPieces);
      var wAlloc = { week1: 0, week2: 0, week3: 0, week4: 0 };

      if (target > 0) {
        if (chosenMethod === 'equal_split') {
          var q = Math.floor(target / 4);
          wAlloc = { week1: q, week2: q, week3: q, week4: target - q * 3 };
        } else {
          // Priority + remaining capacity + working-day weighted allocation
          var weights = weeks.map(function (w, idx) {
            var remainingRatio = Math.max(0.15, (weeklyCapAvail[idx] - weeklyPieceLoad[idx]) / Math.max(1, weeklyCapAvail[idx]));
            return (Number(w.workingDays) || 6) * remainingRatio;
          });
          var wSum = weights.reduce(function (a, b) { return a + b; }, 0) || totalDays;
          var w1 = Math.round(target * (weights[0] / wSum));
          var w2 = Math.round(target * (weights[1] / wSum));
          var w3 = Math.round(target * (weights[2] / wSum));
          var w4 = Math.max(0, target - (w1 + w2 + w3));
          wAlloc = { week1: w1, week2: w2, week3: w3, week4: w4 };
          weeklyPieceLoad[0] += w1;
          weeklyPieceLoad[1] += w2;
          weeklyPieceLoad[2] += w3;
          weeklyPieceLoad[3] += w4;
        }
      }
      planMap.set(r.planItemId, wAlloc);
    }

    return {
      method: chosenMethod,
      allocationsByPlanId: planMap,
    };
  }

  function calculateScenarioPlan(db, scenarioId) {
    var activePeriodId = (db.preferences && db.preferences.activePeriodId) || (db.periods && db.periods[0] && db.periods[0].id) || 'period-shahrivar';
    var period = (db.periods || []).find(function (p) { return p.id === activePeriodId; }) || (db.periods || [])[0];
    var weeks = period && Array.isArray(period.weeks) && period.weeks.length > 0
      ? period.weeks
      : [
          { weekIndex: 1, label: 'هفته ۱', workingDays: 6 },
          { weekIndex: 2, label: 'هفته ۲', workingDays: 6 },
          { weekIndex: 3, label: 'هفته ۳', workingDays: 6 },
          { weekIndex: 4, label: 'هفته ۴', workingDays: 7 },
        ];
    var totalWorkingDays = weeks.reduce(function (acc, w) { return acc + (Number(w.workingDays) || 6); }, 0) || 25;

    var productMap = new Map((db.products || []).map(function (p) { return [p.id, p]; }));
    var componentMap = new Map((db.components || []).map(function (c) { return [c.id, c]; }));

    var bomByComp = new Map();
    for (var bi = 0; bi < (db.bomItems || []).length; bi++) {
      var bItem = db.bomItems[bi];
      var list = bomByComp.get(bItem.componentId) || [];
      list.push(bItem);
      bomByComp.set(bItem.componentId, list);
    }

    // Index executions (CJ single source of truth) by componentId + periodId + weekIndex
    var includeDemoExec = db.preferences ? db.preferences.showDemoOperationalData !== false : true;
    var execByComp = new Map();
    for (var ei = 0; ei < (db.executions || []).length; ei++) {
      var ex = db.executions[ei];
      if (!includeDemoExec && ex.isDemo) continue;
      if (ex.periodId && ex.periodId !== activePeriodId) continue;
      var cBucket = execByComp.get(ex.componentId) || { totalProduced: 0, totalRejected: 0, totalRework: 0, byWeek: { 1: 0, 2: 0, 3: 0, 4: 0 }, count: 0 };
      cBucket.totalProduced += Number(ex.producedQty || 0);
      cBucket.totalRejected += Number(ex.rejectedQty || 0);
      cBucket.totalRework += Number(ex.reworkQty || 0);
      cBucket.count += 1;
      var wIdx = Number(ex.weekIndex);
      if (wIdx >= 1 && wIdx <= 4) {
        cBucket.byWeek[wIdx] += Number(ex.producedQty || 0);
      }
      execByComp.set(ex.componentId, cBucket);
    }

    var activePlanItems = resolveDerivedScenarioPlans(db, scenarioId);
    var componentResults = [];
    var seenProductIds = new Set();
    var singleProductIds = new Set();
    var setProductIds = new Set();

    var totalPlannedPieces = 0;
    var totalAchievablePieces = 0;
    var calculatedThreadMeters = 0;
    var dynamicBomTotal = 0;
    var totalExternalServiceCost = 0;
    var totalInternalOperationCost = 0;

    var cuttingHoursRequired = 0;
    var internalSewingHoursRequired = 0;
    var verifiedSewingHoursRequired = 0;
    var assumedSewingHoursRequired = 0;
    var ironingHoursRequired = 0;
    var missingCapacityStepsCount = 0;

    var overAllocatedCount = 0;
    var unallocatedCount = 0;
    var weeklyTotals = { week1: 0, week2: 0, week3: 0, week4: 0 };
    var cjTotalProduced = 0;

    var cuttingRes = (db.resources || []).find(function (r) { return r.department === 'cutting'; });
    var sewingRes = (db.resources || []).find(function (r) { return r.department === 'sewing_internal'; });
    var ironingRes = (db.resources || []).find(function (r) { return r.department === 'ironing'; });
    var cutCapMeta = capEngine.computeResourceCapacities(cuttingRes, period);
    var sewCapMeta = capEngine.computeResourceCapacities(sewingRes, period);
    var irnCapMeta = capEngine.computeResourceCapacities(ironingRes, period);

    var cuttingHoursAvailable = cutCapMeta.effectiveMonthlyHours;
    var internalSewingHoursAvailable = sewCapMeta.effectiveMonthlyHours;
    var ironingHoursAvailable = irnCapMeta.effectiveMonthlyHours;

    var weeklyCapacityLoad = weeks.map(function (w) {
      var days = Number(w.workingDays) || 6;
      var ratio = days / totalWorkingDays;
      return {
        weekIndex: w.weekIndex,
        label: w.label,
        workingDays: days,
        allocatedPieces: 0,
        actualPieces: 0,
        cuttingHoursRequired: 0,
        cuttingHoursAvailable: cuttingHoursAvailable * ratio,
        sewingHoursRequired: 0,
        sewingHoursAvailable: internalSewingHoursAvailable * ratio,
        ironingHoursRequired: 0,
        ironingHoursAvailable: ironingHoursAvailable * ratio,
      };
    });

    for (var pi = 0; pi < activePlanItems.length; pi++) {
      var planItem = activePlanItems[pi];
      var product = productMap.get(planItem.productId);
      var component = componentMap.get(planItem.componentId);
      if (!product || !component || product.archived) continue;

      if (!seenProductIds.has(product.id)) {
        seenProductIds.add(product.id);
        var prodQtyFirst = qtyEngine.calculateProductionQuantity(product, component, planItem);
        totalPlannedPieces += prodQtyFirst.plannedProductPieces;
        if (product.productType === 'ست') setProductIds.add(product.id);
        else singleProductIds.add(product.id);
      }

      var qtyRes = qtyEngine.calculateProductionQuantity(product, component, planItem);
      var fabRes = fabEngine.calculateFabricRequirements(
        component,
        qtyRes.componentTargetPieces,
        qtyRes.piecesPerPack
      );
      var compBom = bomByComp.get(component.id) || [];
      var bomRes = accEngine.calculateComponentBomRequirements(
        compBom,
        fabRes.achievablePieces,
        Boolean(db.preferences && db.preferences.applyWasteAllowance),
        db.materials,
        qtyRes.componentTargetPieces
      );

      // Strict per-component routing match (never mix upper & lower component OPC steps!)
      var compRoutings = (db.routings || []).filter(function (r) {
        if (r.componentId) return r.componentId === component.id;
        return r.productId === product.id && component.position !== 'upper';
      });

      var execStats = execByComp.get(component.id) || { totalProduced: 0, totalRejected: 0, totalRework: 0, byWeek: { 1: 0, 2: 0, 3: 0, 4: 0 }, count: 0 };

      var capRes = capEngine.calculateComponentCapacity(
        component,
        fabRes.achievablePieces,
        compRoutings,
        db.resources || [],
        db.preferences,
        period
      );

      var costRes = costEngine.calculateComponentServiceAndOperationCosts(
        fabRes.achievablePieces,
        fabRes.fabricCost,
        bomRes.dynamicBomCost,
        compRoutings,
        db.preferences,
        execStats.totalProduced
      );

      var weekEval = evaluateWeeklyStatus(planItem.weeklyAllocation, qtyRes.componentTargetPieces);
      if (weekEval.status === 'over_allocated') overAllocatedCount += 1;
      if (weekEval.status === 'unallocated') unallocatedCount += 1;

      weeklyTotals.week1 += (planItem.weeklyAllocation && planItem.weeklyAllocation.week1) || 0;
      weeklyTotals.week2 += (planItem.weeklyAllocation && planItem.weeklyAllocation.week2) || 0;
      weeklyTotals.week3 += (planItem.weeklyAllocation && planItem.weeklyAllocation.week3) || 0;
      weeklyTotals.week4 += (planItem.weeklyAllocation && planItem.weeklyAllocation.week4) || 0;

      var targetDiv = qtyRes.componentTargetPieces > 0 ? qtyRes.componentTargetPieces : 1;
      var wKeys = ['week1', 'week2', 'week3', 'week4'];
      for (var wi = 0; wi < weeklyCapacityLoad.length && wi < 4; wi++) {
        var wkPieces = (planItem.weeklyAllocation && planItem.weeklyAllocation[wKeys[wi]]) || 0;
        var ratioWk = wkPieces / targetDiv;
        weeklyCapacityLoad[wi].allocatedPieces += wkPieces;
        weeklyCapacityLoad[wi].actualPieces += execStats.byWeek[wi + 1] || 0;
        if (capRes.cuttingHours !== null) weeklyCapacityLoad[wi].cuttingHoursRequired += capRes.cuttingHours * ratioWk;
        if (capRes.sewingHours !== null) weeklyCapacityLoad[wi].sewingHoursRequired += capRes.sewingHours * ratioWk;
        if (capRes.ironingHours !== null) weeklyCapacityLoad[wi].ironingHoursRequired += capRes.ironingHours * ratioWk;
      }

      totalAchievablePieces += fabRes.achievablePieces;
      calculatedThreadMeters += bomRes.plannedThreadUnits;
      dynamicBomTotal += bomRes.dynamicBomCost;
      totalExternalServiceCost += costRes.externalServiceCost;
      totalInternalOperationCost += costRes.internalOperationCost;
      cjTotalProduced += execStats.totalProduced;

      if (capRes.cuttingHours !== null) cuttingHoursRequired += capRes.cuttingHours;
      if (capRes.sewingHours !== null) {
        internalSewingHoursRequired += capRes.sewingHours;
        if (capRes.sewingProvenance === 'excel_source' || capRes.sewingProvenance === 'user_defined') {
          verifiedSewingHoursRequired += capRes.sewingHours;
        } else {
          assumedSewingHoursRequired += capRes.sewingHours;
        }
      }
      if (capRes.ironingHours !== null) ironingHoursRequired += capRes.ironingHours;
      missingCapacityStepsCount += capRes.missingStepsCount;

      componentResults.push({
        planItemId: planItem.id,
        productId: product.id,
        componentId: component.id,
        rowIndex: product.rowIndex,
        sourceRow: component.sourceRow,
        productName: product.name,
        componentName: component.name,
        componentPosition: component.position,
        productGroup: product.group,
        productType: product.productType,
        plannedPacks: planItem.plannedPacks,
        priority: planItem.priority,
        fabricType: component.fabricType,
        procurementMode: component.procurementMode,
        piecesPerPack: qtyRes.piecesPerPack,
        plannedProductPieces: qtyRes.plannedProductPieces,
        componentTargetPieces: qtyRes.componentTargetPieces,
        piecesPerRoll: fabRes.piecesPerRoll,
        usedManualPieces: fabRes.usedManualPieces,
        requiredRollsExact: fabRes.requiredRollsExact,
        requiredRollsRounded: fabRes.requiredRollsRounded,
        achievablePieces: fabRes.achievablePieces,
        achievablePacks: fabRes.achievablePacks,
        fabricCost: fabRes.fabricCost,
        bomCost: bomRes.dynamicBomCost,
        extraBomCost: bomRes.extraBomCost,
        internalOperationCost: costRes.internalOperationCost,
        externalServiceCost: costRes.externalServiceCost,
        totalComponentCost: costRes.totalComponentCost,
        costBreakdown: costRes,
        cuttingHours: capRes.cuttingHours,
        cuttingProvenance: capRes.cuttingProvenance,
        cuttingStatusLabel: capRes.cuttingStatusLabel,
        sewingHours: capRes.sewingHours,
        sewingProvenance: capRes.sewingProvenance,
        sewingStatusLabel: capRes.sewingStatusLabel,
        sewingLinesRequired: capRes.sewingLinesRequired,
        sewingMode: capRes.sewingMode,
        ironingHours: capRes.ironingHours,
        ironingProvenance: capRes.ironingProvenance,
        ironingStatusLabel: capRes.ironingStatusLabel,
        missingCapacityStepsCount: capRes.missingStepsCount,
        weeklyTotalAllocated: weekEval.totalAllocated,
        weeklyStatus: weekEval.status,
        weeklyDelta: weekEval.delta,
        allocationMethod: planItem.allocationMethod || 'manual',
        cjActualProduced: execStats.totalProduced,
        cjRejectedQty: execStats.totalRejected,
        cjHasExecution: execStats.count > 0,
        cjVarianceVsTarget: execStats.totalProduced - qtyRes.componentTargetPieces,
        traces: {
          quantity: qtyRes.trace,
          piecesPerRoll: fabRes.traces.piecesPerRoll,
          rollsRounded: fabRes.traces.rollsRounded,
          achievablePieces: fabRes.traces.achievablePieces,
          fabricCost: fabRes.traces.fabricCost,
          sewing: capRes.sewingTrace,
        },
      });
    }

    var financialSummary = accEngine.calculateFabricAndWorkbookSummary(
      componentResults,
      calculatedThreadMeters,
      dynamicBomTotal
    );
    var procRes = procEngine.aggregateFabricProcurement(componentResults, db.materials || []);

    var totalWeeklyAllocated = weeklyTotals.week1 + weeklyTotals.week2 + weeklyTotals.week3 + weeklyTotals.week4;
    var weeklyCoveragePercent = totalPlannedPieces > 0 ? Math.min(200, (totalWeeklyAllocated / totalPlannedPieces) * 100) : 0;

    return {
      componentResults: componentResults,
      summary: {
        scenarioId: scenarioId,
        totalActiveModels: seenProductIds.size,
        totalSingleModels: singleProductIds.size,
        totalSetModels: setProductIds.size,
        totalPlannedPieces: totalPlannedPieces,
        totalAchievablePieces: totalAchievablePieces,
        totalPrimaryFabricCost: financialSummary.totalPrimaryFabricCost,
        fabricBreakdown: financialSummary.fabricBreakdown,
        accessoriesAndPackagingBudget: financialSummary.accessoriesAndPackagingBudget,
        grandTotalMaterialsCost: financialSummary.grandTotalMaterialsCost,
        totalInternalOperationCost: totalInternalOperationCost,
        totalExternalServiceCost: totalExternalServiceCost,
        totalConversionAndMaterialCost: financialSummary.grandTotalMaterialsCost + totalInternalOperationCost + totalExternalServiceCost,
        fabricProcurementSummary: procRes.fabricProcurementSummary,
        fabricProcurementTotals: procRes.fabricProcurementTotals,
        capacitySummary: {
          cuttingHoursRequired: cuttingHoursRequired,
          cuttingHoursAvailable: cuttingHoursAvailable,
          cuttingNominalHoursAvailable: cutCapMeta.nominalMonthlyHours,
          internalSewingHoursRequired: internalSewingHoursRequired,
          verifiedSewingHoursRequired: verifiedSewingHoursRequired,
          assumedSewingHoursRequired: assumedSewingHoursRequired,
          internalSewingHoursAvailable: internalSewingHoursAvailable,
          internalSewingNominalHoursAvailable: sewCapMeta.nominalMonthlyHours,
          ironingHoursRequired: ironingHoursRequired,
          ironingHoursAvailable: ironingHoursAvailable,
          ironingNominalHoursAvailable: irnCapMeta.nominalMonthlyHours,
          missingCapacityStepsCount: missingCapacityStepsCount,
          includeSuggestedCrAssumptions: Boolean(db.preferences && db.preferences.includeSuggestedCrAssumptions),
        },
        weeklyTotals: weeklyTotals,
        totalWeeklyAllocated: totalWeeklyAllocated,
        weeklyCoveragePercent: weeklyCoveragePercent,
        cjTotalProduced: cjTotalProduced,
        weeklyCapacityLoad: weeklyCapacityLoad,
        overAllocatedCount: overAllocatedCount,
        unallocatedCount: unallocatedCount,
      },
    };
  }

  var api = {
    evaluateWeeklyStatus: evaluateWeeklyStatus,
    calculateScenarioPlan: calculateScenarioPlan,
    resolveDerivedScenarioPlans: resolveDerivedScenarioPlans,
    allocateMonthlyToWeeks: allocateMonthlyToWeeks,
  };
  root.MP = root.MP || {};
  Object.assign(root.MP, api);
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
