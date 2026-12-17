(function (root) {
  'use strict';

  function exportScenarioCsv(rows, scenarioName) {
    var bomPrefix = '\uFEFF';
    var headers = [
      'سناریو',
      'مدل',
      'بخش',
      'گروه',
      'نوع',
      'پک (N/O)',
      'تیراژ هدف (قطعه)',
      'قطعه در طاقه (AG)',
      'طاقه دقیق (AH)',
      'طاقه گرد (AI)',
      'تیراژ واقعی (AJ)',
      'هزینه پارچه (تومان)',
      'هزینه BOM ردیفی (تومان)',
      'هزینه عملیات داخل (تومان)',
      'هزینه برون‌سپاری و خدمات (تومان)',
      'جمع هزینه کل ردیف (تومان)',
      'ساعت برش (CM)',
      'ساعت دوخت داخل (EU)',
      'ساعت اتو (FO)',
      'تولید واقعی ثبت‌شده (CJ)',
      'وضعیت هفتگی',
    ];
    var lines = [headers.join(',')];

    for (var i = 0; i < rows.length; i++) {
      var r = rows[i];
      var cols = [
        scenarioName,
        r.productName,
        r.componentName,
        r.productGroup,
        r.productType,
        r.plannedPacks,
        Math.round(r.componentTargetPieces),
        Number(r.piecesPerRoll).toFixed(2),
        Number(r.requiredRollsExact).toFixed(2),
        r.requiredRollsRounded,
        Number(r.achievablePieces).toFixed(2),
        Math.round(r.fabricCost),
        Math.round(r.bomCost || 0),
        Math.round(r.internalOperationCost || 0),
        Math.round(r.externalServiceCost || 0),
        Math.round(r.totalComponentCost || r.fabricCost),
        r.cuttingHours !== null ? Number(r.cuttingHours).toFixed(2) : 'داده ناکافی',
        r.sewingHours !== null ? Number(r.sewingHours).toFixed(2) : (r.sewingMode === 'external' ? 'برون‌سپاری' : 'داده ناکافی'),
        r.ironingHours !== null ? Number(r.ironingHours).toFixed(2) : 'داده ناکافی',
        r.cjHasExecution ? Math.round(r.cjActualProduced) : 'ثبت نشده',
        r.weeklyStatus,
      ].map(function (cell) {
        return '"' + String(cell).replace(/"/g, '""') + '"';
      });
      lines.push(cols.join(','));
    }

    return bomPrefix + lines.join('\n');
  }

  var api = {
    exportScenarioCsv: exportScenarioCsv,
  };

  root.MP = root.MP || {};
  Object.assign(root.MP, api);
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
