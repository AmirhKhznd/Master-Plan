(function (root) {
  'use strict';

  var MP = root.MP;
  var esc = MP.escapeHtml;

  var DEPT_STYLES = {
    cutting: 'bg-blue-600/90 text-white border-blue-500',
    sewing_internal: 'bg-teal-600 text-white border-teal-500',
    sewing_external: 'bg-indigo-600 text-white border-indigo-500',
    ironing: 'bg-emerald-600 text-white border-emerald-500',
    services: 'bg-amber-600 text-white border-amber-500',
  };

  var STATUS_LABELS = {
    planned: 'برنامه‌ریزی',
    ready: 'آماده',
    in_progress: 'در حال اجرا',
    waiting: 'منتظر',
    blocked: 'مسدود',
    completed: 'تکمیل',
  };

  function getPeriodCalendar(db) {
    var activePeriodId = (db.preferences && db.preferences.activePeriodId) || 'period-shahrivar';
    var period = (db.periods || []).find(function (p) { return p.id === activePeriodId; }) || (db.periods || [])[0] || {};
    var totalDays = Number(period.totalCalendarDays) || 31;
    var holidayDays = Array.isArray(period.holidayDays) && period.holidayDays.length > 0
      ? period.holidayDays
      : [7, 14, 21, 28, 30, 31];
    var holidaySet = new Set(holidayDays);

    var rawWeeks = Array.isArray(period.weeks) && period.weeks.length > 0
      ? period.weeks
      : [
          { weekIndex: 1, label: 'هفته ۱ (۱ تا ۷)', startDay: 1, endDay: 7, workingDays: 6 },
          { weekIndex: 2, label: 'هفته ۲ (۸ تا ۱۴)', startDay: 8, endDay: 14, workingDays: 6 },
          { weekIndex: 3, label: 'هفته ۳ (۱۵ تا ۲۱)', startDay: 15, endDay: 21, workingDays: 6 },
          { weekIndex: 4, label: 'هفته ۴ (۲۲ تا ۳۱)', startDay: 22, endDay: 31, workingDays: 7 },
        ];

    var weeks = rawWeeks.map(function (w, idx) {
      var sDay = Number(w.startDay) || (idx * 7 + 1);
      var eDay = Number(w.endDay) || (idx === rawWeeks.length - 1 ? totalDays : sDay + 6);
      var span = Math.max(1, eDay - sDay + 1);
      return {
        weekIndex: w.weekIndex || idx + 1,
        label: w.label || ('هفته ' + (idx + 1)),
        startDay: sDay,
        endDay: eDay,
        span: span,
        workingDays: Number(w.workingDays) || 6,
      };
    });

    return {
      name: period.name || 'شهریور ۱۴۰۴',
      totalDays: totalDays,
      holidaySet: holidaySet,
      weeks: weeks,
    };
  }

  function renderGanttWorkspace(state) {
    var db = state.db;
    var ui = state.ui;
    var cal = getPeriodCalendar(db);
    var TOTAL_DAYS = cal.totalDays;
    var holidaySet = cal.holidaySet;
    var showDemo = !db.preferences || db.preferences.showDemoOperationalData !== false;

    var allTasks = (db.ganttTasks || []).filter(function (t) {
      return showDemo ? true : !t.isDemo;
    });

    var tasks = allTasks.filter(function (t) {
      if (ui.ganttDeptFilter !== 'all' && t.department !== ui.ganttDeptFilter) return false;
      if (ui.ganttStatusFilter !== 'all' && t.status !== ui.ganttStatusFilter) return false;
      return true;
    });

    var taskById = new Map(allTasks.map(function (t) { return [t.id, t]; }));
    var productById = new Map(db.products.map(function (p) { return [p.id, p]; }));
    var componentById = new Map(db.components.map(function (c) { return [c.id, c]; }));
    var resourceById = new Map(db.resources.map(function (r) { return [r.id, r]; }));
    var workshopById = new Map(db.workshops.map(function (w) { return [w.id, w]; }));

    var periodObj = MP.store.getActivePeriod();

    // Daily capacity lookup per resource/workshop
    function getDailyCapacityForTask(t) {
      var res = resourceById.get(t.resourceId);
      if (res) {
        var cap = MP.computeResourceCapacities ? MP.computeResourceCapacities(res, periodObj) : { effectiveHourly: res.totalHourlyPieceCapacity || 300 };
        var shiftHrs = Number(res.shiftHours) || 8;
        if (res.department === 'sewing_internal') {
          var rte = (db.routings || []).find(function (r) {
            return r.componentId === t.componentId && r.category === 'sewing' && r.executionMode === 'internal';
          });
          var stitchLines = (rte && (rte.stitchLinesPerPiece || rte.suggestedStitchLinesPerPiece)) || 23;
          return (cap.effectiveHourly * shiftHrs) / stitchLines;
        }
        return cap.effectiveHourly * shiftHrs;
      }
      var ws = workshopById.get(t.resourceId);
      if (ws) {
        return (Number(ws.monthlyCapacityPieces) || 15000) / 25;
      }
      return null;
    }

    // Resource day concurrency & daily load alerts
    var dayLoads = new Map();
    allTasks.forEach(function (t) {
      var workDays = 0;
      var endDay = Math.min(TOTAL_DAYS, t.startDay + t.durationDays - 1);
      for (var dd = t.startDay; dd <= endDay; dd++) {
        if (!holidaySet.has(dd)) workDays += 1;
      }
      var denom = Math.max(1, workDays);
      var dailyDemand = Number(t.plannedQuantity || 0) / denom;
      for (var d = t.startDay; d <= endDay; d++) {
        var key = t.resourceId + ':' + d;
        var entry = dayLoads.get(key) || { count: 0, demand: 0 };
        entry.count += 1;
        if (!holidaySet.has(d)) entry.demand += dailyDemand;
        dayLoads.set(key, entry);
      }
    });

    var overloadTaskIds = new Set();
    var capacityAlertIds = new Set();
    var depConflictTaskIds = new Set();
    var holidayOverlapIds = new Set();
    var missingResourceIds = new Set();

    tasks.forEach(function (t) {
      var dailyCap = getDailyCapacityForTask(t);
      if (dailyCap === null) {
        missingResourceIds.add(t.id);
      }
      var endDay = Math.min(TOTAL_DAYS, t.startDay + t.durationDays - 1);
      for (var d = t.startDay; d <= endDay; d++) {
        if (holidaySet.has(d)) {
          holidayOverlapIds.add(t.id);
        }
        var ld = dayLoads.get(t.resourceId + ':' + d);
        if (ld) {
          if (ld.count > 1) overloadTaskIds.add(t.id);
          if (dailyCap !== null && ld.demand > dailyCap * 1.02) capacityAlertIds.add(t.id);
        }
      }
      if (t.dependsOnTaskId) {
        var pred = taskById.get(t.dependsOnTaskId);
        if (pred && t.startDay < pred.startDay + pred.durationDays) {
          depConflictTaskIds.add(t.id);
        }
      }
    });

    // Grouping
    var groupsMap = new Map();
    if (ui.ganttGroupBy === 'flat') {
      groupsMap.set('همه عملیات برنامه‌ریزی‌شده (' + cal.name + ')', tasks);
    } else {
      tasks.forEach(function (t) {
        var key = ui.ganttGroupBy === 'resource'
          ? t.resourceName
          : ((productById.get(t.productId) || {}).name || 'محصول');
        if (!groupsMap.has(key)) groupsMap.set(key, []);
        groupsMap.get(key).push(t);
      });
    }
    var grouped = Array.from(groupsMap.entries());

    var timelineMinWidthClass = ui.ganttZoom === 'compact'
      ? 'w-full min-w-[1140px]'
      : ui.ganttZoom === 'standard'
      ? 'min-w-[1260px]'
      : 'min-w-[1440px]';

    var dayHeadersHtml = '';
    var gridBgHtml = '';
    for (var dIdx = 1; dIdx <= TOTAL_DAYS; dIdx++) {
      var isHol = holidaySet.has(dIdx);
      dayHeadersHtml +=
        '<div title="' + (isHol ? 'روز تعطیل / جمعه (خارج از روز کاری عادی)' : 'روز کاری ' + dIdx) + '" class="py-1.5 text-center font-tech text-[10px] border-l border-slate-100 dark:border-slate-800/70 ' + (isHol ? 'bg-amber-50/80 dark:bg-amber-950/30 text-amber-600 dark:text-amber-400 font-bold' : 'text-slate-500') + '">' + dIdx + '</div>';
      gridBgHtml +=
        '<div class="border-l border-slate-100 dark:border-slate-800/50 ' + (isHol ? 'bg-amber-50/40 dark:bg-amber-950/15' : '') + '"></div>';
    }

    var selectedTask = allTasks.find(function (t) { return t.id === state.ganttSelectedTaskId; }) || null;
    var selectedTaskAlertNotes = [];
    if (selectedTask) {
      if (depConflictTaskIds.has(selectedTask.id)) selectedTaskAlertNotes.push('تضاد توالی با عملیات پیش‌نیاز');
      if (capacityAlertIds.has(selectedTask.id)) selectedTaskAlertNotes.push('سرریز بار روزانه از ظرفیت موثر منبع');
      if (overloadTaskIds.has(selectedTask.id)) selectedTaskAlertNotes.push('همپوشانی همزمان دو کار روی یک منبع');
      if (holidayOverlapIds.has(selectedTask.id)) selectedTaskAlertNotes.push('بازه شامل روز تعطیل است');
      if (missingResourceIds.has(selectedTask.id)) selectedTaskAlertNotes.push('منبع/کارگاه تخصیص‌یافته یافت نشد');
    }

    var gridColsClass = TOTAL_DAYS === 31 ? 'grid-cols-31' : 'grid-cols-28';

    var groupsHtml = grouped.length === 0
      ? '<div class="p-8 text-center text-xs text-slate-500">هیچ عملیات گانتی برای نمایش در این فیلتر وجود ندارد.</div>'
      : grouped.map(function (entry) {
          var groupTitle = entry[0];
          var groupTasks = entry[1];
          var rowsHtml = groupTasks.map(function (t) {
            var clampedStart = Math.max(1, Math.min(TOTAL_DAYS, t.startDay));
            var clampedDur = Math.max(1, Math.min(TOTAL_DAYS + 1 - clampedStart, t.durationDays));
            var rightPct = ((clampedStart - 1) / TOTAL_DAYS) * 100;
            var widthPct = (clampedDur / TOTAL_DAYS) * 100;
            var hasOverload = overloadTaskIds.has(t.id) || capacityAlertIds.has(t.id);
            var hasDepErr = depConflictTaskIds.has(t.id) || missingResourceIds.has(t.id);
            var isSelected = t.id === state.ganttSelectedTaskId;
            var pctDone = t.plannedQuantity > 0 ? Math.min(100, Math.round((t.actualQuantity / t.plannedQuantity) * 100)) : 0;
            var comp = componentById.get(t.componentId);

            var borderRing = hasDepErr
              ? 'ring-2 ring-red-500'
              : hasOverload
              ? 'ring-2 ring-amber-400'
              : isSelected
              ? 'ring-2 ring-white/70'
              : '';

            return (
              '<div class="flex items-center border-b border-slate-100 dark:border-slate-800/70 hover:bg-slate-50/70 dark:hover:bg-slate-800/30">' +
                '<div class="w-64 shrink-0 px-3 py-2 border-l border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">' +
                  '<button type="button" data-action="gantt-select-task" data-task-id="' + esc(t.id) + '" class="min-w-0 text-right cursor-pointer">' +
                    '<div class="text-xs font-medium truncate flex items-center gap-1">' +
                      '<span class="truncate">' + esc(t.title) + '</span>' +
                      (t.isDemo ? '<span class="text-[9px] px-1 py-0.5 rounded bg-slate-200 dark:bg-slate-800 text-slate-500 shrink-0">نمونه</span>' : '') +
                    '</div>' +
                    '<div class="text-[10px] text-slate-500 font-tech">' +
                      (comp ? esc(comp.name) + ' · ' : '') +
                      'روز ' + clampedStart + ' تا ' + (clampedStart + clampedDur - 1) + ' · ' + MP.formatNumber(t.plannedQuantity) + ' قطعه' +
                    '</div>' +
                  '</button>' +
                  '<div class="flex items-center gap-0.5 shrink-0">' +
                    '<button type="button" data-action="gantt-shift-day" data-task-id="' + esc(t.id) + '" data-delta="-1" aria-label="جلو کشیدن ' + esc(t.title) + '" class="p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-700">' + MP.icon('chevronRight', 'w-3 h-3') + '</button>' +
                    '<button type="button" data-action="gantt-shift-day" data-task-id="' + esc(t.id) + '" data-delta="1" aria-label="عقب بردن ' + esc(t.title) + '" class="p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-700">' + MP.icon('chevronLeft', 'w-3 h-3') + '</button>' +
                  '</div>' +
                '</div>' +
                '<div class="flex-1 relative h-12" data-gantt-track="' + esc(t.id) + '">' +
                  '<div class="absolute inset-0 grid ' + gridColsClass + ' pointer-events-none">' + gridBgHtml + '</div>' +
                  '<button type="button" data-gantt-bar="' + esc(t.id) + '" tabindex="0" aria-label="' + esc(t.title) + ' از روز ' + clampedStart + ' به مدت ' + clampedDur + ' روز" class="absolute top-2 bottom-2 rounded-lg border px-2 flex items-center justify-between gap-1 text-[11px] font-medium shadow-sm cursor-grab transition-all overflow-hidden ' + (DEPT_STYLES[t.department] || DEPT_STYLES.cutting) + ' ' + borderRing + '" style="right: ' + rightPct + '%; width: ' + widthPct + '%;">' +
                    '<span class="truncate pointer-events-none">' + esc(t.title) + '</span>' +
                    '<span class="font-tech text-[10px] opacity-90 shrink-0 pointer-events-none">' + pctDone + '%</span>' +
                    '<span data-gantt-resize="' + esc(t.id) + '" title="تغییر مدت زمان" class="absolute left-0 top-0 bottom-0 w-2 cursor-ew-resize bg-black/20 hover:bg-black/40"></span>' +
                  '</button>' +
                '</div>' +
              '</div>'
            );
          }).join('');

          return (
            '<div>' +
              '<div class="px-3 py-1.5 bg-slate-100/80 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-[11px] font-bold text-slate-700 dark:text-slate-200">' + esc(groupTitle) + '</div>' +
              rowsHtml +
            '</div>'
          );
        }).join('');

    var resourceOptions = db.resources.map(function (r) {
      return { id: r.id, name: r.name + ' (ظرفیت داخلی)' };
    }).concat(db.workshops.filter(function (w) { return w.active; }).map(function (w) {
      return { id: w.id, name: w.name + ' (کارگاه برون‌سپاری)' };
    }));

    var inspectorHtml = selectedTask
      ? '<section class="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-4">' +
          '<div class="flex flex-wrap items-center justify-between gap-2">' +
            '<div>' +
              '<h3 class="text-xs font-bold text-slate-900 dark:text-slate-100">بازرس زمانبندی: ' + esc(selectedTask.title) + '</h3>' +
              (selectedTaskAlertNotes.length > 0
                ? '<div class="text-[11px] text-amber-600 dark:text-amber-400 mt-0.5">' + esc(selectedTaskAlertNotes.join(' · ')) + '</div>'
                : '') +
            '</div>' +
            '<button type="button" data-action="gantt-delete-task" data-task-id="' + esc(selectedTask.id) + '" class="inline-flex items-center gap-1 px-2.5 py-1 rounded text-xs text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30 cursor-pointer">' + MP.icon('trash2', 'w-3.5 h-3.5') + '<span>حذف</span></button>' +
          '</div>' +
          '<div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 text-xs">' +
            '<label class="space-y-1"><span class="text-slate-500 block">روز شروع (۱..' + TOTAL_DAYS + ')</span><input type="number" min="1" max="' + TOTAL_DAYS + '" data-focus-id="gt-start-' + esc(selectedTask.id) + '" data-action="gantt-edit-num" data-task-id="' + esc(selectedTask.id) + '" data-field="startDay" value="' + selectedTask.startDay + '" class="w-full h-8 px-2.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-tech" /></label>' +
            '<label class="space-y-1"><span class="text-slate-500 block">مدت (روز)</span><input type="number" min="1" max="' + TOTAL_DAYS + '" data-focus-id="gt-dur-' + esc(selectedTask.id) + '" data-action="gantt-edit-num" data-task-id="' + esc(selectedTask.id) + '" data-field="durationDays" value="' + selectedTask.durationDays + '" class="w-full h-8 px-2.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-tech" /></label>' +
            '<label class="space-y-1"><span class="text-slate-500 block">وضعیت</span>' +
              '<select data-action="gantt-edit-field" data-task-id="' + esc(selectedTask.id) + '" data-field="status" class="w-full h-8 px-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700">' +
                Object.keys(STATUS_LABELS).map(function (st) { return '<option value="' + st + '"' + (selectedTask.status === st ? ' selected' : '') + '>' + STATUS_LABELS[st] + '</option>'; }).join('') +
              '</select></label>' +
            '<label class="space-y-1"><span class="text-slate-500 block">منبع / کارگاه مجری</span>' +
              '<select data-action="gantt-reassign-resource" data-task-id="' + esc(selectedTask.id) + '" class="w-full h-8 px-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700">' +
                resourceOptions.map(function (ro) {
                  return '<option value="' + esc(ro.id) + '"' + (selectedTask.resourceId === ro.id ? ' selected' : '') + '>' + esc(ro.name) + '</option>';
                }).join('') +
              '</select></label>' +
            '<label class="space-y-1"><span class="text-slate-500 block">وابسته به عملیات</span>' +
              '<select data-action="gantt-edit-field" data-task-id="' + esc(selectedTask.id) + '" data-field="dependsOnTaskId" class="w-full h-8 px-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700">' +
                '<option value="">بدون پیش‌نیاز</option>' +
                allTasks.filter(function (o) { return o.id !== selectedTask.id; }).map(function (o) {
                  return '<option value="' + esc(o.id) + '"' + (selectedTask.dependsOnTaskId === o.id ? ' selected' : '') + '>' + esc(o.title) + '</option>';
                }).join('') +
              '</select></label>' +
            '<div class="space-y-1">' +
              '<span class="text-slate-500 block">پیشرفت واقعی (منبع یکتای گزارش کار)</span>' +
              '<div class="h-8 px-2.5 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-1 font-tech">' +
                '<span class="text-emerald-600 dark:text-emerald-400 font-bold">' + MP.formatNumber(selectedTask.actualQuantity) + ' / ' + MP.formatNumber(selectedTask.plannedQuantity) + '</span>' +
                '<button type="button" data-action="gantt-open-log" data-order-id="' + esc(selectedTask.orderId || '') + '" class="text-[10px] text-blue-600 dark:text-blue-400 hover:underline font-sans cursor-pointer">ثبت گزارش</button>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</section>'
      : '';

    // Modal state helpers
    var activeProducts = db.products.filter(function (p) { return !p.archived; });
    var addProdId = ui.ganttAddProductId && activeProducts.some(function (p) { return p.id === ui.ganttAddProductId; })
      ? ui.ganttAddProductId
      : (activeProducts[0] ? activeProducts[0].id : '');
    var prodComponents = db.components.filter(function (c) { return c.productId === addProdId; });
    var addCompId = ui.ganttAddComponentId && prodComponents.some(function (c) { return c.id === ui.ganttAddComponentId; })
      ? ui.ganttAddComponentId
      : (prodComponents[0] ? prodComponents[0].id : '');
    var compRoutings = db.routings
      .filter(function (r) { return r.productId === addProdId && r.componentId === addCompId; })
      .sort(function (a, b) { return a.sequence - b.sequence; });
    var addOpId = ui.ganttAddOperationId || (compRoutings[0] ? compRoutings[0].operationId : 'op-cutting');

    var activeCalc = MP.store.getActiveCalculations();
    var compCalc = activeCalc && activeCalc.componentResults
      ? activeCalc.componentResults.find(function (r) { return r.componentId === addCompId; })
      : null;
    var defaultQty = compCalc ? Math.max(1, Math.round(compCalc.achievablePieces)) : 1280;

    var compatibleOrders = db.productionOrders.filter(function (o) {
      return o.productId === addProdId && (!o.componentId || o.componentId === addCompId);
    });

    var addModalHtml = state.ganttAddOpen
      ? '<div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs" data-action="gantt-close-add">' +
          '<form id="gantt-add-form" class="w-full max-w-lg bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4 shadow-2xl" data-stop-propagation="1">' +
            '<div class="flex items-center justify-between"><h3 class="text-sm font-bold">افزودن عملیات به گانت (' + esc(cal.name) + ')</h3><button type="button" data-action="gantt-close-add" aria-label="بستن">' + MP.icon('x', 'w-4 h-4') + '</button></div>' +
            '<div class="space-y-3 text-xs">' +
              '<div class="grid grid-cols-1 sm:grid-cols-2 gap-3">' +
                '<label class="space-y-1 block"><span class="text-slate-500 block">مدل محصول</span><select name="productId" data-action="gantt-add-prod-change" class="w-full h-9 px-2.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700">' +
                  activeProducts.map(function (p) { return '<option value="' + esc(p.id) + '"' + (p.id === addProdId ? ' selected' : '') + '>' + esc(p.name) + '</option>'; }).join('') +
                '</select></label>' +
                '<label class="space-y-1 block"><span class="text-slate-500 block">جزء محصول (Component)</span><select name="componentId" data-action="gantt-add-comp-change" class="w-full h-9 px-2.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700">' +
                  prodComponents.map(function (c) { return '<option value="' + esc(c.id) + '"' + (c.id === addCompId ? ' selected' : '') + '>' + esc(c.name) + ' (' + esc(c.fabricType) + ')</option>'; }).join('') +
                '</select></label>' +
              '</div>' +
              '<div class="grid grid-cols-1 sm:grid-cols-2 gap-3">' +
                '<label class="space-y-1 block"><span class="text-slate-500 block">عملیات تولید</span><select name="operationId" data-action="gantt-add-op-change" class="w-full h-9 px-2.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700">' +
                  db.operations.map(function (op) {
                    var inOpc = compRoutings.some(function (r) { return r.operationId === op.id; });
                    return '<option value="' + esc(op.id) + '"' + (op.id === addOpId ? ' selected' : '') + '>' + esc(op.name) + (inOpc ? ' (در OPC)' : '') + '</option>';
                  }).join('') +
                '</select></label>' +
                '<label class="space-y-1 block"><span class="text-slate-500 block">منبع / کارگاه مجری</span><select name="resourceId" class="w-full h-9 px-2.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700">' +
                  resourceOptions.map(function (ro) {
                    return '<option value="' + esc(ro.id) + '">' + esc(ro.name) + '</option>';
                  }).join('') +
                '</select></label>' +
              '</div>' +
              '<div class="grid grid-cols-1 sm:grid-cols-2 gap-3">' +
                '<label class="space-y-1 block"><span class="text-slate-500 block">اتصال به سفارش تولید (اختیاری)</span><select name="orderId" class="w-full h-9 px-2.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700">' +
                  '<option value="">تطبیق خودکار / بدون سفارش مستقیم</option>' +
                  compatibleOrders.map(function (o) {
                    return '<option value="' + esc(o.id) + '">' + esc(o.orderNumber) + ' · ' + esc(o.operationName) + '</option>';
                  }).join('') +
                '</select></label>' +
                '<label class="space-y-1 block"><span class="text-slate-500 block">وابسته به عملیات (پیش‌نیاز)</span><select name="dependsOnTaskId" class="w-full h-9 px-2.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700">' +
                  '<option value="">بدون پیش‌نیاز</option>' +
                  allTasks.map(function (t) {
                    return '<option value="' + esc(t.id) + '">' + esc(t.title) + ' (روز ' + t.startDay + ')</option>';
                  }).join('') +
                '</select></label>' +
              '</div>' +
              '<div class="grid grid-cols-3 gap-3">' +
                '<label class="space-y-1 block"><span class="text-slate-500 block">روز شروع (۱..' + TOTAL_DAYS + ')</span><input type="number" name="startDay" min="1" max="' + TOTAL_DAYS + '" value="1" class="w-full h-9 px-2.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-tech" /></label>' +
                '<label class="space-y-1 block"><span class="text-slate-500 block">مدت (روز)</span><input type="number" name="durationDays" min="1" max="' + TOTAL_DAYS + '" value="4" class="w-full h-9 px-2.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-tech" /></label>' +
                '<label class="space-y-1 block"><span class="text-slate-500 block">تیراژ هدف (AJ)</span><input type="number" name="plannedQuantity" min="1" value="' + defaultQty + '" class="w-full h-9 px-2.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-tech" /></label>' +
              '</div>' +
            '</div>' +
            '<div class="flex justify-end gap-2 pt-2"><button type="button" data-action="gantt-close-add" class="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs">انصراف</button><button type="submit" class="px-4 py-1.5 rounded-lg bg-blue-600 text-white text-xs font-medium">ایجاد وظیفه</button></div>' +
          '</form>' +
        '</div>'
      : '';

    return (
      '<div class="space-y-5">' +
        '<section class="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex flex-col xl:flex-row xl:items-center justify-between gap-3">' +
          '<div class="flex flex-wrap items-center gap-2">' +
            '<select aria-label="گروه‌بندی گانت" data-action="gantt-group-by" class="h-9 px-2.5 rounded-lg text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700">' +
              '<option value="resource"' + (ui.ganttGroupBy === 'resource' ? ' selected' : '') + '>گروه‌بندی بر اساس منبع / کارگاه</option>' +
              '<option value="product"' + (ui.ganttGroupBy === 'product' ? ' selected' : '') + '>گروه‌بندی بر اساس مدل محصول</option>' +
              '<option value="flat"' + (ui.ganttGroupBy === 'flat' ? ' selected' : '') + '>نمایش خطی همه عملیات</option>' +
            '</select>' +
            '<select aria-label="فیلتر واحد گانت" data-action="gantt-dept-filter" class="h-9 px-2.5 rounded-lg text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700">' +
              '<option value="all"' + (ui.ganttDeptFilter === 'all' ? ' selected' : '') + '>همه واحدها</option>' +
              '<option value="cutting"' + (ui.ganttDeptFilter === 'cutting' ? ' selected' : '') + '>برش</option>' +
              '<option value="sewing_internal"' + (ui.ganttDeptFilter === 'sewing_internal' ? ' selected' : '') + '>دوخت داخل</option>' +
              '<option value="sewing_external"' + (ui.ganttDeptFilter === 'sewing_external' ? ' selected' : '') + '>دوخت بیرون</option>' +
              '<option value="ironing"' + (ui.ganttDeptFilter === 'ironing' ? ' selected' : '') + '>اتو و بسته‌بندی</option>' +
              '<option value="services"' + (ui.ganttDeptFilter === 'services' ? ' selected' : '') + '>خدمات تکمیلی</option>' +
            '</select>' +
            '<select aria-label="فیلتر وضعیت گانت" data-action="gantt-status-filter" class="h-9 px-2.5 rounded-lg text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700">' +
              '<option value="all"' + (ui.ganttStatusFilter === 'all' ? ' selected' : '') + '>همه وضعیت‌ها</option>' +
              Object.keys(STATUS_LABELS).map(function (st) {
                return '<option value="' + st + '"' + (ui.ganttStatusFilter === st ? ' selected' : '') + '>' + STATUS_LABELS[st] + '</option>';
              }).join('') +
            '</select>' +
            '<div class="flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 p-0.5 text-xs">' +
              ['compact', 'standard', 'wide'].map(function (z) {
                var lbl = z === 'compact' ? 'نمای ' + TOTAL_DAYS + ' روزه کامل' : z === 'standard' ? 'متوسط' : 'بزرگ‌نمایی';
                return '<button type="button" data-action="gantt-zoom" data-zoom="' + z + '" class="px-2.5 py-1 rounded-md cursor-pointer ' + (ui.ganttZoom === z ? 'bg-blue-600 text-white' : 'text-slate-600 dark:text-slate-300') + '">' + lbl + '</button>';
              }).join('') +
            '</div>' +
          '</div>' +
          '<div class="flex flex-wrap items-center gap-2">' +
            (capacityAlertIds.size > 0
              ? '<span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-[11px] text-red-700 dark:text-red-300">' + MP.icon('alertTriangle', 'w-3.5 h-3.5') + '<span>سرریز ظرفیت موثر (' + capacityAlertIds.size + ')</span></span>'
              : '') +
            (overloadTaskIds.size > 0
              ? '<span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-[11px] text-amber-700 dark:text-amber-300">' + MP.icon('alertTriangle', 'w-3.5 h-3.5') + '<span>تداخل همزمانی (' + overloadTaskIds.size + ')</span></span>'
              : '') +
            (depConflictTaskIds.size > 0
              ? '<span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-[11px] text-red-700 dark:text-red-300">' + MP.icon('alertTriangle', 'w-3.5 h-3.5') + '<span>تضاد توالی (' + depConflictTaskIds.size + ')</span></span>'
              : '') +
            (holidayOverlapIds.size > 0
              ? '<span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-[11px] text-amber-700 dark:text-amber-300">همپوشانی تعطیلات (' + holidayOverlapIds.size + ')</span>'
              : '') +
            '<button type="button" data-action="gantt-sync-plan" class="h-9 px-3 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap">' + MP.icon('refreshCw', 'w-3.5 h-3.5') + '<span>همگام‌سازی تیراژ با برنامه</span></button>' +
            '<button type="button" data-action="gantt-open-add" class="h-9 px-3 rounded-lg text-xs font-medium bg-blue-600 hover:bg-blue-700 text-white inline-flex items-center gap-1.5 cursor-pointer">' + MP.icon('plus', 'w-3.5 h-3.5') + '<span>افزودن به گانت</span></button>' +
          '</div>' +
        '</section>' +

        '<section class="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">' +
          '<div class="px-4 py-2 bg-slate-50/70 dark:bg-slate-900/50 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">' +
            '<span>دوره فعال: <strong class="text-slate-700 dark:text-slate-200">' + esc(cal.name) + '</strong> (' + TOTAL_DAYS + ' روز تقویمی · ستون‌های زردرنگ: روزهای تعطیل [' + Array.from(holidaySet).join('، ') + '])</span>' +
            '<span>تغییرات واقعی تولید صرفاً از «ثبت تولید» بازمحاسبه می‌شوند.</span>' +
          '</div>' +
          '<div class="overflow-x-auto">' +
            '<div class="' + timelineMinWidthClass + '">' +
              '<div class="flex border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/90">' +
                '<div class="w-64 shrink-0 px-3 py-2.5 text-xs font-bold border-l border-slate-200 dark:border-slate-800 flex items-center">منبع / عملیات تولید</div>' +
                '<div class="flex-1">' +
                  '<div class="grid ' + gridColsClass + ' border-b border-slate-200 dark:border-slate-800">' +
                    cal.weeks.map(function (w) {
                      return '<div class="col-span-' + w.span + ' px-2 py-1 text-[11px] font-semibold text-center text-slate-600 dark:text-slate-300 border-l border-slate-200 dark:border-slate-800">' + esc(w.label) + ' <span class="text-[10px] font-tech text-slate-400">(' + w.workingDays + ' روز کاری)</span></div>';
                    }).join('') +
                  '</div>' +
                  '<div class="grid ' + gridColsClass + '">' + dayHeadersHtml + '</div>' +
                '</div>' +
              '</div>' +
              groupsHtml +
            '</div>' +
          '</div>' +
        '</section>' +
        inspectorHtml +
        addModalHtml +
      '</div>'
    );
  }

  MP.renderGanttWorkspace = renderGanttWorkspace;
})(typeof window !== 'undefined' ? window : globalThis);
