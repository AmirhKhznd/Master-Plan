(function (root) {
  'use strict';

  function aggregateFabricProcurement(componentEntries, materials) {
    var map = new Map();
    var matList = Array.isArray(materials) ? materials : [];
    var suppliersByFabric = {};
    for (var m = 0; m < matList.length; m++) {
      var mat = matList[m];
      if (mat.category === 'fabric' && mat.name) {
        suppliersByFabric[mat.name] = Array.isArray(mat.suppliers) ? mat.suppliers : [];
      }
    }

    for (var i = 0; i < componentEntries.length; i++) {
      var entry = componentEntries[i];
      var comp = entry.component || entry || {};
      var fab = entry.fabricResult || entry || {};
      var fType = comp.fabricType || entry.fabricType || 'سایر';
      var rolls = Number(fab.requiredRollsRounded) || 0;
      var cost = Number(fab.fabricCost) || 0;
      var mode = comp.procurementMode || entry.procurementMode || 'unspecified';
      var target = Number(entry.componentTargetPieces) || 0;

      var bucket = map.get(fType);
      if (!bucket) {
        bucket = {
          fabricType: fType,
          totalRolls: 0,
          buyReadyRolls: 0,
          orderRolls: 0,
          unspecifiedRolls: 0,
          totalCost: 0,
          buyReadyCost: 0,
          orderCost: 0,
          buyReadyCount: 0,
          orderCount: 0,
          unspecifiedCount: 0,
          suppliers: suppliersByFabric[fType] || [],
          shortfallWarnings: 0,
        };
        map.set(fType, bucket);
      }

      bucket.totalRolls += rolls;
      bucket.totalCost += cost;

      if (mode === 'buy_ready') {
        bucket.buyReadyRolls += rolls;
        bucket.buyReadyCost += cost;
        bucket.buyReadyCount++;
      } else if (mode === 'order') {
        bucket.orderRolls += rolls;
        bucket.orderCost += cost;
        bucket.orderCount++;
      } else {
        bucket.unspecifiedRolls += rolls;
        bucket.unspecifiedCount++;
      }

      if (target > 0 && rolls === 0) {
        bucket.shortfallWarnings++;
      }
    }

    var totals = {
      totalRolls: 0,
      buyReadyRolls: 0,
      orderRolls: 0,
      unspecifiedRolls: 0,
      totalCost: 0,
      buyReadyCost: 0,
      orderCost: 0,
      warningCount: 0,
    };

    var rows = Array.from(map.values()).map(function (item) {
      var mode =
        item.buyReadyCount > 0 && item.orderCount === 0 && item.unspecifiedCount === 0
          ? 'buy_ready'
          : item.orderCount > 0 && item.buyReadyCount === 0 && item.unspecifiedCount === 0
          ? 'order'
          : item.buyReadyCount === 0 && item.orderCount === 0
          ? 'unspecified'
          : 'mixed';

      totals.totalRolls += item.totalRolls;
      totals.buyReadyRolls += item.buyReadyRolls;
      totals.orderRolls += item.orderRolls;
      totals.unspecifiedRolls += item.unspecifiedRolls;
      totals.totalCost += item.totalCost;
      totals.buyReadyCost += item.buyReadyCost;
      totals.orderCost += item.orderCost;
      if (item.shortfallWarnings > 0 || item.unspecifiedCount > 0) {
        totals.warningCount += item.shortfallWarnings + (item.unspecifiedCount > 0 ? 1 : 0);
      }

      return {
        fabricType: item.fabricType,
        totalRolls: item.totalRolls,
        buyReadyRolls: item.buyReadyRolls,
        orderRolls: item.orderRolls,
        unspecifiedRolls: item.unspecifiedRolls,
        totalCost: item.totalCost,
        buyReadyCost: item.buyReadyCost,
        orderCost: item.orderCost,
        procurementMode: mode,
        suppliers: item.suppliers,
        hasWarning: item.shortfallWarnings > 0 || item.unspecifiedCount > 0,
      };
    });

    return {
      rows: rows,
      totals: totals,
      fabricProcurementSummary: rows,
      fabricProcurementTotals: totals,
    };
  }

  var api = {
    aggregateFabricProcurement: aggregateFabricProcurement,
  };

  root.MP = root.MP || {};
  Object.assign(root.MP, api);
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
