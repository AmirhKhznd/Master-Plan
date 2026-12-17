(function (root) {
  'use strict';

  var MP = root.MP;
  var esc = MP.escapeHtml;

  function renderProvenanceBadge(prov) {
    if (prov === 'excel_source') {
      return '<span class="text-[9px] px-1 py-0.5 rounded bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-medium">اکسل</span>';
    }
    if (prov === 'user_defined') {
      return '<span class="text-[9px] px-1 py-0.5 rounded bg-blue-500/10 text-blue-600 dark:text-blue-400 font-medium">کاربر</span>';
    }
    if (prov === 'assumption') {
      return '<span class="text-[9px] px-1 py-0.5 rounded bg-amber-500/15 text-amber-600 dark:text-amber-400 font-medium">فرضی</span>';
    }
    return '<span class="text-[9px] px-1 py-0.5 rounded bg-slate-200 dark:bg-slate-800 text-slate-500">خالی</span>';
  }

  function renderPlanningGrid(state) {
    var db = state.db;
    var activeCalculations = MP.store.getActiveCalculations();
    var activeScId = MP.store.getActiveScenarioId();
    var activeScenario = db.scenarios.find(function (s) { return s.id === activeScId; });
    var isDerivedS2 = activeScenario && activeScenario.scenarioMode === 'derived_plus_5';
    var ui = state.ui;

    var planItemById = new Map(db.planItems.map(function (pi) { return [pi.id, pi]; }));
    var productById = new Map(db.products.map(function (p) { return [p.id, p]; }));
    var componentById = new Map(db.components.map(function (c) { return [c.id, c]; }));

    var q = (ui.gridSearch || '').trim().toLowerCase();
    var rows = activeCalculations.componentResults
      .filter(function (r) { return ui.gridGroupFilter === 'all' ? true : r.productGroup === ui.gridGroupFilter; })
      .filter(function (r) {
        if (!q) return true;
        return r.productName.toLowerCase().indexOf(q) !== -1 || r.componentName.toLowerCase().indexOf(q) !== -1;
      })
      .slice()
      .sort(function (a, b) {
        var pa = (productById.get(a.productId) || {}).rowIndex || 0;
        var pb = (productById.get(b.productId) || {}).rowIndex || 0;
        var diff = 0;
        if (ui.gridSortBy === 'row') diff = pa - pb;
        else if (ui.gridSortBy === 'planned') diff = a.componentTargetPieces - b.componentTargetPieces;
        else if (ui.gridSortBy === 'cost') diff = a.fabricCost - b.fabricCost;
        else if (ui.gridSortBy === 'rolls') diff = a.requiredRollsRounded - b.requiredRollsRounded;
        return ui.gridSortAsc ? diff : -diff;
      });

    var vis = ui.gridVisibleGroups;

    var rowsHtml = rows.map(function (r) {
      var planItem = planItemById.get(r.planItemId);
      var product = productById.get(r.productId);
      var comp = componentById.get(r.componentId);
      if (!planItem || !product || !comp) return '';

      var mrCells = vis.mr_fabric
        ? '<td class="px-3 py-2 whitespace-nowrap text-slate-700 dark:text-slate-300">' + esc(comp.fabricType) + '</td>' +
          '<td class="px-3 py-2 font-tech tabular-nums whitespace-nowrap">' +
            '<button type="button" data-action="inspect-formula" data-plan-item-id="' + esc(r.planItemId) + '" data-trace-key="piecesPerRoll" class="hover:text-blue-500 cursor-pointer">' +
              MP.formatNumber(r.piecesPerRoll, 2) +
            '</button>' +
            (r.usedManualPieces ? ' <span class="text-[9px] text-amber-500" title="ورود دستی ستون AG">دستی</span>' : '') +
          '</td>' +
          '<td class="px-3 py-2 font-tech tabular-nums text-slate-500 whitespace-nowrap">' + MP.formatNumber(r.requiredRollsExact, 2) + '</td>' +
          '<td class="px-3 py-2 font-tech font-semibold tabular-nums whitespace-nowrap">' +
            '<button type="button" data-action="inspect-formula" data-plan-item-id="' + esc(r.planItemId) + '" data-trace-key="rollsRounded" class="inline-flex items-center gap-1 text-blue-600 dark:text-blue-400 hover:underline cursor-pointer">' +
              '<span>' + MP.formatNumber(r.requiredRollsRounded) + '</span>' +
            '</button>' +
          '</td>' +
          '<td class="px-3 py-2 font-tech font-semibold text-teal-600 dark:text-teal-400 tabular-nums whitespace-nowrap">' +
            '<button type="button" data-action="inspect-formula" data-plan-item-id="' + esc(r.planItemId) + '" data-trace-key="achievablePieces" class="hover:underline cursor-pointer">' +
              MP.formatNumber(r.achievablePieces, 1) +
            '</button>' +
          '</td>' +
          '<td class="px-3 py-2 font-tech tabular-nums whitespace-nowrap">' +
            '<button type="button" data-action="inspect-formula" data-plan-item-id="' + esc(r.planItemId) + '" data-trace-key="fabricCost" class="hover:text-blue-500 cursor-pointer">' +
              MP.formatCurrencyToman(r.fabricCost) +
            '</button>' +
          '</td>'
        : '';

      var procLabel = comp.procurementMode === 'buy_ready' ? 'خرید آماده' : comp.procurementMode === 'order' ? 'سفارش‌گذاری' : 'نامشخص';
      var wkHtml = '';
      if (r.weeklyStatus === 'over_allocated') {
        wkHtml = '<span class="inline-flex items-center gap-1 text-red-500 font-medium">' + MP.icon('alertCircle', 'w-3.5 h-3.5') + '<span>مازاد (' + MP.formatNumber(r.weeklyDelta) + ')</span></span>';
      } else if (r.weeklyStatus === 'balanced') {
        wkHtml = '<span class="text-emerald-600 dark:text-emerald-400">تکمیل (' + MP.formatNumber(r.weeklyTotalAllocated) + ')</span>';
      } else if (r.weeklyStatus === 'partial') {
        wkHtml = '<span class="text-amber-600 dark:text-amber-400">ناقص (' + MP.formatNumber(r.weeklyTotalAllocated) + '/' + MP.formatNumber(r.componentTargetPieces) + ')</span>';
      } else {
        wkHtml = '<span class="text-slate-400">تخصیص‌نشده</span>';
      }

      var cjHtml = r.cjHasExecution
        ? '<span class="font-tech font-semibold text-emerald-600 dark:text-emerald-400">' + MP.formatNumber(r.cjActualProduced) + '</span>' +
          ' <span class="text-[10px] text-slate-400 font-tech">(' + (r.cjVarianceVsTarget >= 0 ? '+' : '') + MP.formatNumber(r.cjVarianceVsTarget) + ')</span>'
        : '<span class="text-[11px] text-slate-400">ثبت نشده</span>';

      var msCells = vis.ms_schedule
        ? '<td class="px-3 py-2 whitespace-nowrap text-slate-600 dark:text-slate-300">' + procLabel + '</td>' +
          '<td class="px-3 py-2">' +
            '<select aria-label="اولویت ' + esc(r.productName) + '" data-action="grid-change-priority" data-plan-item-id="' + esc(planItem.id) + '" class="h-7 px-1.5 rounded bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs">' +
              '<option value="1"' + (planItem.priority === 1 ? ' selected' : '') + '>۱ · بالا</option>' +
              '<option value="2"' + (planItem.priority === 2 ? ' selected' : '') + '>۲ · متوسط</option>' +
              '<option value="3"' + (planItem.priority === 3 ? ' selected' : '') + '>۳ · عادی</option>' +
            '</select>' +
          '</td>' +
          '<td class="px-3 py-2 whitespace-nowrap font-tech tabular-nums">' + wkHtml + '</td>' +
          '<td class="px-3 py-2 whitespace-nowrap tabular-nums">' + cjHtml + '</td>'
        : '';

      var crCells = vis.cr_capacity
        ? '<td class="px-3 py-2 font-tech tabular-nums text-slate-600 dark:text-slate-300 whitespace-nowrap">' +
            (r.cuttingHours !== null ? MP.formatNumber(r.cuttingHours, 2) + ' س ' + renderProvenanceBadge(r.cuttingProvenance) : '<span class="text-[10px] text-slate-400">داده ناکافی</span>') +
          '</td>' +
          '<td class="px-3 py-2 font-tech tabular-nums text-slate-600 dark:text-slate-300 whitespace-nowrap">' +
            (r.sewingHours !== null
              ? '<button type="button" data-action="inspect-formula" data-plan-item-id="' + esc(r.planItemId) + '" data-trace-key="sewing" class="text-blue-600 dark:text-blue-400 hover:underline cursor-pointer">' + MP.formatNumber(r.sewingHours, 2) + ' س</button> ' + renderProvenanceBadge(r.sewingProvenance)
              : r.sewingMode === 'external'
              ? '<span class="text-[10px] text-teal-600 dark:text-teal-400">برون‌سپاری</span>'
              : '<span class="text-[10px] text-slate-400">داده ناکافی</span>') +
          '</td>' +
          '<td class="px-3 py-2 font-tech tabular-nums text-slate-600 dark:text-slate-300 whitespace-nowrap">' +
            (r.ironingHours !== null ? MP.formatNumber(r.ironingHours, 2) + ' س ' + renderProvenanceBadge(r.ironingProvenance) : '<span class="text-[10px] text-slate-400">داده ناکافی</span>') +
          '</td>' +
          '<td class="px-3 py-2 font-tech tabular-nums text-slate-600 dark:text-slate-300 whitespace-nowrap">' +
            ((r.internalOperationCost + r.externalServiceCost) > 0
              ? MP.formatCurrencyToman(r.internalOperationCost + r.externalServiceCost)
              : '<span class="text-[10px] text-slate-400">ثبت‌نشده</span>') +
          '</td>'
        : '';

      return (
        '<tr class="hover:bg-slate-50/90 dark:hover:bg-slate-800/40 transition-colors">' +
          '<td class="sticky right-0 z-10 bg-white dark:bg-[#111827] px-3 py-2 border-l border-slate-200 dark:border-slate-800">' +
            '<div class="flex items-center justify-between gap-2">' +
              '<div class="min-w-0">' +
                '<div class="font-semibold text-slate-900 dark:text-slate-100 truncate max-w-[175px]">' + esc(r.productName) + '</div>' +
                (product.hasSplitPattern ? '<div class="text-[11px] text-blue-600 dark:text-blue-400">' + esc(r.componentName) + '</div>' : '') +
              '</div>' +
              '<span class="font-tech text-[10px] text-slate-400 shrink-0">#' + product.rowIndex + '</span>' +
            '</div>' +
          '</td>' +
          '<td class="px-3 py-2 text-slate-500 dark:text-slate-400 whitespace-nowrap">' + esc(r.productGroup) + ' · ' + esc(r.productType) + '</td>' +
          '<td class="px-3 py-2 whitespace-nowrap">' +
            '<div class="inline-flex items-center gap-1">' +
              '<input type="number" min="0" data-focus-id="grid-pack-' + esc(planItem.id) + '" data-action="grid-change-packs" data-plan-item-id="' + esc(planItem.id) + '" aria-label="تعداد پک ' + esc(r.productName) + '" value="' + r.plannedPacks + '" class="w-16 h-7 px-2 rounded text-xs font-tech tabular-nums bg-blue-50/60 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800/80 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500" />' +
              (isDerivedS2 ? '<span title="مشتق از سناریو ۱ (O = N + 5)" class="text-[9px] text-blue-500 font-tech">N+5</span>' : '') +
            '</div>' +
          '</td>' +
          '<td class="px-3 py-2 font-tech tabular-nums whitespace-nowrap">' +
            '<button type="button" data-action="inspect-formula" data-plan-item-id="' + esc(r.planItemId) + '" data-trace-key="quantity" title="مشاهده فرمول تیراژ" class="inline-flex items-center gap-1 hover:text-blue-500 cursor-pointer">' +
              '<span>' + MP.formatNumber(r.componentTargetPieces) + '</span>' + MP.icon('eye', 'w-3 h-3 opacity-40') +
            '</button>' +
          '</td>' +
          mrCells + msCells + crCells +
          '<td class="px-3 py-2 whitespace-nowrap">' +
            '<button type="button" data-action="open-plan-row-drawer" data-plan-item-id="' + esc(r.planItemId) + '" aria-label="جزئیات کامل ' + esc(r.productName) + '" class="inline-flex items-center gap-1 px-2 py-1 rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-[11px] cursor-pointer">' +
              MP.icon('sliders', 'w-3 h-3') + '<span>جزئیات</span>' +
            '</button>' +
          '</td>' +
        '</tr>'
      );
    }).join('');

    var seenProdForTarget = new Set();
    var footTarget = 0;
    var footRollsExact = 0;
    var footRollsRounded = 0;
    var footAchievable = 0;
    var footFabricCost = 0;
    var footCuttingHours = 0;
    var footSewingHours = 0;
    var footIroningHours = 0;
    var footConversionCost = 0;
    var footCj = 0;
    rows.forEach(function (r) {
      if (!seenProdForTarget.has(r.productId)) {
        seenProdForTarget.add(r.productId);
        footTarget += r.plannedProductPieces;
      }
      footRollsExact += r.requiredRollsExact;
      footRollsRounded += r.requiredRollsRounded;
      footAchievable += r.achievablePieces;
      footFabricCost += r.fabricCost;
      if (r.cuttingHours !== null) footCuttingHours += r.cuttingHours;
      if (r.sewingHours !== null) footSewingHours += r.sewingHours;
      if (r.ironingHours !== null) footIroningHours += r.ironingHours;
      footConversionCost += (r.internalOperationCost || 0) + (r.externalServiceCost || 0);
      footCj += r.cjActualProduced || 0;
    });

    var tfootHtml =
      '<tfoot class="sticky bottom-0 z-20 bg-slate-100 dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 font-bold text-slate-800 dark:text-slate-100">' +
        '<tr>' +
          '<td class="sticky right-0 z-30 bg-slate-100 dark:bg-slate-900 px-3 py-2.5 border-l border-slate-200 dark:border-slate-800 whitespace-nowrap">جمع ردیف‌های فیلترشده (' + rows.length + ')</td>' +
          '<td class="px-3 py-2.5 text-slate-500">—</td>' +
          '<td class="px-3 py-2.5 text-slate-500">—</td>' +
          '<td class="px-3 py-2.5 font-tech tabular-nums whitespace-nowrap">' + MP.formatNumber(footTarget) + '</td>' +
          (vis.mr_fabric
            ? '<td class="px-3 py-2.5">—</td><td class="px-3 py-2.5">—</td>' +
              '<td class="px-3 py-2.5 font-tech tabular-nums whitespace-nowrap">' + MP.formatNumber(footRollsExact, 2) + '</td>' +
              '<td class="px-3 py-2.5 font-tech tabular-nums text-blue-600 dark:text-blue-400 whitespace-nowrap">' + MP.formatNumber(footRollsRounded) + '</td>' +
              '<td class="px-3 py-2.5 font-tech tabular-nums text-teal-600 dark:text-teal-400 whitespace-nowrap">' + MP.formatNumber(footAchievable, 1) + '</td>' +
              '<td class="px-3 py-2.5 font-tech tabular-nums whitespace-nowrap">' + MP.formatCurrencyToman(footFabricCost) + '</td>'
            : '') +
          (vis.ms_schedule ? '<td class="px-3 py-2.5">—</td><td class="px-3 py-2.5">—</td><td class="px-3 py-2.5">—</td><td class="px-3 py-2.5 font-tech tabular-nums text-emerald-600 dark:text-emerald-400 whitespace-nowrap">' + MP.formatNumber(footCj) + '</td>' : '') +
          (vis.cr_capacity
            ? '<td class="px-3 py-2.5 font-tech tabular-nums whitespace-nowrap">' + MP.formatNumber(footCuttingHours, 2) + ' س</td>' +
              '<td class="px-3 py-2.5 font-tech tabular-nums whitespace-nowrap">' + MP.formatNumber(footSewingHours, 2) + ' س</td>' +
              '<td class="px-3 py-2.5 font-tech tabular-nums whitespace-nowrap">' + MP.formatNumber(footIroningHours, 2) + ' س</td>' +
              '<td class="px-3 py-2.5 font-tech tabular-nums whitespace-nowrap">' + MP.formatCurrencyToman(footConversionCost) + '</td>'
            : '') +
          '<td class="px-3 py-2.5"></td>' +
        '</tr>' +
      '</tfoot>';

    return (
      '<section class="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">' +
        '<div class="p-4 border-b border-slate-200 dark:border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-3">' +
          '<div class="flex flex-wrap items-center gap-2.5">' +
            '<div class="relative">' +
              MP.icon('search', 'w-3.5 h-3.5 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2') +
              '<input type="text" data-focus-id="grid-search" data-action="grid-search-input" value="' + esc(ui.gridSearch) + '" placeholder="جستجو در مدل یا جزء..." aria-label="جستجو در جدول برنامه کل" class="h-9 w-56 pr-8 pl-3 rounded-lg text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500" />' +
            '</div>' +
            '<select aria-label="فیلتر گروه" data-action="grid-group-filter" class="h-9 px-2.5 rounded-lg text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700">' +
              '<option value="all"' + (ui.gridGroupFilter === 'all' ? ' selected' : '') + '>همه گروه‌ها</option>' +
              '<option value="پسرانه"' + (ui.gridGroupFilter === 'پسرانه' ? ' selected' : '') + '>پسرانه</option>' +
              '<option value="دخترانه"' + (ui.gridGroupFilter === 'دخترانه' ? ' selected' : '') + '>دخترانه</option>' +
              '<option value="اسپورت"' + (ui.gridGroupFilter === 'اسپورت' ? ' selected' : '') + '>اسپورت</option>' +
            '</select>' +
            '<div class="flex items-center gap-1.5 text-xs">' +
              '<button type="button" data-action="grid-toggle-group" data-group="mr_fabric" class="px-2.5 py-1.5 rounded-md border text-xs cursor-pointer transition-colors ' + (vis.mr_fabric ? 'bg-blue-50 dark:bg-blue-950/50 border-blue-200 dark:border-blue-800 text-blue-700 dark:text-blue-300' : 'border-slate-200 dark:border-slate-700 text-slate-500') + '">MR پارچه</button>' +
              '<button type="button" data-action="grid-toggle-group" data-group="ms_schedule" class="px-2.5 py-1.5 rounded-md border text-xs cursor-pointer transition-colors ' + (vis.ms_schedule ? 'bg-teal-50 dark:bg-teal-950/50 border-teal-200 dark:border-teal-800 text-teal-700 dark:text-teal-300' : 'border-slate-200 dark:border-slate-700 text-slate-500') + '">MS و CJ</button>' +
              '<button type="button" data-action="grid-toggle-group" data-group="cr_capacity" class="px-2.5 py-1.5 rounded-md border text-xs cursor-pointer transition-colors ' + (vis.cr_capacity ? 'bg-slate-100 dark:bg-slate-800 border-slate-300 dark:border-slate-600 text-slate-800 dark:text-slate-200' : 'border-slate-200 dark:border-slate-700 text-slate-500') + '">CR ظرفیت</button>' +
            '</div>' +
          '</div>' +
          '<div class="flex flex-wrap items-center gap-2.5 text-[11px] text-slate-500 dark:text-slate-400">' +
            '<label class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-amber-200 dark:border-amber-800/60 bg-amber-50/50 dark:bg-amber-950/20 text-amber-700 dark:text-amber-300 cursor-pointer">' +
              '<input type="checkbox" data-action="toggle-cr-assumptions"' + (db.preferences && db.preferences.includeSuggestedCrAssumptions ? ' checked' : '') + ' />' +
              '<span>اعمال فرضیات پیشنهادی CR برای ردیف‌های خالی اکسل</span>' +
            '</label>' +
            '<button type="button" data-action="export-csv-active" class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap">' +
              MP.icon('download', 'w-3.5 h-3.5') + '<span>خروجی CSV</span>' +
            '</button>' +
          '</div>' +
        '</div>' +

        '<div class="overflow-x-auto max-h-[600px]">' +
          '<table class="w-full text-xs border-collapse">' +
            '<thead class="sticky top-0 z-20 bg-slate-100 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300">' +
              '<tr>' +
                '<th class="sticky right-0 z-30 bg-slate-100 dark:bg-slate-900 px-3 py-2.5 text-right font-semibold border-l border-slate-200 dark:border-slate-800 min-w-[210px]">' +
                  '<button type="button" data-action="grid-sort" data-sort="row" class="inline-flex items-center gap-1 cursor-pointer hover:text-slate-900 dark:hover:text-white"><span>مدل / جزء (ردیف)</span>' + MP.icon('arrowUpDown', 'w-3 h-3') + '</button>' +
                '</th>' +
                '<th class="px-3 py-2.5 text-right font-medium whitespace-nowrap">گروه · نوع</th>' +
                '<th class="px-3 py-2.5 text-right font-medium whitespace-nowrap">پک (N/O) ✎</th>' +
                '<th class="px-3 py-2.5 text-right font-medium whitespace-nowrap">' +
                  '<button type="button" data-action="grid-sort" data-sort="planned" class="inline-flex items-center gap-1 cursor-pointer"><span>تیراژ هدف (P/Q)</span>' + MP.icon('arrowUpDown', 'w-3 h-3') + '</button>' +
                '</th>' +
                (vis.mr_fabric
                  ? '<th class="px-3 py-2.5 text-right font-medium whitespace-nowrap">پارچه (W)</th>' +
                    '<th class="px-3 py-2.5 text-right font-medium whitespace-nowrap">قطعه/طاقه (AG)</th>' +
                    '<th class="px-3 py-2.5 text-right font-medium whitespace-nowrap">طاقه دقیق (AH)</th>' +
                    '<th class="px-3 py-2.5 text-right font-medium whitespace-nowrap"><button type="button" data-action="grid-sort" data-sort="rolls" class="inline-flex items-center gap-1 cursor-pointer"><span>طاقه گرد (AI)</span>' + MP.icon('arrowUpDown', 'w-3 h-3') + '</button></th>' +
                    '<th class="px-3 py-2.5 text-right font-medium whitespace-nowrap">تیراژ واقعی (AJ)</th>' +
                    '<th class="px-3 py-2.5 text-right font-medium whitespace-nowrap"><button type="button" data-action="grid-sort" data-sort="cost" class="inline-flex items-center gap-1 cursor-pointer"><span>هزینه پارچه (AM)</span>' + MP.icon('arrowUpDown', 'w-3 h-3') + '</button></th>'
                  : '') +
                (vis.ms_schedule
                  ? '<th class="px-3 py-2.5 text-right font-medium whitespace-nowrap">تأمین پارچه</th>' +
                    '<th class="px-3 py-2.5 text-right font-medium whitespace-nowrap">اولویت ✎</th>' +
                    '<th class="px-3 py-2.5 text-right font-medium whitespace-nowrap">تخصیص (CF:CI)</th>' +
                    '<th class="px-3 py-2.5 text-right font-medium whitespace-nowrap">تولید واقعی (CJ)</th>'
                  : '') +
                (vis.cr_capacity
                  ? '<th class="px-3 py-2.5 text-right font-medium whitespace-nowrap">برش (CM)</th>' +
                    '<th class="px-3 py-2.5 text-right font-medium whitespace-nowrap">دوخت داخل (EU)</th>' +
                    '<th class="px-3 py-2.5 text-right font-medium whitespace-nowrap">اتو (FO)</th>' +
                    '<th class="px-3 py-2.5 text-right font-medium whitespace-nowrap">هزینه عملیات (CR)</th>'
                  : '') +
                '<th class="px-3 py-2.5 text-right font-medium whitespace-nowrap">جزئیات ردیف</th>' +
              '</tr>' +
            '</thead>' +
            '<tbody class="divide-y divide-slate-100 dark:divide-slate-800/80">' + rowsHtml + '</tbody>' +
            tfootHtml +
          '</table>' +
        '</div>' +
      '</section>'
    );
  }

  function renderScenarioComparisonView(state) {
    var db = state.db;
    var activeScId = MP.store.getActiveScenarioId();
    var calculationMap = state.calculationMap;
    var ui = state.ui;

    var headerCols = db.scenarios.map(function (sc) {
      var isActive = sc.id === activeScId;
      var modeLabel = sc.scenarioMode === 'derived_plus_5'
        ? '<span class="text-[10px] px-1.5 py-0.5 rounded bg-blue-500/10 text-blue-600 dark:text-blue-400">مشتق O = N + 5</span>'
        : '<span class="text-[10px] px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-800 text-slate-500">مستقل</span>';
      var nameArea = ui.scenarioEditingId === sc.id
        ? '<div class="flex items-center gap-1">' +
            '<input type="text" data-focus-id="sc-rename-' + esc(sc.id) + '" data-action="sc-temp-name-input" value="' + esc(ui.scenarioTempName) + '" class="h-7 px-2 rounded bg-white dark:bg-slate-800 border border-blue-500 text-xs" />' +
            '<button type="button" data-action="sc-save-rename" data-scenario-id="' + esc(sc.id) + '" class="text-emerald-500 text-[11px]">ثبت</button>' +
          '</div>'
        : '<button type="button" data-action="sc-start-rename" data-scenario-id="' + esc(sc.id) + '" title="برای تغییر نام کلیک کنید" class="text-right hover:underline cursor-pointer">' + esc(sc.name) + '</button>';

      var activeArea = isActive
        ? '<span class="inline-flex items-center gap-1 text-[11px] text-emerald-600 dark:text-emerald-400">' + MP.icon('checkCircle2', 'w-3.5 h-3.5') + '<span>فعال</span></span>'
        : '<button type="button" data-action="sc-activate" data-scenario-id="' + esc(sc.id) + '" class="text-[11px] text-blue-600 dark:text-blue-400 hover:underline cursor-pointer">فعال‌سازی</button>';

      return '<th class="px-4 py-3 text-right font-semibold min-w-[230px]"><div class="flex items-center justify-between gap-2">' + nameArea + activeArea + '</div><div class="mt-1 font-normal">' + modeLabel + '</div></th>';
    }).join('');

    var snapshots = [];
    db.scenarios.forEach(function (sc) {
      (sc.snapshots || []).forEach(function (snap) {
        snapshots.push({ scName: sc.name, snap: snap });
      });
    });

    return (
      '<div class="space-y-6">' +
        '<div class="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">' +
          '<div class="flex flex-wrap items-center gap-2">' +
            '<input type="text" data-focus-id="sc-new-name" data-action="sc-new-name-input" value="' + esc(ui.scenarioNewName) + '" placeholder="نام سناریوی جدید جهت کپی..." aria-label="نام سناریوی جدید" class="h-9 px-3 rounded-lg text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 w-56" />' +
            '<button type="button" data-action="sc-duplicate" data-scenario-id="' + esc(activeScId) + '" class="h-9 px-3 rounded-lg text-xs font-medium bg-blue-600 hover:bg-blue-700 text-white inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap">' +
              MP.icon('copy', 'w-3.5 h-3.5') + '<span>کپی سناریوی فعال</span>' +
            '</button>' +
          '</div>' +
          '<div class="flex flex-wrap items-center gap-2">' +
            '<input type="text" data-focus-id="sc-snap-title" data-action="sc-snap-title-input" value="' + esc(ui.scenarioSnapshotTitle) + '" placeholder="عنوان اسنپ‌شات وضعیت فعلی..." aria-label="عنوان اسنپ‌شات" class="h-9 px-3 rounded-lg text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 w-52" />' +
            '<button type="button" data-action="sc-save-snapshot" class="h-9 px-3 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap">' +
              MP.icon('camera', 'w-3.5 h-3.5') + '<span>ثبت اسنپ‌شات</span>' +
            '</button>' +
          '</div>' +
        '</div>' +

        '<div class="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-x-auto">' +
          '<table class="w-full text-xs">' +
            '<thead class="bg-slate-50 dark:bg-slate-900/80 border-b border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300">' +
              '<tr><th class="px-4 py-3 text-right font-semibold min-w-[220px]">شاخص مقایسه‌ای</th>' + headerCols + '</tr>' +
            '</thead>' +
            '<tbody class="divide-y divide-slate-100 dark:divide-slate-800">' +
              '<tr><td class="px-4 py-3 font-medium text-slate-600 dark:text-slate-300">حالت محاسبه پک‌ها (N vs O)</td>' +
                db.scenarios.map(function (sc) {
                  if (sc.id === 'scenario-1') return '<td class="px-4 py-3 text-slate-500">مبنا (ستون N)</td>';
                  return '<td class="px-4 py-3">' +
                    '<select aria-label="حالت سناریو" data-action="sc-set-mode" data-scenario-id="' + esc(sc.id) + '" class="h-7 px-2 rounded bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs">' +
                      '<option value="derived_plus_5"' + (sc.scenarioMode === 'derived_plus_5' ? ' selected' : '') + '>مشتق خودکار (O = N + 5)</option>' +
                      '<option value="independent"' + (sc.scenarioMode !== 'derived_plus_5' ? ' selected' : '') + '>مستقل (ویرایش دستی)</option>' +
                    '</select>' +
                  '</td>';
                }).join('') +
              '</tr>' +
              '<tr><td class="px-4 py-3 font-medium text-slate-600 dark:text-slate-300">تعداد مدل‌های فعال (تک / ست)</td>' +
                db.scenarios.map(function (sc) {
                  var s = (calculationMap.get(sc.id) || {}).summary;
                  return '<td class="px-4 py-3 font-tech tabular-nums">' + MP.formatNumber(s && s.totalActiveModels) + ' مدل (' + (s ? s.totalSingleModels : 0) + ' تک · ' + (s ? s.totalSetModels : 0) + ' ست)</td>';
                }).join('') +
              '</tr>' +
              '<tr><td class="px-4 py-3 font-medium text-slate-600 dark:text-slate-300">تیراژ برنامه‌ریزی‌شده (قطعه)</td>' +
                db.scenarios.map(function (sc) {
                  var s = (calculationMap.get(sc.id) || {}).summary;
                  return '<td class="px-4 py-3 font-tech font-bold text-blue-600 dark:text-blue-400 tabular-nums">' + MP.formatNumber(s && s.totalPlannedPieces) + ' قطعه</td>';
                }).join('') +
              '</tr>' +
              '<tr><td class="px-4 py-3 font-medium text-slate-600 dark:text-slate-300">تیراژ واقعی متناسب با طاقه (AJ)</td>' +
                db.scenarios.map(function (sc) {
                  var s = (calculationMap.get(sc.id) || {}).summary;
                  return '<td class="px-4 py-3 font-tech font-bold text-teal-600 dark:text-teal-400 tabular-nums">' + MP.formatNumber(s && s.totalAchievablePieces, 2) + ' قطعه</td>';
                }).join('') +
              '</tr>' +
              '<tr><td class="px-4 py-3 font-medium text-slate-600 dark:text-slate-300">جمع طاقه‌های پارچه مورد نیاز</td>' +
                db.scenarios.map(function (sc) {
                  var s = (calculationMap.get(sc.id) || {}).summary;
                  var totalRolls = s ? s.fabricProcurementSummary.reduce(function (a, b) { return a + b.totalRolls; }, 0) : 0;
                  return '<td class="px-4 py-3 font-tech tabular-nums">' + MP.formatNumber(totalRolls) + ' طاقه</td>';
                }).join('') +
              '</tr>' +
              '<tr><td class="px-4 py-3 font-medium text-slate-600 dark:text-slate-300">کل مواد، ملزومات و بسته‌بندی (AM193)</td>' +
                db.scenarios.map(function (sc) {
                  var s = (calculationMap.get(sc.id) || {}).summary;
                  return '<td class="px-4 py-3 font-tech font-bold text-slate-900 dark:text-slate-100 tabular-nums">' + MP.formatBillionsToman(s && s.grandTotalMaterialsCost) + '</td>';
                }).join('') +
              '</tr>' +
              '<tr><td class="px-4 py-3 font-medium text-slate-600 dark:text-slate-300">هزینه عملیات داخل + برون‌سپاری CR</td>' +
                db.scenarios.map(function (sc) {
                  var s = (calculationMap.get(sc.id) || {}).summary;
                  var conv = s ? (s.totalInternalOperationCost || 0) + (s.totalExternalServiceCost || 0) : 0;
                  return '<td class="px-4 py-3 font-tech tabular-nums">' + MP.formatCurrencyToman(conv) + '</td>';
                }).join('') +
              '</tr>' +
              '<tr><td class="px-4 py-3 font-medium text-slate-600 dark:text-slate-300">توزیع هفتگی ثبت‌شده (W1..W4)</td>' +
                db.scenarios.map(function (sc) {
                  var s = (calculationMap.get(sc.id) || {}).summary;
                  var wSum = s ? s.totalWeeklyAllocated : 0;
                  var cov = s ? Math.round(s.weeklyCoveragePercent) : 0;
                  return '<td class="px-4 py-3 font-tech tabular-nums">' + MP.formatNumber(wSum) + ' قطعه <span class="text-slate-400">(' + cov + '٪)</span></td>';
                }).join('') +
              '</tr>' +
              '<tr><td class="px-4 py-3 font-medium text-slate-600 dark:text-slate-300">عملیات سناریو</td>' +
                db.scenarios.map(function (sc) {
                  return '<td class="px-4 py-3"><div class="flex items-center gap-2">' +
                    '<button type="button" data-action="sc-duplicate" data-scenario-id="' + esc(sc.id) + '" class="inline-flex items-center gap-1 px-2 py-1 rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer">' + MP.icon('copy', 'w-3 h-3') + '<span>تکثیر</span></button>' +
                    ((sc.isBaseline || sc.id === 'scenario-2')
                      ? '<button type="button" data-action="sc-reset-seed" data-scenario-id="' + esc(sc.id) + '" class="inline-flex items-center gap-1 px-2 py-1 rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer">' + MP.icon('rotateCcw', 'w-3 h-3') + '<span>بازنشانی</span></button>'
                      : '') +
                  '</div></td>';
                }).join('') +
              '</tr>' +
            '</tbody>' +
          '</table>' +
        '</div>' +

        (snapshots.length > 0
          ? '<section class="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-3">' +
              '<h3 class="text-xs font-bold text-slate-900 dark:text-slate-100">اسنپ‌شات‌های ذخیره‌شده سناریوها</h3>' +
              '<div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">' +
                snapshots.map(function (item) {
                  return '<div class="p-3 rounded-lg bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 text-xs space-y-1">' +
                    '<div class="font-semibold">' + esc(item.snap.name) + '</div>' +
                    '<div class="text-[11px] text-slate-500">' + esc(item.scName) + '</div>' +
                    '<div class="font-tech tabular-nums pt-1">هدف: ' + MP.formatNumber(item.snap.totalPlannedPieces) + ' · واقعی: ' + MP.formatNumber(item.snap.totalAchievablePieces, 1) + '</div>' +
                    '<div class="font-tech tabular-nums text-slate-500">کل هزینه: ' + MP.formatBillionsToman(item.snap.totalMaterialCost) + '</div>' +
                  '</div>';
                }).join('') +
              '</div>' +
            '</section>'
          : '') +
      '</div>'
    );
  }

  function renderMrpProcurementView(state) {
    var db = state.db;
    var activeScenarioId = MP.store.getActiveScenarioId();
    var calc = MP.store.getActiveCalculations();
    var summary = calc.summary;
    var componentResults = calc.componentResults;

    var s1Calc = state.calculationMap.get('scenario-1') || calc;
    var s2Calc = state.calculationMap.get('scenario-2');
    var parityChecks = activeScenarioId === 'scenario-1'
      ? MP.validateExcelParity(summary, componentResults, s2Calc && s2Calc.summary, s2Calc && s2Calc.componentResults)
      : MP.validateExcelParity(s1Calc.summary, s1Calc.componentResults, summary, componentResults);

    var totalRollsAll = summary.fabricProcurementSummary.reduce(function (a, b) { return a + b.totalRolls; }, 0);
    var acc = summary.accessoriesAndPackagingBudget;
    var pkgTotal = acc.cellophaneBudget + acc.labelBudget + acc.hangTagBudget + acc.safetyPinBudget;

    return (
      '<div class="space-y-6">' +
        '<div class="grid grid-cols-1 lg:grid-cols-2 gap-5">' +
          '<section class="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">' +
            '<div class="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">' +
              '<div>' +
                '<h2 class="text-sm font-bold text-slate-900 dark:text-slate-100">خلاصه مالی پارچه و ضریب ۲۰٪ کشبافت عمومی</h2>' +
                '<p class="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">منطبق با ناحیه جمع کاربرگ MP 5-6-7 (ردیف‌های ۱۸۳ تا ۱۹۳)</p>' +
              '</div>' +
            '</div>' +
            '<div class="space-y-2.5 text-xs">' +
              '<div class="flex items-center justify-between py-1.5 border-b border-slate-100 dark:border-slate-800/70"><span>مبلغ خرید کتان (AM184)</span><span class="font-tech tabular-nums">' + MP.formatCurrencyToman(summary.fabricBreakdown.wovenCottonLinenCost) + '</span></div>' +
              '<div class="flex items-center justify-between py-1.5 border-b border-slate-100 dark:border-slate-800/70"><span>مبلغ خرید پنبه یکرو (AM185)</span><span class="font-tech tabular-nums">' + MP.formatCurrencyToman(summary.fabricBreakdown.singleJerseyCost) + '</span></div>' +
              '<div class="flex items-center justify-between py-1.5 border-b border-slate-100 dark:border-slate-800/70"><span>مبلغ خرید کشبافت اختصاصی (AM186)</span><span class="font-tech tabular-nums">' + MP.formatCurrencyToman(summary.fabricBreakdown.dedicatedRibbingCost) + '</span></div>' +
              '<div class="flex items-center justify-between py-1.5 border-b border-slate-100 dark:border-slate-800/70"><span>مبلغ خرید دورس و سلانیک/سایر (AM187)</span><span class="font-tech tabular-nums">' + MP.formatCurrencyToman(summary.fabricBreakdown.fleeceAndSelanikCost) + '</span></div>' +
              '<div class="flex items-center justify-between py-1.5 border-b border-slate-100 dark:border-slate-800/70 font-medium"><span>جمع سرمایه پارچه اصلی (AM183)</span><span class="font-tech tabular-nums">' + MP.formatCurrencyToman(summary.totalPrimaryFabricCost) + '</span></div>' +
              '<div class="flex items-center justify-between py-1.5 border-b border-slate-100 dark:border-slate-800/70 text-blue-600 dark:text-blue-400"><span>کشبافت عمومی (۲۰٪ مبلغ دورس — AM188)</span><span class="font-tech tabular-nums">' + MP.formatCurrencyToman(summary.fabricBreakdown.generalRibbing20PercentCost) + '</span></div>' +
              '<div class="flex items-center justify-between py-2 font-bold text-sm text-slate-900 dark:text-slate-100"><span>جمع کل پارچه (AM189)</span><span class="font-tech tabular-nums">' + MP.formatCurrencyToman(summary.fabricBreakdown.totalFabricWithRibbing) + '</span></div>' +
            '</div>' +
          '</section>' +

          '<section class="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">' +
            '<div class="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">' +
              '<div>' +
                '<h2 class="text-sm font-bold text-slate-900 dark:text-slate-100">بودجه مرجع اکسل (AM191) در برابر محاسبه پویای BOM</h2>' +
                '<p class="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">تفکیک بودجه تجمیعی اکسل از اقلام BOM ردیفی و هزینه‌های داخلی/برون‌سپاری</p>' +
              '</div>' +
              '<label class="inline-flex items-center gap-2 text-xs cursor-pointer">' +
                '<input type="checkbox" data-action="toggle-waste-allowance"' + (db.preferences.applyWasteAllowance ? ' checked' : '') + ' class="rounded border-slate-300" />' +
                '<span>اعمال پرت BOM</span>' +
              '</label>' +
            '</div>' +
            '<div class="space-y-2 text-xs">' +
              '<div class="flex items-center justify-between py-1.5 border-b border-slate-100 dark:border-slate-800/70"><span>کل نخ، زیپ و دکمه (AS187 · بودجه مرجع)</span><span class="font-tech tabular-nums">' + MP.formatCurrencyToman(acc.threadZipButtonBudget) + '</span></div>' +
              '<div class="flex items-center justify-between py-1.5 border-b border-slate-100 dark:border-slate-800/70"><span>کش (AW184 · بودجه مرجع)</span><span class="font-tech tabular-nums">' + MP.formatCurrencyToman(acc.elasticBudget) + '</span></div>' +
              '<div class="flex items-center justify-between py-1.5 border-b border-slate-100 dark:border-slate-800/70"><span>مارک سایز و انگیزشی (AY184 · بودجه مرجع)</span><span class="font-tech tabular-nums">' + MP.formatCurrencyToman(acc.sizeLabelBudget) + '</span></div>' +
              '<div class="flex items-center justify-between py-1.5 border-b border-slate-100 dark:border-slate-800/70"><span>بسته‌بندی (سلفون، لیبل، کارت آویز، سنجاق)</span><span class="font-tech tabular-nums">' + MP.formatCurrencyToman(pkgTotal) + '</span></div>' +
              '<div class="flex items-center justify-between py-1.5 border-b border-slate-100 dark:border-slate-800/70 text-blue-600 dark:text-blue-400"><span>مصرف نخ محاسبه‌شده ردیفی (AQ184)</span><span class="font-tech tabular-nums">' + MP.formatNumber(acc.calculatedThreadMeters) + ' متر</span></div>' +
              '<div class="flex items-center justify-between py-1.5 border-b border-slate-100 dark:border-slate-800/70"><span>جمع محاسباتی اقلام BOM ردیفی (بر اساس نرخ متریال)</span><span class="font-tech tabular-nums">' + MP.formatCurrencyToman(acc.calculatedDynamicBomTotal || 0) + '</span></div>' +
              '<div class="flex items-center justify-between py-1.5 border-b border-slate-100 dark:border-slate-800/70 text-amber-600 dark:text-amber-400"><span>اختلاف بودجه مرجع AM191 و BOM تفکیکی</span><span class="font-tech tabular-nums">' + MP.formatCurrencyToman(Math.abs(acc.bomVarianceVsReference || 0)) + '</span></div>' +
              (acc.extraBomCost > 0
                ? '<div class="flex items-center justify-between py-1.5 border-b border-slate-100 dark:border-slate-800/70 text-blue-600 dark:text-blue-400"><span>اقلام BOM جدید افزوده‌شده توسط کاربر</span><span class="font-tech tabular-nums">' + MP.formatCurrencyToman(acc.extraBomCost) + '</span></div>'
                : '') +
              '<div class="flex items-center justify-between py-1.5 border-b border-slate-100 dark:border-slate-800/70 text-slate-500"><span>هزینه عملیات داخلی (EX) و برون‌سپاری خدمات (CR)</span><span class="font-tech tabular-nums">' + MP.formatCurrencyToman((summary.totalInternalOperationCost || 0) + (summary.totalExternalServiceCost || 0)) + '</span></div>' +
              '<div class="flex items-center justify-between py-2 font-bold text-sm text-teal-600 dark:text-teal-400"><span>کل سرمایه مواد و ملزومات (AM193)</span><span class="font-tech tabular-nums">' + MP.formatCurrencyToman(summary.grandTotalMaterialsCost) + '</span></div>' +
            '</div>' +
          '</section>' +
        '</div>' +

        '<section class="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">' +
          '<div class="p-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">' +
            '<div>' +
              '<h3 class="text-sm font-bold text-slate-900 dark:text-slate-100">برنامه تجمیعی خرید و سفارش پارچه (ستون‌های CD/CE و بانک تأمین‌کنندگان Data)</h3>' +
              '<p class="text-[11px] text-slate-500 mt-0.5">تفکیک طاقه‌های خرید آماده، سفارش تولید و فهرست تأمین‌کنندگان تاییدشده</p>' +
            '</div>' +
            '<span class="text-xs font-tech tabular-nums text-slate-500">جمع کل: ' + MP.formatNumber(totalRollsAll) + ' طاقه</span>' +
          '</div>' +
          '<div class="overflow-x-auto">' +
            '<table class="w-full text-xs">' +
              '<thead class="bg-slate-50 dark:bg-slate-900/80 border-b border-slate-200 dark:border-slate-800 text-slate-500">' +
                '<tr><th class="px-4 py-2.5 text-right font-medium">نوع پارچه</th><th class="px-4 py-2.5 text-right font-medium">جمع طاقه</th><th class="px-4 py-2.5 text-right font-medium">خرید آماده (CD)</th><th class="px-4 py-2.5 text-right font-medium">سفارش تولید (CE)</th><th class="px-4 py-2.5 text-right font-medium">برآورد مبلغ کل</th><th class="px-4 py-2.5 text-right font-medium">تأمین‌کنندگان (Data)</th><th class="px-4 py-2.5 text-right font-medium">وضعیت</th></tr>' +
              '</thead>' +
              '<tbody class="divide-y divide-slate-100 dark:divide-slate-800">' +
                summary.fabricProcurementSummary.map(function (row) {
                  var modeText = row.procurementMode === 'buy_ready' ? 'خرید آماده' : row.procurementMode === 'order' ? 'سفارش‌گذاری' : row.procurementMode === 'unspecified' ? 'نامشخص' : 'ترکیبی';
                  var supText = row.suppliers && row.suppliers.length > 0 ? row.suppliers.join('، ') : '—';
                  return '<tr>' +
                    '<td class="px-4 py-2.5 font-semibold text-slate-900 dark:text-slate-100">' + esc(row.fabricType) + '</td>' +
                    '<td class="px-4 py-2.5 font-tech tabular-nums font-semibold">' + MP.formatNumber(row.totalRolls) + ' طاقه</td>' +
                    '<td class="px-4 py-2.5 font-tech tabular-nums text-emerald-600 dark:text-emerald-400">' + MP.formatNumber(row.buyReadyRolls) + ' <span class="text-[10px] text-slate-400">(' + MP.formatMillionsToman(row.buyReadyCost) + ')</span></td>' +
                    '<td class="px-4 py-2.5 font-tech tabular-nums text-blue-600 dark:text-blue-400">' + MP.formatNumber(row.orderRolls) + ' <span class="text-[10px] text-slate-400">(' + MP.formatMillionsToman(row.orderCost) + ')</span></td>' +
                    '<td class="px-4 py-2.5 font-tech tabular-nums">' + MP.formatCurrencyToman(row.totalCost) + '</td>' +
                    '<td class="px-4 py-2.5 text-slate-600 dark:text-slate-300">' + esc(supText) + '</td>' +
                    '<td class="px-4 py-2.5 whitespace-nowrap">' +
                      (row.hasWarning
                        ? '<span class="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400">' + MP.icon('alertTriangle', 'w-3.5 h-3.5') + '<span>' + modeText + '</span></span>'
                        : '<span class="text-slate-600 dark:text-slate-300">' + modeText + '</span>') +
                    '</td>' +
                  '</tr>';
                }).join('') +
              '</tbody>' +
              '<tfoot class="bg-slate-50 dark:bg-slate-900/80 border-t border-slate-200 dark:border-slate-800 font-bold">' +
                '<tr>' +
                  '<td class="px-4 py-2.5">جمع کل تدارکات پارچه</td>' +
                  '<td class="px-4 py-2.5 font-tech tabular-nums">' + MP.formatNumber(summary.fabricProcurementTotals.totalRolls) + ' طاقه</td>' +
                  '<td class="px-4 py-2.5 font-tech tabular-nums text-emerald-600 dark:text-emerald-400">' + MP.formatNumber(summary.fabricProcurementTotals.buyReadyRolls) + ' طاقه (' + MP.formatBillionsToman(summary.fabricProcurementTotals.buyReadyCost) + ')</td>' +
                  '<td class="px-4 py-2.5 font-tech tabular-nums text-blue-600 dark:text-blue-400">' + MP.formatNumber(summary.fabricProcurementTotals.orderRolls) + ' طاقه (' + MP.formatBillionsToman(summary.fabricProcurementTotals.orderCost) + ')</td>' +
                  '<td class="px-4 py-2.5 font-tech tabular-nums">' + MP.formatCurrencyToman(summary.fabricProcurementTotals.totalCost) + '</td>' +
                  '<td class="px-4 py-2.5" colspan="2"></td>' +
                '</tr>' +
              '</tfoot>' +
            '</table>' +
          '</div>' +
        '</section>' +

        '<section class="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">' +
          '<div class="flex items-center justify-between">' +
            '<div class="flex items-center gap-2">' + MP.icon('info', 'w-4 h-4 text-blue-500') + '<h3 class="text-sm font-bold text-slate-900 dark:text-slate-100">ممیزی زنده انطباق فرمول‌ها با مرجع اکسل (سناریو ۱ و ۲)</h3></div>' +
            '<span class="text-xs text-slate-500">' + parityChecks.filter(function (c) { return c.passed; }).length + ' از ' + parityChecks.length + ' شاخص منطبق</span>' +
          '</div>' +
          '<div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">' +
            parityChecks.map(function (c) {
              return '<div class="p-3 rounded-lg bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 text-xs flex items-start justify-between gap-2">' +
                '<div><div class="font-medium text-slate-800 dark:text-slate-200">' + esc(c.label) + '</div><div class="text-[11px] font-tech text-slate-500 mt-0.5">' + esc(c.excelReference) + ' · فعلی: ' + MP.formatNumber(c.actualValue, 2) + '</div></div>' +
                '<span class="inline-flex items-center gap-1 text-[11px] font-medium shrink-0 ' + (c.passed ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-500') + '">' +
                  MP.icon('checkCircle2', 'w-3.5 h-3.5') + '<span>' + (c.passed ? 'منطبق' : 'تغییریافته') + '</span>' +
                '</span>' +
              '</div>';
            }).join('') +
          '</div>' +
        '</section>' +
      '</div>'
    );
  }

  function renderWeeklyAllocationView(state) {
    var db = state.db;
    var calc = MP.store.getActiveCalculations();
    var summary = calc.summary;
    var componentResults = calc.componentResults;
    var planById = new Map(db.planItems.map(function (pi) { return [pi.id, pi]; }));
    var period = MP.store.getActivePeriod();
    var overAllocatedRows = componentResults.filter(function (r) { return r.weeklyStatus === 'over_allocated'; });
    var allocMethod = (db.preferences && db.preferences.weeklyAllocationMethod) || 'priority_capacity_balanced';

    var capCards = [
      {
        title: 'ظرفیت واحد برش داخل',
        req: summary.capacitySummary.cuttingHoursRequired,
        avail: summary.capacitySummary.cuttingHoursAvailable,
        nomAvail: summary.capacitySummary.cuttingNominalHoursAvailable,
        prov: summary.capacitySummary.includeSuggestedCrAssumptions ? 'شامل فرضیات تاییدنشده' : 'فقط داده‌های معتبر اکسل/کاربر',
      },
      {
        title: 'ظرفیت خط دوخت داخل',
        req: summary.capacitySummary.internalSewingHoursRequired,
        avail: summary.capacitySummary.internalSewingHoursAvailable,
        nomAvail: summary.capacitySummary.internalSewingNominalHoursAvailable,
        prov: 'تاییدشده اکسل: ' + MP.formatNumber(summary.capacitySummary.verifiedSewingHoursRequired, 2) + ' س (EU184)',
      },
      {
        title: 'ظرفیت واحد اتو و بسته‌بندی',
        req: summary.capacitySummary.ironingHoursRequired,
        avail: summary.capacitySummary.ironingHoursAvailable,
        nomAvail: summary.capacitySummary.ironingNominalHoursAvailable,
        prov: summary.capacitySummary.ironingHoursRequired === 0 ? 'ستون FN در اکسل خالی است' : 'نرخ فعال اعمال شده',
      },
    ].map(function (cap) {
      var pct = cap.avail > 0 ? Math.min(100, (cap.req / cap.avail) * 100) : 0;
      var overloaded = cap.req > cap.avail;
      return (
        '<div class="p-4 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 space-y-2.5">' +
          '<div class="flex items-center justify-between text-xs font-semibold">' +
            '<span>' + esc(cap.title) + '</span>' +
            '<span class="' + (overloaded ? 'text-red-500' : 'text-emerald-600 dark:text-emerald-400') + '">' + (overloaded ? 'اضافه‌بار' : 'در محدوده مجاز') + '</span>' +
          '</div>' +
          '<div class="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">' +
            '<div class="h-full rounded-full ' + (overloaded ? 'bg-red-500' : 'bg-blue-600') + '" style="width: ' + pct + '%"></div>' +
          '</div>' +
          '<div class="flex items-center justify-between text-[11px] text-slate-500 font-tech tabular-nums">' +
            '<span>مصرف CR: ' + MP.formatNumber(cap.req, 2) + ' ساعت</span>' +
            '<span>موثر: ' + MP.formatNumber(cap.avail, 1) + ' از ' + MP.formatNumber(cap.nomAvail, 0) + ' س</span>' +
          '</div>' +
          '<div class="text-[10px] text-slate-400">' + esc(cap.prov) + '</div>' +
        '</div>'
      );
    }).join('');

    var rowsHtml = componentResults.map(function (r) {
      var item = planById.get(r.planItemId);
      if (!item) return '';
      var weekInputs = ['week1', 'week2', 'week3', 'week4'].map(function (wk, idx) {
        return '<td class="px-3 py-2">' +
          '<input type="number" min="0" data-focus-id="wk-' + esc(item.id) + '-' + wk + '" data-action="weekly-input-change" data-plan-item-id="' + esc(item.id) + '" data-week-key="' + wk + '" aria-label="' + esc(r.productName) + ' هفته ' + (idx + 1) + '" value="' + item.weeklyAllocation[wk] + '" class="w-20 h-7 px-2 rounded text-xs font-tech tabular-nums bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700" />' +
        '</td>';
      }).join('');

      var deltaHtml = r.weeklyStatus === 'over_allocated'
        ? '<span class="text-red-600 dark:text-red-400 font-semibold">مازاد +' + MP.formatNumber(r.weeklyDelta) + '</span>'
        : r.weeklyStatus === 'balanced'
        ? '<span class="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400">' + MP.icon('checkCircle2', 'w-3.5 h-3.5') + '<span>متعادل</span></span>'
        : '<span class="text-amber-600 dark:text-amber-400">مانده ' + MP.formatNumber(-r.weeklyDelta) + '</span>';

      var actionBtn = r.weeklyStatus === 'over_allocated'
        ? '<button type="button" data-action="weekly-fix-overflow" data-plan-item-id="' + esc(item.id) + '" data-target-pieces="' + r.componentTargetPieces + '" class="px-2.5 py-1 rounded bg-red-600 hover:bg-red-700 text-white text-[11px] font-medium cursor-pointer">اصلاح به سقف هدف</button>'
        : '<button type="button" data-action="weekly-auto-row" data-plan-item-id="' + esc(item.id) + '" data-target-pieces="' + r.componentTargetPieces + '" class="px-2.5 py-1 rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-[11px] cursor-pointer">تقسیم متوازن</button>';

      return (
        '<tr class="' + (r.weeklyStatus === 'over_allocated' ? 'bg-red-50/40 dark:bg-red-950/20' : '') + '">' +
          '<td class="px-3 py-2"><div class="font-semibold text-slate-900 dark:text-slate-100">' + esc(r.productName) + '</div><div class="text-[11px] text-slate-500">' + esc(r.componentName) + '</div></td>' +
          '<td class="px-3 py-2 font-tech font-semibold tabular-nums">' + MP.formatNumber(r.componentTargetPieces) + '</td>' +
          weekInputs +
          '<td class="px-3 py-2 font-tech tabular-nums whitespace-nowrap text-emerald-600 dark:text-emerald-400">' + (r.cjHasExecution ? MP.formatNumber(r.cjActualProduced) : '—') + '</td>' +
          '<td class="px-3 py-2 font-tech tabular-nums whitespace-nowrap">' + deltaHtml + '</td>' +
          '<td class="px-3 py-2 whitespace-nowrap">' + actionBtn + '</td>' +
        '</tr>'
      );
    }).join('');

    var weeklyCapCards = (summary.weeklyCapacityLoad || []).map(function (wk) {
      var bars = [
        { name: 'برش', req: wk.cuttingHoursRequired, avail: wk.cuttingHoursAvailable },
        { name: 'دوخت داخل', req: wk.sewingHoursRequired, avail: wk.sewingHoursAvailable },
        { name: 'اتو', req: wk.ironingHoursRequired, avail: wk.ironingHoursAvailable },
      ].map(function (b) {
        var pct = b.avail > 0 ? Math.min(100, (b.req / b.avail) * 100) : 0;
        var over = b.req > b.avail;
        return '<div class="space-y-1">' +
          '<div class="flex justify-between text-[11px] font-tech tabular-nums"><span class="font-sans text-slate-600 dark:text-slate-300">' + b.name + '</span><span class="' + (over ? 'text-red-500 font-bold' : 'text-slate-500') + '">' + MP.formatNumber(b.req, 1) + ' / ' + MP.formatNumber(b.avail, 1) + ' س</span></div>' +
          '<div class="h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden"><div class="h-full rounded-full ' + (over ? 'bg-red-500' : 'bg-teal-500') + '" style="width: ' + pct + '%"></div></div>' +
        '</div>';
      }).join('');

      return '<div class="p-4 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 space-y-3">' +
        '<div class="flex items-center justify-between gap-2">' +
          '<div><div class="text-xs font-bold text-slate-900 dark:text-slate-100">' + esc(wk.label) + '</div><div class="text-[11px] font-tech text-slate-500">برنامه: ' + MP.formatNumber(wk.allocatedPieces) + ' · واقعی CJ: ' + MP.formatNumber(wk.actualPieces) + '</div></div>' +
          '<label class="flex items-center gap-1 text-[11px] text-slate-500"><span>روز کاری:</span><input type="number" min="1" max="10" data-focus-id="wk-days-' + wk.weekIndex + '" data-action="week-days-change" data-week-index="' + wk.weekIndex + '" value="' + wk.workingDays + '" aria-label="روز کاری ' + esc(wk.label) + '" class="w-12 h-7 px-1.5 rounded bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-tech text-center" /></label>' +
        '</div>' +
        '<div class="space-y-2">' + bars + '</div>' +
      '</div>';
    }).join('');

    return (
      '<div class="space-y-6">' +
        '<div class="grid grid-cols-1 md:grid-cols-3 gap-4">' + capCards + '</div>' +
        '<section class="space-y-2.5">' +
          '<h3 class="text-xs font-bold text-slate-700 dark:text-slate-300">تراز بار ظرفیت هفتگی (ساعت مورد نیاز در برابر روزهای کاری هفته ۱ تا ۴)</h3>' +
          '<div class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">' + weeklyCapCards + '</div>' +
        '</section>' +
        (summary.weeklyCoveragePercent < 99.5
          ? '<div class="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800/60 flex flex-wrap items-center justify-between gap-3 text-xs text-amber-800 dark:text-amber-200">' +
              '<div><strong>پوشش ناقص برنامه هفتگی (' + MP.formatNumber(summary.weeklyCoveragePercent, 1) + '٪):</strong> ' + MP.formatNumber(summary.totalWeeklyAllocated) + ' از ' + MP.formatNumber(summary.totalPlannedPieces) + ' قطعه در هفته‌های ۱ تا ۴ زمان‌بندی شده است (' + summary.unallocatedCount + ' ردیف تخصیص‌نشده).</div>' +
              '<button type="button" data-action="weekly-distribute-all" class="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-medium cursor-pointer">زمان‌بندی خودکار ردیف‌های خالی</button>' +
            '</div>'
          : '') +
        (overAllocatedRows.length > 0
          ? '<div role="alert" class="p-4 rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-red-800 dark:text-red-200">' +
              '<div class="flex items-start gap-2.5">' +
                MP.icon('alertTriangle', 'w-4 h-4 shrink-0 mt-0.5 text-red-600 dark:text-red-400') +
                '<div><div class="font-bold">هشدار بیش‌تخصیصی هفتگی در ' + overAllocatedRows.length + ' ردیف</div>' +
                '<div class="mt-0.5 opacity-90">جمع تخصیص هفته‌های ۱ تا ۴ از تیراژ هدف ماهانه فراتر رفته است. سیستم مقادیر را به صورت پنهانی برش نمی‌دهد؛ لطفاً مقدار مازاد را اصلاح کنید.</div></div>' +
              '</div>' +
            '</div>'
          : '') +
        '<section class="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">' +
          '<div class="p-4 border-b border-slate-200 dark:border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-3">' +
            '<div>' +
              '<h2 class="text-sm font-bold text-slate-900 dark:text-slate-100">تخصیص تولید در ۴ سبد هفتگی (ستون‌های CF تا CI) و اتصال CJ</h2>' +
              '<p class="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">هفته ۱ (' + MP.formatNumber(summary.weeklyTotals.week1) + ') · هفته ۲ (' + MP.formatNumber(summary.weeklyTotals.week2) + ') · هفته ۳ (' + MP.formatNumber(summary.weeklyTotals.week3) + ') · هفته ۴ (' + MP.formatNumber(summary.weeklyTotals.week4) + ')</p>' +
            '</div>' +
            '<div class="flex flex-wrap items-center gap-2">' +
              '<select aria-label="الگوریتم توزیع هفتگی" id="weekly-alloc-method-select" class="h-8 px-2.5 rounded-lg text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700">' +
                '<option value="priority_capacity_balanced"' + (allocMethod === 'priority_capacity_balanced' ? ' selected' : '') + '>اولویت + ظرفیت باقی‌مانده + روز کاری</option>' +
                '<option value="equal_split"' + (allocMethod === 'equal_split' ? ' selected' : '') + '>تقسیم مساوی ۴ هفته‌ای</option>' +
              '</select>' +
              '<button type="button" data-action="weekly-distribute-all" class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-900 dark:bg-blue-600 text-white hover:opacity-90 cursor-pointer whitespace-nowrap">' +
                MP.icon('split', 'w-3.5 h-3.5') + '<span>توزیع ردیف‌های تخصیص‌نشده</span>' +
              '</button>' +
              '<button type="button" data-action="weekly-distribute-force-all" class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap">' +
                '<span>بازتوزیع کامل ۴۳ ردیف</span>' +
              '</button>' +
            '</div>' +
          '</div>' +
          '<div class="overflow-x-auto max-h-[540px]">' +
            '<table class="w-full text-xs">' +
              '<thead class="sticky top-0 z-10 bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 text-slate-500">' +
                '<tr><th class="px-3 py-2.5 text-right font-medium">مدل / جزء</th><th class="px-3 py-2.5 text-right font-medium">هدف ماهانه (قطعه)</th>' +
                  (period ? period.weeks.map(function (w) {
                    return '<th class="px-3 py-2.5 text-right font-medium"><div>' + esc(w.label) + '</div><div class="text-[10px] font-normal text-slate-400">' + esc(w.startDateLabel) + ' تا ' + esc(w.endDateLabel) + '</div></th>';
                  }).join('') : '') +
                  '<th class="px-3 py-2.5 text-right font-medium">تولید واقعی (CJ)</th><th class="px-3 py-2.5 text-right font-medium">مانده / مازاد</th><th class="px-3 py-2.5 text-right font-medium">عملیات</th></tr>' +
              '</thead>' +
              '<tbody class="divide-y divide-slate-100 dark:divide-slate-800">' + rowsHtml + '</tbody>' +
            '</table>' +
          '</div>' +
        '</section>' +
      '</div>'
    );
  }

  function renderPlanRowDrawer(state) {
    var piId = state.ui.planningDrawerPlanItemId;
    if (!piId) return '';
    var db = state.db;
    var planItem = db.planItems.find(function (pi) { return pi.id === piId; });
    if (!planItem) return '';
    var product = db.products.find(function (p) { return p.id === planItem.productId; });
    var comp = db.components.find(function (c) { return c.id === planItem.componentId; });
    var calc = MP.store.getActiveCalculations();
    var res = calc.componentResults.find(function (r) { return r.planItemId === piId; });
    if (!product || !comp || !res) return '';

    return (
      '<div class="fixed inset-0 z-50 flex justify-end bg-slate-950/50 backdrop-blur-xs" data-action="close-plan-row-drawer">' +
        '<aside role="dialog" aria-modal="true" aria-label="جزئیات کامل ردیف برنامه کل" class="w-full max-w-lg bg-white dark:bg-[#111827] border-r border-slate-200 dark:border-slate-800 h-full flex flex-col shadow-2xl overflow-hidden" data-stop-propagation="1">' +
          '<div class="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">' +
            '<div>' +
              '<div class="text-[11px] font-tech text-blue-600 dark:text-blue-400">ردیف #' + product.rowIndex + ' · ' + esc(product.group) + ' (' + esc(product.productType) + ')</div>' +
              '<h2 class="text-sm font-bold text-slate-900 dark:text-slate-100">' + esc(product.name) + ' — ' + esc(comp.name) + '</h2>' +
            '</div>' +
            '<button type="button" data-action="close-plan-row-drawer" aria-label="بستن جزئیات ردیف" class="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800">' + MP.icon('x', 'w-4 h-4') + '</button>' +
          '</div>' +
          '<div class="p-5 overflow-y-auto flex-1 space-y-5 text-xs">' +
            '<div class="space-y-3 p-3.5 rounded-xl bg-blue-50/50 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-800/60">' +
              '<div class="flex items-center justify-between"><span class="font-bold text-blue-700 dark:text-blue-300">۱. فیلدهای قابل تنظیم برنامه (ورودی کاربر)</span><span class="text-[10px] text-slate-500">اتصال خودکار اجزای ست</span></div>' +
              '<div class="grid grid-cols-2 gap-3">' +
                '<label class="space-y-1"><span class="text-slate-500 block">تعداد پک (N/O)</span><input type="number" min="0" data-focus-id="prd-packs" data-action="grid-change-packs" data-plan-item-id="' + esc(planItem.id) + '" value="' + res.plannedPacks + '" class="w-full h-8 px-2.5 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-tech" /></label>' +
                '<label class="space-y-1"><span class="text-slate-500 block">اولویت تولید</span><select data-action="grid-change-priority" data-plan-item-id="' + esc(planItem.id) + '" class="w-full h-8 px-2 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700"><option value="1"' + (planItem.priority === 1 ? ' selected' : '') + '>۱ · بالا</option><option value="2"' + (planItem.priority === 2 ? ' selected' : '') + '>۲ · متوسط</option><option value="3"' + (planItem.priority === 3 ? ' selected' : '') + '>۳ · عادی</option></select></label>' +
                '<label class="space-y-1"><span class="text-slate-500 block">روش تأمین پارچه (CD/CE)</span><select data-action="plan-drawer-comp-select" data-comp-id="' + esc(comp.id) + '" data-field="procurementMode" class="w-full h-8 px-2 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700"><option value="buy_ready"' + (comp.procurementMode === 'buy_ready' ? ' selected' : '') + '>خرید آماده (CD)</option><option value="order"' + (comp.procurementMode === 'order' ? ' selected' : '') + '>سفارش تولید (CE)</option></select></label>' +
                '<label class="space-y-1"><span class="text-slate-500 block">قیمت واحد پارچه (AL)</span><input type="number" step="1000" min="0" data-focus-id="prd-price" data-action="plan-drawer-comp-num" data-comp-id="' + esc(comp.id) + '" data-field="fabricUnitPrice" value="' + comp.fabricUnitPrice + '" class="w-full h-8 px-2.5 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-tech" /></label>' +
              '</div>' +
              '<div class="grid grid-cols-4 gap-2 pt-1">' +
                ['week1', 'week2', 'week3', 'week4'].map(function (wk, idx) {
                  return '<label class="space-y-1"><span class="text-[10px] text-slate-500 block">هفته ' + (idx + 1) + '</span><input type="number" min="0" data-focus-id="prd-' + wk + '" data-action="weekly-input-change" data-plan-item-id="' + esc(planItem.id) + '" data-week-key="' + wk + '" value="' + planItem.weeklyAllocation[wk] + '" class="w-full h-8 px-2 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-tech" /></label>';
                }).join('') +
              '</div>' +
            '</div>' +

            '<div class="space-y-2">' +
              '<div class="flex items-center justify-between"><h3 class="font-bold text-slate-800 dark:text-slate-200">۲. خروجی‌های MR و بهای تمام‌شده جزء</h3><span class="text-[10px] text-emerald-600 dark:text-emerald-400">محاسبه دقیق</span></div>' +
              '<div class="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">' +
                '<div class="flex justify-between px-3 py-2"><span class="text-slate-500">تیراژ هدف این جزء (P/Q)</span><span class="font-tech font-bold">' + MP.formatNumber(res.componentTargetPieces) + ' قطعه</span></div>' +
                '<div class="flex justify-between px-3 py-2"><span class="text-slate-500">طاقه دقیق / گرد INT+1 (AH / AI)</span><span class="font-tech">' + MP.formatNumber(res.requiredRollsExact, 2) + ' / <strong class="text-blue-600 dark:text-blue-400">' + MP.formatNumber(res.requiredRollsRounded) + '</strong></span></div>' +
                '<div class="flex justify-between px-3 py-2"><span class="text-slate-500">تیراژ واقعی (AJ) / تولید ثبت‌شده (CJ)</span><span class="font-tech font-bold text-teal-600 dark:text-teal-400">' + MP.formatNumber(res.achievablePieces, 1) + ' / ' + (res.cjHasExecution ? MP.formatNumber(res.cjActualProduced) : 'ثبت نشده') + '</span></div>' +
                '<div class="flex justify-between px-3 py-2"><span class="text-slate-500">سرمایه پارچه (AM)</span><span class="font-tech font-bold">' + MP.formatCurrencyToman(res.fabricCost) + '</span></div>' +
                '<div class="flex justify-between px-3 py-2"><span class="text-slate-500">هزینه BOM ردیفی</span><span class="font-tech">' + MP.formatCurrencyToman(res.bomCost || 0) + '</span></div>' +
                '<div class="flex justify-between px-3 py-2"><span class="text-slate-500">هزینه عملیات داخلی (EX = AJ × EW)</span><span class="font-tech">' + MP.formatCurrencyToman(res.internalOperationCost || 0) + '</span></div>' +
                '<div class="flex justify-between px-3 py-2"><span class="text-slate-500">هزینه برون‌سپاری و خدمات</span><span class="font-tech">' + MP.formatCurrencyToman(res.externalServiceCost || 0) + '</span></div>' +
                '<div class="flex justify-between px-3 py-2 bg-slate-50 dark:bg-slate-900 font-bold"><span>جمع بهای برآوردی این جزء</span><span class="font-tech text-blue-600 dark:text-blue-400">' + MP.formatCurrencyToman(res.totalComponentCost || res.fabricCost) + '</span></div>' +
              '</div>' +
            '</div>' +

            '<div class="space-y-2">' +
              '<div class="flex items-center justify-between"><h3 class="font-bold text-slate-800 dark:text-slate-200">۳. نیازمندی‌های ظرفیت CR و منشأ داده</h3><span class="text-[10px] text-slate-500">CL..FO</span></div>' +
              '<div class="grid grid-cols-3 gap-2">' +
                '<div class="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800"><div class="text-[10px] text-slate-500 flex items-center justify-between"><span>برش</span>' + renderProvenanceBadge(res.cuttingProvenance) + '</div><div class="font-tech font-bold mt-1">' + (res.cuttingHours !== null ? MP.formatNumber(res.cuttingHours, 2) + ' س' : 'داده ناکافی') + '</div></div>' +
                '<div class="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800"><div class="text-[10px] text-slate-500 flex items-center justify-between"><span>دوخت</span>' + renderProvenanceBadge(res.sewingProvenance) + '</div><div class="font-tech font-bold mt-1">' + (res.sewingHours !== null ? MP.formatNumber(res.sewingHours, 2) + ' س' : (res.sewingMode === 'external' ? 'برون‌سپاری' : 'داده ناکافی')) + '</div></div>' +
                '<div class="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800"><div class="text-[10px] text-slate-500 flex items-center justify-between"><span>اتو</span>' + renderProvenanceBadge(res.ironingProvenance) + '</div><div class="font-tech font-bold mt-1">' + (res.ironingHours !== null ? MP.formatNumber(res.ironingHours, 2) + ' س' : 'داده ناکافی') + '</div></div>' +
              '</div>' +
            '</div>' +
          '</div>' +
          '<div class="p-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">' +
            '<div class="flex items-center gap-2">' +
              '<button type="button" data-action="inspect-formula" data-plan-item-id="' + esc(planItem.id) + '" data-trace-key="rollsRounded" class="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer">بازرس فرمول</button>' +
              '<button type="button" data-action="cmd-open-product" data-product-id="' + esc(product.id) + '" class="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer">ویرایش در کاتالوگ</button>' +
            '</div>' +
            '<button type="button" data-action="close-plan-row-drawer" class="px-4 py-1.5 rounded-lg bg-slate-900 dark:bg-slate-800 text-white text-xs font-medium cursor-pointer">بستن</button>' +
          '</div>' +
        '</aside>' +
      '</div>'
    );
  }

  function renderPlanningWorkspace(state) {
    var calc = MP.store.getActiveCalculations();
    var summary = calc.summary;
    var activeTab = state.activePlanningTab || 'grid';
    var totalRolls = summary.fabricProcurementSummary.reduce(function (a, b) { return a + b.totalRolls; }, 0);

    var kpis = [
      { label: 'تیراژ کل هدف (۱ ماهه)', value: MP.formatNumber(summary.totalPlannedPieces) + ' قطعه', sub: summary.totalActiveModels + ' مدل فعال (' + summary.totalSingleModels + ' تک · ' + summary.totalSetModels + ' ست)', tone: 'text-blue-600 dark:text-blue-400' },
      { label: 'تیراژ واقعی طاقه (AJ)', value: MP.formatNumber(summary.totalAchievablePieces, 2) + ' قطعه', sub: MP.formatNumber(totalRolls) + ' طاقه (منطق INT+1)', tone: 'text-teal-600 dark:text-teal-400' },
      { label: 'کل مواد و ملزومات (AM193)', value: MP.formatBillionsToman(summary.grandTotalMaterialsCost), sub: 'پارچه: ' + MP.formatBillionsToman(summary.fabricBreakdown.totalFabricWithRibbing), tone: 'text-emerald-600 dark:text-emerald-400' },
      { label: 'ساعت دوخت تاییدشده / کل CR', value: MP.formatNumber(summary.capacitySummary.verifiedSewingHoursRequired, 2) + ' / ' + MP.formatNumber(summary.capacitySummary.internalSewingHoursRequired, 2) + ' س', sub: summary.capacitySummary.includeSuggestedCrAssumptions ? 'شامل فرضیات پیشنهادی' : 'منطبق با مرجع اکسل EU184', tone: 'text-slate-900 dark:text-slate-100' },
      { label: 'تولید واقعی ثبت‌شده (CJ) و هفتگی', value: summary.cjTotalProduced > 0 ? (MP.formatNumber(summary.cjTotalProduced) + ' قطعه') : '۰ (ثبت‌نشده)', sub: 'پوشش هفتگی: ' + MP.formatNumber(summary.weeklyCoveragePercent, 1) + '٪' + (summary.overAllocatedCount > 0 ? ' · ' + summary.overAllocatedCount + ' مازاد' : ''), tone: summary.overAllocatedCount > 0 ? 'text-red-500' : 'text-slate-700 dark:text-slate-200' },
    ];

    var kpiHtml = '<div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">' +
      kpis.map(function (k) {
        return '<div class="p-4 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 space-y-1">' +
          '<div class="text-[11px] text-slate-500 dark:text-slate-400">' + esc(k.label) + '</div>' +
          '<div class="text-base font-bold font-tech tabular-nums ' + k.tone + '">' + esc(k.value) + '</div>' +
          '<div class="text-[11px] text-slate-500 truncate">' + esc(k.sub) + '</div>' +
        '</div>';
      }).join('') +
    '</div>';

    var tabs = [
      { id: 'grid', label: 'برنامه کل و جدول محاسبات (MP 5-6-7)' },
      { id: 'scenarios', label: 'مقایسه و شبیه‌سازی سناریوها' },
      { id: 'mrp', label: 'تأمین مواد و بودجه ملزومات (MRP)' },
      { id: 'weekly', label: 'تخصیص هفتگی و ظرفیت (CR)' },
    ];

    var tabsHtml = '<div role="tablist" class="flex items-center gap-1.5 border-b border-slate-200 dark:border-slate-800 overflow-x-auto pb-2">' +
      tabs.map(function (t) {
        var act = t.id === activeTab;
        return '<button type="button" role="tab" aria-selected="' + act + '" data-action="set-planning-tab" data-tab="' + t.id + '" class="px-3.5 py-2 rounded-lg text-xs font-medium whitespace-nowrap cursor-pointer transition-colors ' +
          (act ? 'bg-blue-600 text-white' : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800') + '">' +
          esc(t.label) +
        '</button>';
      }).join('') +
    '</div>';

    var tabBody = activeTab === 'grid'
      ? renderPlanningGrid(state)
      : activeTab === 'scenarios'
      ? renderScenarioComparisonView(state)
      : activeTab === 'mrp'
      ? renderMrpProcurementView(state)
      : renderWeeklyAllocationView(state);

    return '<div class="space-y-5">' + kpiHtml + tabsHtml + tabBody + renderPlanRowDrawer(state) + '</div>';
  }

  MP.renderPlanningWorkspace = renderPlanningWorkspace;
})(typeof window !== 'undefined' ? window : globalThis);
