(function (root) {
  'use strict';

  var MP = root.MP;
  var esc = MP.escapeHtml;

  var COLUMNS = [
    { key: 'planned', label: 'برنامه‌ریزی شده', dot: 'bg-slate-400' },
    { key: 'ready', label: 'آماده شروع', dot: 'bg-blue-500' },
    { key: 'in_progress', label: 'در حال اجرا', dot: 'bg-teal-500' },
    { key: 'waiting', label: 'در انتظار', dot: 'bg-amber-500' },
    { key: 'blocked', label: 'متوقف / مسدود', dot: 'bg-red-500' },
    { key: 'completed', label: 'تکمیل‌شده', dot: 'bg-emerald-500' },
  ];

  var PDCA_STAGES = [
    { id: 'plan', title: '۱. Plan (برنامه‌ریزی و هدف)', desc: 'تشخیص انحراف، تعیین تارگت اصلاحی و برنامه اقدام', cls: 'text-blue-600 dark:text-blue-400' },
    { id: 'do', title: '۲. Do (اجرای اقدام)', desc: 'اجرای آزمایشی یا کارگاهی اقدامات تعریف‌شده', cls: 'text-teal-600 dark:text-teal-400' },
    { id: 'check', title: '۳. Check (پایش و بررسی)', desc: 'سنجش نتیجه واقعی در برابر هدف و میزان اثربخشی', cls: 'text-amber-600 dark:text-amber-400' },
    { id: 'act', title: '۴. Act (استانداردسازی)', desc: 'تثبیت روش موفق در OPC و دستورالعمل خط تولید', cls: 'text-emerald-600 dark:text-emerald-400' },
  ];

  function renderDemoControlBar(db, ui, demoCount) {
    var showDemo = !db.preferences || db.preferences.showDemoOperationalData !== false;
    return (
      '<section class="bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 rounded-xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs">' +
        '<div class="flex flex-wrap items-center gap-3">' +
          '<label class="inline-flex items-center gap-2 cursor-pointer font-medium text-slate-700 dark:text-slate-200">' +
            '<input type="checkbox" data-action="toggle-demo-ops"' + (showDemo ? ' checked' : '') + ' />' +
            '<span>نمایش داده‌های نمونه (Demo)</span>' +
          '</label>' +
          '<span class="text-[11px] text-slate-500 font-tech">' +
            (demoCount > 0 ? demoCount + ' رکورد نمونه قابل تفکیک با برچسب «نمونه»' : 'تمامی رکوردهای نمونه پاک‌سازی شده‌اند') +
          '</span>' +
        '</div>' +
        (demoCount > 0
          ? (ui.clearDemoConfirmPending
              ? '<div class="flex items-center gap-2">' +
                  '<span class="text-[11px] text-red-500 font-medium">حذف همه سفارش‌ها، گزارش‌ها، گانت و PDCA نمونه؟</span>' +
                  '<button type="button" data-action="confirm-clear-demo-ops" class="px-2.5 py-1 rounded-lg bg-red-600 hover:bg-red-700 text-white text-[11px] font-medium cursor-pointer">بله، پاک‌سازی کن</button>' +
                  '<button type="button" data-action="cancel-clear-demo-ops" class="px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 text-[11px] cursor-pointer">انصراف</button>' +
                '</div>'
              : '<button type="button" data-action="clear-demo-ops" class="px-2.5 py-1 rounded-lg border border-red-200 dark:border-red-900 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 text-[11px] cursor-pointer">پاک‌سازی کامل داده‌های نمونه</button>')
          : '') +
      '</section>'
    );
  }

  function renderOperationsBoard(state) {
    var db = state.db;
    var ui = state.ui;
    var showDemo = !db.preferences || db.preferences.showDemoOperationalData !== false;
    var productById = new Map(db.products.map(function (p) { return [p.id, p]; }));
    var componentById = new Map(db.components.map(function (c) { return [c.id, c]; }));

    var visibleOrders = db.productionOrders.filter(function (o) {
      return showDemo ? true : !o.isDemo;
    });

    var uniqueResources = [];
    var seenRes = new Set();
    visibleOrders.forEach(function (o) {
      if (o.resourceOrWorkshopName && !seenRes.has(o.resourceOrWorkshopName)) {
        seenRes.add(o.resourceOrWorkshopName);
        uniqueResources.push(o.resourceOrWorkshopName);
      }
    });

    var q = (ui.boardSearch || '').trim().toLowerCase();
    var filtered = visibleOrders.filter(function (o) {
      if (ui.boardPriorityFilter !== 'all' && o.priority !== Number(ui.boardPriorityFilter)) return false;
      if (ui.boardStatusFilter !== 'all' && o.status !== ui.boardStatusFilter) return false;
      if (ui.boardResourceFilter !== 'all' && o.resourceOrWorkshopName !== ui.boardResourceFilter) return false;
      if (ui.boardDelayedOnly && o.status !== 'blocked' && o.status !== 'waiting' && !o.delayReason) return false;
      if (q) {
        var prodName = ((productById.get(o.productId) || {}).name || '').toLowerCase();
        var compName = ((componentById.get(o.componentId) || {}).name || '').toLowerCase();
        var match = o.orderNumber.toLowerCase().indexOf(q) !== -1 ||
          o.operationName.toLowerCase().indexOf(q) !== -1 ||
          o.resourceOrWorkshopName.toLowerCase().indexOf(q) !== -1 ||
          prodName.indexOf(q) !== -1 ||
          compName.indexOf(q) !== -1;
        if (!match) return false;
      }
      return true;
    });

    var columnsHtml = COLUMNS.map(function (col) {
      var cards = filtered.filter(function (o) { return o.status === col.key; });
      var cardsHtml = cards.length === 0
        ? '<div class="p-4 text-center text-[11px] text-slate-400 border border-dashed border-slate-200 dark:border-slate-800 rounded-lg">سفارشی در این ستون نیست</div>'
        : cards.map(function (o) {
            var prod = productById.get(o.productId);
            var comp = componentById.get(o.componentId);
            var pct = o.plannedQuantity > 0 ? Math.min(100, Math.round((o.completedQuantity / o.plannedQuantity) * 100)) : 0;
            return (
              '<div draggable="true" data-kanban-card="' + esc(o.id) + '" class="p-3 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2 text-xs cursor-grab">' +
                '<div class="flex items-center justify-between gap-1">' +
                  '<div class="flex items-center gap-1">' +
                    '<span class="font-tech text-[10px] text-slate-500">' + esc(o.orderNumber) + '</span>' +
                    (o.isDemo ? '<span class="text-[9px] px-1 py-0.5 rounded bg-slate-200 dark:bg-slate-800 text-slate-500">نمونه</span>' : '') +
                  '</div>' +
                  '<div class="flex items-center gap-1">' +
                    '<span class="text-[10px] font-medium px-1.5 py-0.5 rounded bg-slate-200/70 dark:bg-slate-800">' + (o.priority === 1 ? 'اولویت بالا' : o.priority === 2 ? 'متوسط' : 'عادی') + '</span>' +
                    '<button type="button" data-action="open-order-detail" data-order-id="' + esc(o.id) + '" aria-label="جزئیات سفارش ' + esc(o.orderNumber) + '" class="px-1.5 py-0.5 rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-200 dark:hover:bg-slate-800 text-[10px] cursor-pointer">جزئیات</button>' +
                  '</div>' +
                '</div>' +
                '<div class="font-semibold text-slate-900 dark:text-slate-100">' + esc(o.operationName) + ' · ' + esc(prod ? prod.name : o.productId) + '</div>' +
                (comp ? '<div class="text-[10px] text-slate-500">جزء: ' + esc(comp.name) + '</div>' : '') +
                '<div class="text-[11px] text-slate-500 truncate">' + esc(o.resourceOrWorkshopName) + '</div>' +
                '<div class="space-y-1">' +
                  '<div class="flex justify-between font-tech text-[10px] text-slate-500 tabular-nums"><span>' + MP.formatNumber(o.completedQuantity) + ' / ' + MP.formatNumber(o.plannedQuantity) + '</span><span>' + pct + '%</span></div>' +
                  '<div class="h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden"><div class="h-full rounded-full bg-blue-600" style="width: ' + pct + '%"></div></div>' +
                '</div>' +
                (o.delayReason ? '<div class="text-[10px] text-red-500 bg-red-50 dark:bg-red-950/30 p-1.5 rounded">' + esc(o.delayReason) + '</div>' : '') +
                '<select aria-label="تغییر وضعیت ' + esc(o.orderNumber) + '" data-action="kanban-change-status" data-order-id="' + esc(o.id) + '" class="w-full h-7 px-1.5 rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[11px]">' +
                  COLUMNS.map(function (c) { return '<option value="' + c.key + '"' + (o.status === c.key ? ' selected' : '') + '>' + c.label + '</option>'; }).join('') +
                '</select>' +
              '</div>'
            );
          }).join('');

      return (
        '<div data-kanban-col="' + col.key + '" class="w-72 shrink-0 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl flex flex-col max-h-[600px]">' +
          '<div class="p-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">' +
            '<div class="flex items-center gap-2 text-xs font-bold"><span class="w-2 h-2 rounded-full ' + col.dot + '"></span><span>' + col.label + '</span></div>' +
            '<span class="font-tech text-xs text-slate-500">' + cards.length + '</span>' +
          '</div>' +
          '<div class="p-2.5 space-y-2.5 overflow-y-auto flex-1">' + cardsHtml + '</div>' +
        '</div>'
      );
    }).join('');

    // New order modal data
    var activeProducts = db.products.filter(function (p) { return !p.archived; });
    var newOrdProdId = ui.newOrderProductId && activeProducts.some(function (p) { return p.id === ui.newOrderProductId; })
      ? ui.newOrderProductId
      : (activeProducts[0] ? activeProducts[0].id : '');
    var newOrdComps = db.components.filter(function (c) { return c.productId === newOrdProdId; });
    var activeCalc = MP.store.getActiveCalculations();
    var firstCompCalc = activeCalc && activeCalc.componentResults
      ? activeCalc.componentResults.find(function (r) { return r.productId === newOrdProdId; })
      : null;
    var defaultPlanQty = firstCompCalc ? Math.max(1, Math.round(firstCompCalc.achievablePieces)) : 1280;
    var suggestedOrderNo = 'PO-1404-' + String(701 + db.productionOrders.length);
    var resWsOptions = db.resources.map(function (r) {
      return { id: r.id, name: r.name + ' (داخلی)' };
    }).concat(db.workshops.filter(function (w) { return w.active; }).map(function (w) {
      return { id: w.id, name: w.name + ' (کارگاه بیرون)' };
    }));

    var newOrderModal = state.newOrderModalOpen
      ? '<div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs" data-action="close-new-order">' +
          '<form id="new-order-form" class="w-full max-w-lg bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4 shadow-2xl" data-stop-propagation="1">' +
            '<div class="flex items-center justify-between"><h3 class="text-sm font-bold">صدور سفارش تولید جدید</h3><button type="button" data-action="close-new-order" aria-label="بستن">' + MP.icon('x', 'w-4 h-4') + '</button></div>' +
            '<div class="space-y-3 text-xs">' +
              '<div class="grid grid-cols-1 sm:grid-cols-2 gap-3">' +
                '<label class="space-y-1 block"><span class="text-slate-500 block">شماره سفارش</span><input type="text" name="orderNumber" required value="' + esc(suggestedOrderNo) + '" class="w-full h-9 px-2.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-tech" /></label>' +
                '<label class="space-y-1 block"><span class="text-slate-500 block">اولویت</span><select name="priority" class="w-full h-9 px-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"><option value="1">۱ · بالا</option><option value="2" selected>۲ · متوسط</option><option value="3">۳ · عادی</option></select></label>' +
              '</div>' +
              '<div class="grid grid-cols-1 sm:grid-cols-2 gap-3">' +
                '<label class="space-y-1 block"><span class="text-slate-500 block">مدل محصول</span><select name="productId" data-action="new-order-prod-change" class="w-full h-9 px-2.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700">' +
                  activeProducts.map(function (p) { return '<option value="' + esc(p.id) + '"' + (p.id === newOrdProdId ? ' selected' : '') + '>' + esc(p.name) + '</option>'; }).join('') +
                '</select></label>' +
                '<label class="space-y-1 block"><span class="text-slate-500 block">جزء محصول (Component)</span><select name="componentId" class="w-full h-9 px-2.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700">' +
                  newOrdComps.map(function (c) { return '<option value="' + esc(c.id) + '">' + esc(c.name) + ' (' + esc(c.fabricType) + ')</option>'; }).join('') +
                '</select></label>' +
              '</div>' +
              '<div class="grid grid-cols-1 sm:grid-cols-2 gap-3">' +
                '<label class="space-y-1 block"><span class="text-slate-500 block">عملیات تولید</span><select name="operationId" class="w-full h-9 px-2.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700">' +
                  db.operations.map(function (op) { return '<option value="' + esc(op.id) + '">' + esc(op.name) + '</option>'; }).join('') +
                '</select></label>' +
                '<label class="space-y-1 block"><span class="text-slate-500 block">واحد / کارگاه مجری</span><select name="resourceId" class="w-full h-9 px-2.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700">' +
                  resWsOptions.map(function (ro) { return '<option value="' + esc(ro.id) + '">' + esc(ro.name) + '</option>'; }).join('') +
                '</select></label>' +
              '</div>' +
              '<div class="grid grid-cols-1 sm:grid-cols-3 gap-3">' +
                '<label class="space-y-1 block"><span class="text-slate-500 block">تیراژ هدف (قطعه)</span><input type="number" name="plannedQuantity" min="1" value="' + defaultPlanQty + '" required class="w-full h-9 px-2.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-tech" /></label>' +
                '<label class="space-y-1 block"><span class="text-slate-500 block">تاریخ شروع برنامه</span><input type="text" name="plannedStartDate" value="1404/06/01" class="w-full h-9 px-2.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-tech" /></label>' +
                '<label class="space-y-1 block"><span class="text-slate-500 block">تاریخ پایان برنامه</span><input type="text" name="plannedFinishDate" value="1404/06/12" class="w-full h-9 px-2.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-tech" /></label>' +
              '</div>' +
            '</div>' +
            '<div class="flex justify-end gap-2 pt-2"><button type="button" data-action="close-new-order" class="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs">انصراف</button><button type="submit" class="px-4 py-1.5 rounded-lg bg-blue-600 text-white text-xs font-medium">ایجاد سفارش</button></div>' +
          '</form>' +
        '</div>'
      : '';

    var detailOrder = ui.boardDetailOrderId ? db.productionOrders.find(function (o) { return o.id === ui.boardDetailOrderId; }) : null;
    var detailProd = detailOrder ? productById.get(detailOrder.productId) : null;
    var detailComp = detailOrder ? componentById.get(detailOrder.componentId) : null;
    var orderDetailModal = detailOrder
      ? '<div class="fixed inset-0 z-50 flex justify-end bg-slate-950/50 backdrop-blur-xs" data-action="close-order-detail">' +
          '<aside role="dialog" aria-modal="true" aria-label="جزئیات سفارش تولید" class="w-full max-w-md bg-white dark:bg-[#111827] border-r border-slate-200 dark:border-slate-800 h-full flex flex-col shadow-2xl overflow-hidden" data-stop-propagation="1">' +
            '<div class="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">' +
              '<div>' +
                '<div class="font-tech text-[11px] text-blue-600 dark:text-blue-400">' + esc(detailOrder.orderNumber) + '</div>' +
                '<h3 class="text-sm font-bold">' + esc(detailOrder.operationName) + ' · ' + esc(detailProd ? detailProd.name : detailOrder.productId) + (detailComp ? ' (' + esc(detailComp.name) + ')' : '') + '</h3>' +
              '</div>' +
              '<button type="button" data-action="close-order-detail" aria-label="بستن جزئیات سفارش" class="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800">' + MP.icon('x', 'w-4 h-4') + '</button>' +
            '</div>' +
            '<form id="order-detail-form" class="p-5 overflow-y-auto flex-1 space-y-4 text-xs">' +
              '<input type="hidden" name="orderId" value="' + esc(detailOrder.id) + '" />' +
              '<div class="grid grid-cols-3 gap-2 text-center p-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 font-tech tabular-nums">' +
                '<div><div class="text-[10px] text-slate-500 font-sans">تولیدشده</div><div class="font-bold text-emerald-600 dark:text-emerald-400">' + MP.formatNumber(detailOrder.completedQuantity) + '</div></div>' +
                '<div><div class="text-[10px] text-slate-500 font-sans">مانده</div><div class="font-bold text-blue-600 dark:text-blue-400">' + MP.formatNumber(Math.max(0, detailOrder.plannedQuantity - detailOrder.completedQuantity)) + '</div></div>' +
                '<div><div class="text-[10px] text-slate-500 font-sans">ضایعات</div><div class="font-bold text-red-500">' + MP.formatNumber(detailOrder.rejectedQuantity) + '</div></div>' +
              '</div>' +
              '<div class="grid grid-cols-2 gap-2 text-[11px] p-3 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">' +
                '<div><span class="text-slate-500">شروع برنامه: </span><span class="font-tech">' + esc(detailOrder.plannedStartDate || '—') + '</span></div>' +
                '<div><span class="text-slate-500">پایان برنامه: </span><span class="font-tech">' + esc(detailOrder.plannedFinishDate || '—') + '</span></div>' +
                '<div><span class="text-slate-500">شروع واقعی: </span><span class="font-tech">' + esc(detailOrder.actualStartDate || '—') + '</span></div>' +
                '<div><span class="text-slate-500">پایان واقعی: </span><span class="font-tech">' + esc(detailOrder.actualFinishDate || '—') + '</span></div>' +
              '</div>' +
              '<label class="space-y-1 block"><span class="text-slate-500 block">وضعیت سفارش</span><select name="status" class="w-full h-9 px-2.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700">' +
                COLUMNS.map(function (c) { return '<option value="' + c.key + '"' + (detailOrder.status === c.key ? ' selected' : '') + '>' + c.label + '</option>'; }).join('') +
              '</select></label>' +
              '<label class="space-y-1 block"><span class="text-slate-500 block">واحد / کارگاه مجری</span><input type="text" name="resourceOrWorkshopName" value="' + esc(detailOrder.resourceOrWorkshopName) + '" class="w-full h-9 px-2.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700" /></label>' +
              '<label class="space-y-1 block"><span class="text-slate-500 block">دلیل تاخیر یا توقف</span><input type="text" name="delayReason" value="' + esc(detailOrder.delayReason || '') + '" placeholder="در صورت تاخیر یا مسدودیت ثبت شود..." class="w-full h-9 px-2.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700" /></label>' +
              '<label class="space-y-1 block"><span class="text-slate-500 block">یادداشت کارگاهی</span><textarea name="notes" rows="3" class="w-full p-2.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700">' + esc(detailOrder.notes || '') + '</textarea></label>' +
              '<div class="pt-2 flex flex-wrap items-center justify-between gap-2">' +
                '<button type="button" data-action="order-open-log" data-order-id="' + esc(detailOrder.id) + '" class="px-3 py-2 rounded-lg border border-blue-200 dark:border-blue-800 text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/30 cursor-pointer">ثبت عملکرد این سفارش</button>' +
                '<button type="submit" class="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-medium cursor-pointer">ذخیره تغییرات</button>' +
              '</div>' +
            '</form>' +
          '</aside>' +
        '</div>'
      : '';

    return (
      '<div class="space-y-4">' +
        '<div class="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-3">' +
          '<div class="flex flex-wrap items-center gap-2">' +
            '<input type="text" data-focus-id="board-search" data-action="board-search-input" value="' + esc(ui.boardSearch) + '" placeholder="جستجوی کد سفارش، مدل یا عملیات..." aria-label="جستجو در کانبان تولید" class="h-8 w-52 px-2.5 rounded-lg text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700" />' +
            '<select aria-label="فیلتر کارگاه کانبان" data-action="board-resource-filter" class="h-8 px-2.5 rounded-lg text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700">' +
              '<option value="all"' + (ui.boardResourceFilter === 'all' ? ' selected' : '') + '>همه واحدها و کارگاه‌ها</option>' +
              uniqueResources.map(function (rn) {
                return '<option value="' + esc(rn) + '"' + (ui.boardResourceFilter === rn ? ' selected' : '') + '>' + esc(rn) + '</option>';
              }).join('') +
            '</select>' +
            '<select aria-label="فیلتر وضعیت کانبان" data-action="board-status-filter" class="h-8 px-2.5 rounded-lg text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700">' +
              '<option value="all"' + (ui.boardStatusFilter === 'all' ? ' selected' : '') + '>همه وضعیت‌ها</option>' +
              COLUMNS.map(function (c) {
                return '<option value="' + c.key + '"' + (ui.boardStatusFilter === c.key ? ' selected' : '') + '>' + c.label + '</option>';
              }).join('') +
            '</select>' +
            '<select aria-label="فیلتر اولویت کانبان" data-action="board-priority-filter" class="h-8 px-2.5 rounded-lg text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700">' +
              '<option value="all"' + (ui.boardPriorityFilter === 'all' ? ' selected' : '') + '>همه اولویت‌ها</option>' +
              '<option value="1"' + (ui.boardPriorityFilter === '1' ? ' selected' : '') + '>اولویت بالا</option>' +
              '<option value="2"' + (ui.boardPriorityFilter === '2' ? ' selected' : '') + '>اولویت متوسط</option>' +
              '<option value="3"' + (ui.boardPriorityFilter === '3' ? ' selected' : '') + '>اولویت عادی</option>' +
            '</select>' +
            '<label class="inline-flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300 cursor-pointer">' +
              '<input type="checkbox" data-action="board-delayed-toggle"' + (ui.boardDelayedOnly ? ' checked' : '') + ' />' +
              '<span>فقط تاخیر / متوقف</span>' +
            '</label>' +
          '</div>' +
          '<button type="button" data-action="open-new-order" class="h-8 px-3 rounded-lg text-xs font-medium bg-blue-600 hover:bg-blue-700 text-white inline-flex items-center gap-1.5 cursor-pointer">' + MP.icon('plus', 'w-3.5 h-3.5') + '<span>سفارش تولید جدید</span></button>' +
        '</div>' +
        '<div class="overflow-x-auto pb-2"><div class="flex items-start gap-4">' + columnsHtml + '</div></div>' +
        newOrderModal +
        orderDetailModal +
      '</div>'
    );
  }

  function renderProductionLogView(state) {
    var db = state.db;
    var ui = state.ui;
    var showDemo = !db.preferences || db.preferences.showDemoOperationalData !== false;
    var productById = new Map(db.products.map(function (p) { return [p.id, p]; }));

    var editingExec = state.editingExecutionId
      ? (db.executions || []).find(function (e) { return e.id === state.editingExecutionId; })
      : null;

    var ordersList = db.productionOrders.filter(function (o) {
      return showDemo ? true : !o.isDemo;
    });
    if (editingExec && !ordersList.some(function (o) { return o.id === editingExec.orderId; })) {
      var ordMatch = db.productionOrders.find(function (o) { return o.id === editingExec.orderId; });
      if (ordMatch) ordersList = [ordMatch].concat(ordersList);
    }

    var activeOrderId = editingExec ? editingExec.orderId : ui.selectedLogOrderId;
    var activeOrder = ordersList.find(function (o) { return o.id === activeOrderId; }) || ordersList[0] || null;
    var remaining = activeOrder ? Math.max(0, activeOrder.plannedQuantity - activeOrder.completedQuantity) : 0;

    var visibleExecutions = (db.executions || []).filter(function (ex) {
      return showDemo ? true : !ex.isDemo;
    });

    return (
      '<div class="grid grid-cols-1 lg:grid-cols-12 gap-5">' +
        '<section class="lg:col-span-5 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">' +
          '<div class="flex items-center justify-between">' +
            '<h2 class="text-sm font-bold">' + (editingExec ? 'ویرایش رکورد گزارش تولید' : 'ثبت گزارش عملکرد تولید و توقفات') + '</h2>' +
            (editingExec ? '<button type="button" data-action="cancel-edit-execution" class="text-xs text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer">لغو ویرایش</button>' : '') +
          '</div>' +
          (ordersList.length === 0
            ? '<div class="p-4 rounded-lg bg-amber-50 dark:bg-amber-950/30 text-xs text-amber-700 dark:text-amber-300">ابتدا از تابلوی کانبان یک سفارش تولید واقعی صادر کنید یا نمایش داده‌های نمونه را فعال نمایید.</div>'
            : '<form id="production-log-form" class="space-y-3 text-xs">' +
                '<input type="hidden" name="editingExecutionId" value="' + esc(editingExec ? editingExec.id : '') + '" />' +
                '<label class="space-y-1 block"><span class="text-slate-500 block">انتخاب سفارش تولید</span>' +
                  '<select name="orderId" data-action="log-select-order"' + (editingExec ? ' disabled' : '') + ' class="w-full h-9 px-2.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700">' +
                    ordersList.map(function (o) {
                      var p = productById.get(o.productId);
                      return '<option value="' + esc(o.id) + '"' + (activeOrder && o.id === activeOrder.id ? ' selected' : '') + '>' + esc(o.orderNumber) + ' · ' + esc(o.operationName) + ' (' + esc(p ? p.name : '') + ')</option>';
                    }).join('') +
                  '</select>' +
                '</label>' +
                (activeOrder
                  ? '<div class="p-3 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 grid grid-cols-3 gap-2 text-center font-tech tabular-nums">' +
                      '<div><div class="text-[10px] text-slate-500">هدف کل</div><div class="font-bold">' + MP.formatNumber(activeOrder.plannedQuantity) + '</div></div>' +
                      '<div><div class="text-[10px] text-slate-500">تولیدشده</div><div class="font-bold text-emerald-600 dark:text-emerald-400">' + MP.formatNumber(activeOrder.completedQuantity) + '</div></div>' +
                      '<div><div class="text-[10px] text-slate-500">مانده سفارش</div><div class="font-bold text-blue-600 dark:text-blue-400">' + MP.formatNumber(remaining) + '</div></div>' +
                    '</div>'
                  : '') +
                '<div class="grid grid-cols-2 gap-3">' +
                  '<label class="space-y-1 block"><span class="text-slate-500 block">هفته گزارش (۱..۴)</span><select name="weekIndex" class="w-full h-9 px-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700">' +
                    [1, 2, 3, 4].map(function (wk) {
                      var sel = editingExec ? editingExec.weekIndex === wk : wk === 1;
                      return '<option value="' + wk + '"' + (sel ? ' selected' : '') + '>هفته ' + wk + '</option>';
                    }).join('') +
                  '</select></label>' +
                  '<label class="space-y-1 block"><span class="text-slate-500 block">تاریخ اجرا</span><input type="text" name="executionDate" value="' + esc(editingExec ? (editingExec.executionDate || '1404/06/15') : '1404/06/15') + '" class="w-full h-9 px-2.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-tech" /></label>' +
                '</div>' +
                '<div class="grid grid-cols-3 gap-2">' +
                  '<label class="space-y-1 block"><span class="text-slate-500 block">تولید سالم</span><input type="number" name="producedQty" min="0" required value="' + (editingExec ? editingExec.producedQty : 100) + '" class="w-full h-9 px-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-tech" /></label>' +
                  '<label class="space-y-1 block"><span class="text-slate-500 block">ضایعات</span><input type="number" name="rejectedQty" min="0" value="' + (editingExec ? editingExec.rejectedQty : 0) + '" class="w-full h-9 px-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-tech" /></label>' +
                  '<label class="space-y-1 block"><span class="text-slate-500 block">دوباره‌کاری</span><input type="number" name="reworkQty" min="0" value="' + (editingExec ? (editingExec.reworkQty || 0) : 0) + '" class="w-full h-9 px-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-tech" /></label>' +
                '</div>' +
                '<div class="grid grid-cols-3 gap-2">' +
                  '<label class="space-y-1 block"><span class="text-slate-500 block">توقف (دقیقه)</span><input type="number" name="downtimeMinutes" min="0" value="' + (editingExec ? (editingExec.downtimeMinutes || 0) : 0) + '" class="w-full h-9 px-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-tech" /></label>' +
                  '<label class="space-y-1 block"><span class="text-slate-500 block">زمان کارکرد (ساعت)</span><input type="number" step="0.25" min="0" name="actualDurationHours" value="' + (editingExec ? (editingExec.actualDurationHours || 8) : 8) + '" class="w-full h-9 px-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-tech" /></label>' +
                  '<label class="space-y-1 block"><span class="text-slate-500 block">وضعیت تایید</span><select name="verificationStatus" class="w-full h-9 px-1.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700">' +
                    '<option value="verified"' + (!editingExec || editingExec.verificationStatus !== 'pending_review' ? ' selected' : '') + '>تاییدشده</option>' +
                    '<option value="pending_review"' + (editingExec && editingExec.verificationStatus === 'pending_review' ? ' selected' : '') + '>نیازمند بررسی</option>' +
                  '</select></label>' +
                '</div>' +
                '<div class="space-y-1.5">' +
                  '<label class="inline-flex items-center gap-2 text-[11px] text-slate-500 cursor-pointer"><input type="checkbox" name="allowOverrun" /><span>اجازه ثبت مازاد بر مانده سفارش (تولید اضافه)</span></label>' +
                  (!editingExec ? '<label class="inline-flex items-center gap-2 text-[11px] text-slate-500 cursor-pointer mr-2"><input type="checkbox" name="allowDuplicate" /><span>اجازه ثبت تکراری در همین تاریخ/هفته</span></label>' : '') +
                '</div>' +
                '<label class="space-y-1 block"><span class="text-slate-500 block">نام اپراتور / سرپرست</span><input type="text" name="operatorName" value="' + esc(editingExec ? (editingExec.operatorName || '') : 'سرپرست شیفت روز') + '" class="w-full h-9 px-2.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700" /></label>' +
                '<label class="space-y-1 block"><span class="text-slate-500 block">دلیل توقف / تاخیر (در صورت پر بودن، سفارش مسدود می‌شود)</span><input type="text" name="delayReason" value="' + esc(editingExec ? (editingExec.delayReason || '') : '') + '" placeholder="در صورت وجود اشکال خط یا کمبود پارچه وارد کنید..." class="w-full h-9 px-2.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700" /></label>' +
                '<label class="space-y-1 block"><span class="text-slate-500 block">توضیحات عملکرد</span><textarea name="notes" rows="2" class="w-full p-2.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700">' + esc(editingExec ? (editingExec.notes || '') : '') + '</textarea></label>' +
                '<button type="submit" class="w-full h-9 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-medium cursor-pointer">' + (editingExec ? 'ذخیره اصلاحات و بازمحاسبه کل سیستم' : 'ثبت در گزارش عملکرد و بروزرسانی CJ') + '</button>' +
              '</form>') +
        '</section>' +

        '<section class="lg:col-span-7 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">' +
          '<div class="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">' +
            '<h3 class="text-sm font-bold">تاریخچه ثبت تولید (' + visibleExecutions.length + ')</h3>' +
            '<span class="text-[11px] text-slate-500">منبع یکتای پیشرفت سفارش‌ها، گانت و ستون CJ اکسل</span>' +
          '</div>' +
          (visibleExecutions.length === 0
            ? '<div class="p-8 text-center text-xs text-slate-500">هنوز گزارشی در این نما وجود ندارد. فرم سمت راست را تکمیل و ثبت کنید.</div>'
            : '<div class="overflow-x-auto max-h-[580px]"><table class="w-full text-xs"><thead class="bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 text-slate-500"><tr><th class="px-3 py-2.5 text-right">سفارش / زمان</th><th class="px-3 py-2.5 text-right">عملیات</th><th class="px-3 py-2.5 text-right">تولید / ضایعات / دوباره‌کاری</th><th class="px-3 py-2.5 text-right">توقف و تایید</th><th class="px-3 py-2.5 text-right">مسئول و شرح</th><th class="px-3 py-2.5 text-right">مدیریت</th></tr></thead><tbody class="divide-y divide-slate-100 dark:divide-slate-800">' +
                visibleExecutions.map(function (ex) {
                  var verBadge = ex.verificationStatus === 'pending_review'
                    ? '<span class="text-[10px] px-1.5 py-0.5 rounded bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400">در انتظار بررسی</span>'
                    : '<span class="text-[10px] px-1.5 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400">تاییدشده</span>';
                  return '<tr>' +
                    '<td class="px-3 py-2.5 whitespace-nowrap">' +
                      '<div class="font-tech font-medium flex items-center gap-1">' +
                        '<span>' + esc(ex.orderNumber) + '</span>' +
                        (ex.isDemo ? '<span class="text-[9px] px-1 py-0.5 rounded bg-slate-200 dark:bg-slate-800 text-slate-500">نمونه</span>' : '') +
                      '</div>' +
                      '<div class="text-[10px] text-slate-400 font-tech">هفته ' + (ex.weekIndex || 1) + ' · ' + esc(ex.executionDate || '—') + '</div>' +
                    '</td>' +
                    '<td class="px-3 py-2.5 whitespace-nowrap">' + esc(ex.operationName) + '</td>' +
                    '<td class="px-3 py-2.5 font-tech tabular-nums whitespace-nowrap">' +
                      '<span class="font-bold text-emerald-600 dark:text-emerald-400">+' + MP.formatNumber(ex.producedQty) + '</span>' +
                      (Number(ex.rejectedQty) > 0 ? ' <span class="text-red-500 text-[10px]">(-' + MP.formatNumber(ex.rejectedQty) + ' ضایعات)</span>' : '') +
                      (Number(ex.reworkQty) > 0 ? ' <span class="text-amber-500 text-[10px]">(' + MP.formatNumber(ex.reworkQty) + ' دوباره‌کاری)</span>' : '') +
                    '</td>' +
                    '<td class="px-3 py-2.5 whitespace-nowrap">' +
                      '<div class="mb-1">' + verBadge + '</div>' +
                      '<div class="text-[10px] text-slate-500 font-tech">' + (ex.downtimeMinutes || 0) + ' دقیقه توقف · ' + (ex.actualDurationHours || 0) + ' س</div>' +
                    '</td>' +
                    '<td class="px-3 py-2.5 text-slate-500 max-w-[200px]">' +
                      '<div class="text-[11px] font-medium text-slate-700 dark:text-slate-300">' + esc(ex.operatorName) + '</div>' +
                      '<div class="text-[10px] truncate">' + esc(ex.delayReason || ex.notes || '—') + '</div>' +
                    '</td>' +
                    '<td class="px-3 py-2.5 whitespace-nowrap">' +
                      '<div class="flex items-center gap-2">' +
                        '<button type="button" data-action="edit-execution" data-exec-id="' + esc(ex.id) + '" class="text-blue-600 dark:text-blue-400 hover:underline cursor-pointer">ویرایش</button>' +
                        '<button type="button" data-action="delete-execution" data-exec-id="' + esc(ex.id) + '" class="text-red-500 hover:underline cursor-pointer">حذف</button>' +
                      '</div>' +
                    '</td>' +
                  '</tr>';
                }).join('') +
              '</tbody></table></div>') +
        '</section>' +
      '</div>'
    );
  }

  function renderPdcaWorkspace(state) {
    var db = state.db;
    var ui = state.ui;
    var showDemo = !db.preferences || db.preferences.showDemoOperationalData !== false;

    var allPdca = (db.correctiveActions || []).filter(function (a) {
      return showDemo ? true : !a.isDemo;
    });

    // Strict PDCA-only stage counts (not mixed with model or order counts)
    var countsByStage = { plan: 0, do: 0, check: 0, act: 0 };
    var overdueCount = 0;
    var verifiedCount = 0;
    allPdca.forEach(function (a) {
      if (countsByStage[a.pdcaStage] !== undefined) countsByStage[a.pdcaStage] += 1;
      if (a.status === 'verified') verifiedCount += 1;
      else if (a.dueDate && a.dueDate < '1404/06/15') overdueCount += 1;
    });

    var filteredActions = allPdca.filter(function (a) {
      if (ui.pdcaStageFilter !== 'all' && a.pdcaStage !== ui.pdcaStageFilter) return false;
      if (ui.pdcaStatusFilter !== 'all' && a.status !== ui.pdcaStatusFilter) return false;
      return true;
    });

    var editingItem = state.editingPdcaId ? db.correctiveActions.find(function (c) { return c.id === state.editingPdcaId; }) : null;
    var productById = new Map(db.products.map(function (p) { return [p.id, p]; }));

    var pdcaModal = state.pdcaModalOpen
      ? '<div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs" data-action="close-pdca-modal">' +
          '<form id="pdca-form" class="w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3 shadow-2xl text-xs" data-stop-propagation="1">' +
            '<input type="hidden" name="id" value="' + esc(editingItem ? editingItem.id : '') + '" />' +
            '<div class="flex items-center justify-between"><h3 class="text-sm font-bold">' + (editingItem ? 'ویرایش پرونده اقدام اصلاحی PDCA' : 'ثبت پرونده اقدام اصلاحی جدید PDCA') + '</h3><button type="button" data-action="close-pdca-modal" aria-label="بستن">' + MP.icon('x', 'w-4 h-4') + '</button></div>' +
            '<div class="grid grid-cols-1 sm:grid-cols-3 gap-3">' +
              '<label class="space-y-1 block sm:col-span-1"><span class="text-slate-500 block">عنوان اقدام</span><input type="text" name="title" required value="' + esc(editingItem ? editingItem.title : '') + '" class="w-full h-9 px-2.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700" /></label>' +
              '<label class="space-y-1 block"><span class="text-slate-500 block">مرحله PDCA</span><select name="pdcaStage" class="w-full h-9 px-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700">' +
                '<option value="plan"' + (editingItem && editingItem.pdcaStage === 'plan' ? ' selected' : '') + '>Plan (برنامه‌ریزی)</option>' +
                '<option value="do"' + (editingItem && editingItem.pdcaStage === 'do' ? ' selected' : '') + '>Do (اجرا)</option>' +
                '<option value="check"' + (!editingItem || editingItem.pdcaStage === 'check' ? ' selected' : '') + '>Check (کنترل)</option>' +
                '<option value="act"' + (editingItem && editingItem.pdcaStage === 'act' ? ' selected' : '') + '>Act (استانداردسازی)</option>' +
              '</select></label>' +
              '<label class="space-y-1 block"><span class="text-slate-500 block">وضعیت</span><select name="status" class="w-full h-9 px-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700">' +
                '<option value="open"' + (!editingItem || editingItem.status === 'open' ? ' selected' : '') + '>باز</option>' +
                '<option value="in_progress"' + (editingItem && editingItem.status === 'in_progress' ? ' selected' : '') + '>در حال اقدام</option>' +
                '<option value="verified"' + (editingItem && editingItem.status === 'verified' ? ' selected' : '') + '>تایید و بسته‌شده</option>' +
              '</select></label>' +
            '</div>' +
            '<div class="grid grid-cols-1 sm:grid-cols-2 gap-3">' +
              '<label class="space-y-1 block"><span class="text-slate-500 block">مدل محصول مرتبط (اختیاری)</span><select name="relatedProductId" class="w-full h-9 px-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700">' +
                '<option value="">عمومی / بین‌خطی</option>' +
                db.products.filter(function (p) { return !p.archived; }).map(function (p) {
                  return '<option value="' + esc(p.id) + '"' + (editingItem && editingItem.relatedProductId === p.id ? ' selected' : '') + '>' + esc(p.name) + '</option>';
                }).join('') +
              '</select></label>' +
              '<label class="space-y-1 block"><span class="text-slate-500 block">عملیات / ایستگاه کاری مرتبط</span><input type="text" name="relatedOperationName" value="' + esc(editingItem ? (editingItem.relatedOperationName || '') : '') + '" placeholder="مثلاً: دوخت داخل / برش / گلدوزی" class="w-full h-9 px-2.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700" /></label>' +
            '</div>' +
            '<div class="grid grid-cols-1 sm:grid-cols-2 gap-3">' +
              '<label class="space-y-1 block"><span class="text-slate-500 block">مسئله یا مغایرت مشاهده‌شده</span><input type="text" name="detectedIssue" value="' + esc(editingItem ? (editingItem.detectedIssue || '') : '') + '" class="w-full h-9 px-2.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700" /></label>' +
              '<label class="space-y-1 block"><span class="text-slate-500 block">مقدار عددی انحراف</span><input type="text" name="deviationMagnitude" value="' + esc(editingItem ? (editingItem.deviationMagnitude || '') : '') + '" placeholder="مثلاً: ۴.۵٪ کسری یا ۱۸ قطعه ضایعات" class="w-full h-9 px-2.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700" /></label>' +
            '</div>' +
            '<label class="space-y-1 block"><span class="text-slate-500 block">تحلیل ریشه‌ای خطا (Root Cause)</span><input type="text" name="rootCause" value="' + esc(editingItem ? (editingItem.rootCause || '') : '') + '" class="w-full h-9 px-2.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700" /></label>' +
            '<div class="grid grid-cols-1 sm:grid-cols-2 gap-3">' +
              '<label class="space-y-1 block"><span class="text-slate-500 block">هدف کمّی بهبود (Target Goal)</span><input type="text" name="targetGoal" value="' + esc(editingItem ? (editingItem.targetGoal || '') : '') + '" class="w-full h-9 px-2.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700" /></label>' +
              '<label class="space-y-1 block"><span class="text-slate-500 block">برنامه اقدام (Action Plan)</span><input type="text" name="actionPlan" value="' + esc(editingItem ? (editingItem.actionPlan || '') : '') + '" class="w-full h-9 px-2.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700" /></label>' +
            '</div>' +
            '<div class="grid grid-cols-1 sm:grid-cols-3 gap-3">' +
              '<label class="space-y-1 block"><span class="text-slate-500 block">مسئول پیگیری</span><input type="text" name="owner" value="' + esc(editingItem ? (editingItem.owner || '') : 'سرپرست تولید') + '" class="w-full h-9 px-2.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700" /></label>' +
              '<label class="space-y-1 block"><span class="text-slate-500 block">تاریخ شروع</span><input type="text" name="startDate" value="' + esc(editingItem ? (editingItem.startDate || '1404/06/05') : '1404/06/10') + '" class="w-full h-9 px-2.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-tech" /></label>' +
              '<label class="space-y-1 block"><span class="text-slate-500 block">سررسید</span><input type="text" name="dueDate" value="' + esc(editingItem ? (editingItem.dueDate || '1404/06/20') : '1404/06/20') + '" class="w-full h-9 px-2.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-tech" /></label>' +
            '</div>' +
            '<div class="grid grid-cols-1 sm:grid-cols-2 gap-3">' +
              '<label class="space-y-1 block"><span class="text-slate-500 block">نتیجه اندازه‌گیری‌شده (Check)</span><input type="text" name="actualResult" value="' + esc(editingItem ? (editingItem.actualResult || '') : '') + '" class="w-full h-9 px-2.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700" /></label>' +
              '<label class="space-y-1 block"><span class="text-slate-500 block">استانداردسازی / اقدام پیشگیرانه (Act)</span><input type="text" name="standardizationAction" value="' + esc(editingItem ? (editingItem.standardizationAction || '') : '') + '" class="w-full h-9 px-2.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700" /></label>' +
            '</div>' +
            '<label class="space-y-1 block"><span class="text-slate-500 block">شرح تکمیلی و جمع‌بندی</span><textarea name="description" rows="2" class="w-full p-2.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700">' + esc(editingItem ? (editingItem.description || editingItem.outcome || '') : '') + '</textarea></label>' +
            '<div class="flex justify-end gap-2 pt-2"><button type="button" data-action="close-pdca-modal" class="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700">انصراف</button><button type="submit" class="px-4 py-1.5 rounded-lg bg-blue-600 text-white font-medium">ذخیره پرونده PDCA</button></div>' +
          '</form>' +
        '</div>'
      : '';

    return (
      '<div class="space-y-5">' +
        '<div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">' +
          PDCA_STAGES.map(function (st) {
            return '<div class="p-4 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 space-y-1">' +
              '<div class="text-xs font-bold ' + st.cls + '">' + st.title + '</div>' +
              '<div class="text-sm font-bold font-tech">' + countsByStage[st.id] + ' پرونده PDCA</div>' +
              '<div class="text-[11px] text-slate-500">' + st.desc + '</div>' +
            '</div>';
          }).join('') +
        '</div>' +

        '<section class="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-4">' +
          '<div class="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-200 dark:border-slate-800">' +
            '<div class="flex flex-wrap items-center gap-2">' +
              '<select aria-label="فیلتر مرحله PDCA" data-action="pdca-stage-filter" class="h-8 px-2.5 rounded-lg text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"><option value="all"' + (ui.pdcaStageFilter === 'all' ? ' selected' : '') + '>همه مراحل</option><option value="plan"' + (ui.pdcaStageFilter === 'plan' ? ' selected' : '') + '>Plan</option><option value="do"' + (ui.pdcaStageFilter === 'do' ? ' selected' : '') + '>Do</option><option value="check"' + (ui.pdcaStageFilter === 'check' ? ' selected' : '') + '>Check</option><option value="act"' + (ui.pdcaStageFilter === 'act' ? ' selected' : '') + '>Act</option></select>' +
              '<select aria-label="فیلتر وضعیت PDCA" data-action="pdca-status-filter" class="h-8 px-2.5 rounded-lg text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"><option value="all"' + (ui.pdcaStatusFilter === 'all' ? ' selected' : '') + '>همه وضعیت‌ها</option><option value="open"' + (ui.pdcaStatusFilter === 'open' ? ' selected' : '') + '>باز</option><option value="in_progress"' + (ui.pdcaStatusFilter === 'in_progress' ? ' selected' : '') + '>در حال اقدام</option><option value="verified"' + (ui.pdcaStatusFilter === 'verified' ? ' selected' : '') + '>تایید شده</option></select>' +
              '<span class="text-[11px] text-slate-500 font-tech px-2">کل: ' + allPdca.length + ' · تاییدشده: ' + verifiedCount + (overdueCount > 0 ? ' · <span class="text-red-500">معوق: ' + overdueCount + '</span>' : '') + '</span>' +
            '</div>' +
            '<button type="button" data-action="open-pdca-new" class="h-8 px-3 rounded-lg text-xs font-medium bg-blue-600 hover:bg-blue-700 text-white inline-flex items-center gap-1.5">' + MP.icon('plus', 'w-3.5 h-3.5') + '<span>ثبت اقدام اصلاحی جدید</span></button>' +
          '</div>' +

          (filteredActions.length === 0
            ? '<div class="p-8 text-center text-xs text-slate-500">هیچ پرونده PDCA در این فیلتر ثبت نشده است.</div>'
            : '<div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">' +
                filteredActions.map(function (a) {
                  var stLabel = a.status === 'verified' ? 'تایید و بسته' : a.status === 'in_progress' ? 'در حال اقدام' : 'باز';
                  var stCls = a.status === 'verified' ? 'text-emerald-600 dark:text-emerald-400' : a.status === 'in_progress' ? 'text-amber-600 dark:text-amber-400' : 'text-red-500';
                  var relProd = a.relatedProductId ? productById.get(a.relatedProductId) : null;
                  var isOverdue = a.status !== 'verified' && a.dueDate && a.dueDate < '1404/06/15';
                  var lastHist = Array.isArray(a.history) && a.history.length > 0 ? a.history[a.history.length - 1] : null;
                  return (
                    '<div class="p-4 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 space-y-2 text-xs flex flex-col justify-between">' +
                      '<div class="space-y-1.5">' +
                        '<div class="flex items-center justify-between gap-2">' +
                          '<div class="flex items-center gap-1.5">' +
                            '<span class="font-tech uppercase text-[10px] font-bold text-blue-600 dark:text-blue-400">' + esc(a.pdcaStage) + '</span>' +
                            (a.isDemo ? '<span class="text-[9px] px-1 py-0.5 rounded bg-slate-200 dark:bg-slate-800 text-slate-500">نمونه</span>' : '') +
                            (isOverdue ? '<span class="text-[9px] px-1 py-0.5 rounded bg-red-50 dark:bg-red-950/40 text-red-500 font-medium">معوق</span>' : '') +
                          '</div>' +
                          '<span class="text-[11px] font-medium ' + stCls + '">' + stLabel + '</span>' +
                        '</div>' +
                        '<div class="font-bold text-slate-900 dark:text-slate-100">' + esc(a.title) + '</div>' +
                        ((relProd || a.relatedOperationName)
                          ? '<div class="text-[10px] text-slate-500">' + (relProd ? esc(relProd.name) : '') + (relProd && a.relatedOperationName ? ' · ' : '') + esc(a.relatedOperationName || '') + '</div>'
                          : '') +
                        '<p class="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">' + esc(a.description || a.detectedIssue || '') + '</p>' +
                        (a.deviationMagnitude ? '<div class="text-[10px] text-amber-600 dark:text-amber-400">انحراف: ' + esc(a.deviationMagnitude) + '</div>' : '') +
                        (a.rootCause ? '<div class="text-[11px] text-slate-500">ریشه خطا: ' + esc(a.rootCause) + '</div>' : '') +
                        (a.targetGoal ? '<div class="text-[11px] text-blue-600 dark:text-blue-400">هدف: ' + esc(a.targetGoal) + '</div>' : '') +
                        (a.actualResult ? '<div class="text-[11px] text-emerald-600 dark:text-emerald-400">نتیجه واقعی: ' + esc(a.actualResult) + '</div>' : '') +
                        (lastHist ? '<div class="text-[10px] text-slate-400 font-tech">آخرین رویداد: ' + esc(lastHist.note) + ' (' + ((a.history || []).length) + ' ثبت)</div>' : '') +
                      '</div>' +
                      '<div class="pt-2 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-500">' +
                        '<span>' + esc(a.owner) + ' · سررسید ' + esc(a.dueDate) + '</span>' +
                        '<div class="flex items-center gap-2">' +
                          '<button type="button" data-action="edit-pdca" data-pdca-id="' + esc(a.id) + '" class="text-blue-600 dark:text-blue-400 hover:underline cursor-pointer">ویرایش</button>' +
                          '<button type="button" data-action="delete-pdca" data-pdca-id="' + esc(a.id) + '" class="text-red-500 hover:underline cursor-pointer">حذف</button>' +
                        '</div>' +
                      '</div>' +
                    '</div>'
                  );
                }).join('') +
              '</div>') +
        '</section>' +
        pdcaModal +
      '</div>'
    );
  }

  function renderOperationsWorkspace(state) {
    var db = state.db;
    var ui = state.ui;
    var showDemo = !db.preferences || db.preferences.showDemoOperationalData !== false;
    var activeTab = state.activeOperationsTab || 'board';

    var demoCount =
      (db.productionOrders || []).filter(function (o) { return o.isDemo; }).length +
      (db.executions || []).filter(function (e) { return e.isDemo; }).length +
      (db.ganttTasks || []).filter(function (t) { return t.isDemo; }).length +
      (db.correctiveActions || []).filter(function (c) { return c.isDemo; }).length;

    var orders = (db.productionOrders || []).filter(function (o) { return showDemo ? true : !o.isDemo; });
    var totalOrders = orders.length;
    var inProgress = orders.filter(function (o) { return o.status === 'in_progress'; }).length;
    var completed = orders.filter(function (o) { return o.status === 'completed'; }).length;
    var blocked = orders.filter(function (o) { return o.status === 'blocked' || o.status === 'waiting'; }).length;
    var sumDone = orders.reduce(function (acc, o) { return acc + Number(o.completedQuantity || 0); }, 0);
    var sumRej = orders.reduce(function (acc, o) { return acc + Number(o.rejectedQuantity || 0); }, 0);

    var summaryHtml =
      '<div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">' +
        '<div class="p-4 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800"><div class="text-[11px] text-slate-500">کل سفارش‌های تولید</div><div class="text-base font-bold font-tech mt-1">' + MP.formatNumber(totalOrders) + ' سفارش</div></div>' +
        '<div class="p-4 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800"><div class="text-[11px] text-slate-500">در حال اجرا</div><div class="text-base font-bold font-tech text-teal-600 dark:text-teal-400 mt-1">' + MP.formatNumber(inProgress) + '</div></div>' +
        '<div class="p-4 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800"><div class="text-[11px] text-slate-500">تکمیل‌شده</div><div class="text-base font-bold font-tech text-emerald-600 dark:text-emerald-400 mt-1">' + MP.formatNumber(completed) + '</div></div>' +
        '<div class="p-4 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800"><div class="text-[11px] text-slate-500">منتظر / متوقف</div><div class="text-base font-bold font-tech text-amber-600 dark:text-amber-400 mt-1">' + MP.formatNumber(blocked) + '</div></div>' +
        '<div class="p-4 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800"><div class="text-[11px] text-slate-500">جمع تولید ثبت‌شده / ضایعات</div><div class="text-base font-bold font-tech mt-1">' + MP.formatNumber(sumDone) + ' <span class="text-xs text-red-500">(' + MP.formatNumber(sumRej) + ' ضایعات)</span></div></div>' +
      '</div>';

    var tabs = [
      { id: 'board', label: 'تابلوی کانبان تولید' },
      { id: 'logs', label: 'ثبت تولید و گزارش توقفات' },
      { id: 'pdca', label: 'چرخه بهبود PDCA' },
    ];

    var tabsHtml = '<div role="tablist" class="flex items-center gap-1.5 border-b border-slate-200 dark:border-slate-800 pb-2 overflow-x-auto">' +
      tabs.map(function (t) {
        var act = t.id === activeTab;
        return '<button type="button" role="tab" aria-selected="' + act + '" data-action="set-ops-tab" data-tab="' + t.id + '" class="px-3.5 py-2 rounded-lg text-xs font-medium whitespace-nowrap cursor-pointer ' + (act ? 'bg-blue-600 text-white' : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800') + '">' + t.label + '</button>';
      }).join('') +
    '</div>';

    var body = activeTab === 'board'
      ? renderOperationsBoard(state)
      : activeTab === 'logs'
      ? renderProductionLogView(state)
      : renderPdcaWorkspace(state);

    return '<div class="space-y-5">' + renderDemoControlBar(db, ui, demoCount) + summaryHtml + tabsHtml + body + '</div>';
  }

  MP.renderOperationsWorkspace = renderOperationsWorkspace;
})(typeof window !== 'undefined' ? window : globalThis);
