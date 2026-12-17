(function (root) {
  'use strict';

  function calculateProductionQuantity(product, component, planItem) {
    var piecesPerPack =
      (Number(product.piecesPerProduct) || 0) *
      (Number(product.modelCount) || 0) *
      (Number(product.sizeCount) || 0) *
      (Number(product.colorCount) || 0);

    var plannedPacks = Math.max(0, Number(planItem.plannedPacks) || 0);
    var plannedProductPieces = piecesPerPack * plannedPacks;

    var isSplitHalved =
      Boolean(product.hasSplitPattern) && !Boolean(component.legacyFullSetTargetMultiplier);

    var componentTargetPieces = isSplitHalved
      ? plannedProductPieces / 2
      : plannedProductPieces;

    var trace = {
      title: 'تیراژ هدف قطعه (ستون‌های P/Q)',
      excelFormula: isSplitHalved
        ? '(H * I * J * L * N) / 2'
        : 'H * I * J * L * N',
      excelReference: component.sourceRow
        ? 'MP 5-6-7!P' + component.sourceRow
        : 'MP 5-6-7!P',
      inputs: [
        { label: 'قطعه در محصول (H)', value: product.piecesPerProduct },
        { label: 'تعداد مدل (I)', value: product.modelCount },
        { label: 'تعداد سایز (J)', value: product.sizeCount },
        { label: 'تعداد رنگ (L)', value: product.colorCount },
        { label: 'تعداد پک برنامه‌ریزی‌شده (N/O)', value: plannedPacks },
      ],
      steps: [
        'قطعات هر پک = ' + product.piecesPerProduct + ' × ' + product.modelCount + ' × ' + product.sizeCount + ' × ' + product.colorCount + ' = ' + piecesPerPack,
        'تیراژ کل محصول = ' + piecesPerPack + ' × ' + plannedPacks + ' = ' + plannedProductPieces,
        isSplitHalved
          ? 'محصول دارای دو الگوی مجزا است (تقسیم بر ۲ برای سهم این بخش) ← ' + componentTargetPieces
          : component.legacyFullSetTargetMultiplier
          ? 'تطابق تاریخی اکسل: در ردیف مرجع ستون P بدون تقسیم بر ۲ محاسبه شده است ← ' + componentTargetPieces
          : 'محصول تک‌الگویی ← ' + componentTargetPieces,
      ],
      result: componentTargetPieces,
      unit: 'قطعه',
      notes: component.legacyFullSetTargetMultiplier
        ? 'در فایل مرجع (ردیف ۱۴۴-۱۴۵)، برای این ست ضریب تقسیم ۲ اعمال نشده است.'
        : undefined,
    };

    return {
      piecesPerPack: piecesPerPack,
      plannedProductPieces: plannedProductPieces,
      componentTargetPieces: componentTargetPieces,
      trace: trace,
    };
  }

  var api = { calculateProductionQuantity: calculateProductionQuantity };
  root.MP = root.MP || {};
  Object.assign(root.MP, api);
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
