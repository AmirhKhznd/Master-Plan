(function (root) {
  'use strict';

  var SERVICE_CATEGORIES = [
    'embroidery',
    'printing',
    'laser',
    'dyeing',
    'pressing',
    'buttonhole',
    'piping',
    'washing',
  ];

  function resolveStepCostPerPiece(step, includeAssumptions) {
    if (!step) return { unitCost: 0, provenance: 'missing' };
    var directCost = Number(step.costPerPiece || 0);
    var cSrc = step.costDataSource || step.dataSource || 'missing';
    if (directCost > 0 && (cSrc === 'excel_source' || cSrc === 'user_defined' || step.approved)) {
      return { unitCost: directCost, provenance: cSrc === 'excel_source' ? 'excel_source' : 'user_defined' };
    }
    if (directCost > 0 && step.executionMode === 'external' && cSrc !== 'missing') {
      return { unitCost: directCost, provenance: cSrc };
    }
    if (includeAssumptions && (directCost > 0 || Number(step.suggestedCostPerPiece || 0) > 0)) {
      return { unitCost: directCost || Number(step.suggestedCostPerPiece || 0), provenance: 'assumption' };
    }
    return { unitCost: 0, provenance: 'missing' };
  }

  function calculateComponentServiceAndOperationCosts(
    achievablePieces,
    fabricCost,
    dynamicBomCost,
    componentRoutings,
    preferences,
    actualProducedPieces
  ) {
    var includeAssumptions = Boolean(preferences && preferences.includeSuggestedCrAssumptions);
    var qtyBase = Math.max(0, Number(achievablePieces) || 0);
    var actualQty = Math.max(0, Number(actualProducedPieces) || 0);

    var internalOperationCost = 0; // Covers EX = AJ * EW for internal sewing + internal services
    var externalSewingCost = 0;    // FD / FM
    var specialServicesCost = 0;   // CN:EM (embroidery, printing, laser, dyeing, pressing, buttonhole, piping, washing)
    var missingCostSteps = 0;
    var stepCosts = [];

    for (var i = 0; i < componentRoutings.length; i++) {
      var r = componentRoutings[i];
      var resolved = resolveStepCostPerPiece(r, includeAssumptions);
      var stepPlannedTotal = qtyBase * resolved.unitCost;
      var stepActualTotal = actualQty * resolved.unitCost;

      if (resolved.provenance === 'missing') {
        missingCostSteps += 1;
      }

      if (r.executionMode === 'internal') {
        internalOperationCost += stepPlannedTotal;
      } else if (r.category === 'sewing') {
        externalSewingCost += stepPlannedTotal;
      } else if (SERVICE_CATEGORIES.indexOf(r.category) !== -1) {
        specialServicesCost += stepPlannedTotal;
      }

      stepCosts.push({
        routingId: r.id,
        operationName: r.operationName,
        category: r.category,
        executionMode: r.executionMode,
        unitCost: resolved.unitCost,
        provenance: resolved.provenance,
        plannedTotalCost: stepPlannedTotal,
        actualTotalCost: stepActualTotal,
      });
    }

    var externalServiceCost = externalSewingCost + specialServicesCost;
    var totalConversionCost = internalOperationCost + externalServiceCost;
    var totalComponentCost = (Number(fabricCost) || 0) + (Number(dynamicBomCost) || 0) + totalConversionCost;

    return {
      internalOperationCost: internalOperationCost,
      externalSewingCost: externalSewingCost,
      specialServicesCost: specialServicesCost,
      externalServiceCost: externalServiceCost,
      totalConversionCost: totalConversionCost,
      totalComponentCost: totalComponentCost,
      missingCostSteps: missingCostSteps,
      stepCosts: stepCosts,
    };
  }

  var api = {
    calculateComponentServiceAndOperationCosts: calculateComponentServiceAndOperationCosts,
  };
  root.MP = root.MP || {};
  Object.assign(root.MP, api);
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
