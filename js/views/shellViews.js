(function (root) {
  'use strict';

  var MP = root.MP;
  var esc = MP.escapeHtml;

  var NAV_ITEMS = [
    { id: 'planning', label: 'برنامه‌ریزی و شبیه‌سازی', subtitle: 'جدول برنامه کل، سناریوها، MRP و ظرفیت', icon: 'calculator' },
    { id: 'master_data', label: 'اطلاعات پایه و OPC', subtitle: 'مدل‌ها، پک، BOM، منابع و کارگاه‌ها', icon: 'database' },
    { id: 'gantt', label: 'زمانبندی گانت عملیات', subtitle: 'تقویم ۳۱ روزه، ظرفیت و وابستگی‌ها', icon: 'calendarRange' },
    { id: 'operations', label: 'عملیات کارگاهی و PDCA', subtitle: 'کانبان، ثبت تولید و اقدامات اصلاحی', icon: 'kanban' },
    { id: 'dashboards', label: 'داشبوردهای عملکرد', subtitle: 'شاخص‌های مدیریتی دوره', icon: 'barChart3' },
  ];

  function renderNavButtons(activeWorkspace) {
    return NAV_ITEMS.map(function (item) {
      var active = item.id === activeWorkspace;
      var cls = active
        ? 'bg-blue-600 text-white shadow-sm'
        : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70';
      return (
        '<button type="button" data-action="set-workspace" data-workspace="' + item.id + '" class="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-right transition-colors cursor-pointer ' + cls + '">' +
          MP.icon(item.icon, 'w-4 h-4 shrink-0') +
          '<div class="min-w-0 flex-1">' +
            '<div class="text-xs font-semibold truncate">' + esc(item.label) + '</div>' +
            '<div class="text-[10px] opacity-75 truncate">' + esc(item.subtitle) + '</div>' +
          '</div>' +
        '</button>'
      );
    }).join('');
  }

  function renderFormulaInspectorDrawer(state) {
    var modal = state.formulaModal;
    if (!modal || !modal.trace) return '';
    var trace = modal.trace;

    var inputsHtml = (trace.inputs || []).map(function (inp) {
      var valText = typeof inp.value === 'number' ? MP.formatNumber(inp.value, 2) : esc(inp.value);
      return (
        '<div class="flex items-center justify-between py-2 border-b border-slate-100 dark:border-slate-800 text-xs">' +
          '<span class="text-slate-600 dark:text-slate-300">' + esc(inp.label) + '</span>' +
          '<span class="font-tech font-semibold tabular-nums">' + valText + '</span>' +
        '</div>'
      );
    }).join('');

    var stepsHtml = (trace.steps || []).map(function (st, idx) {
      return (
        '<div class="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs leading-relaxed">' +
          '<span class="font-tech text-blue-600 dark:text-blue-400 font-bold ml-1">' + (idx + 1) + '.</span> ' +
          esc(st) +
        '</div>'
      );
    }).join('');

    return (
      '<div class="fixed inset-0 z-50 flex justify-end bg-slate-950/50 backdrop-blur-xs" data-action="backdrop-close-formula">' +
        '<aside role="dialog" aria-modal="true" aria-label="بازرس فرمول محاسباتی" class="w-full max-w-md bg-white dark:bg-[#111827] border-r border-slate-200 dark:border-slate-800 h-full flex flex-col shadow-2xl overflow-hidden" data-stop-propagation="1">' +
          '<div class="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">' +
            '<div>' +
              '<div class="text-[11px] font-medium text-blue-600 dark:text-blue-400">بازرس فرمول اکسل (MP 5-6-7)</div>' +
              '<h2 class="text-sm font-bold text-slate-900 dark:text-slate-100 mt-0.5">' + esc(trace.title) + '</h2>' +
            '</div>' +
            '<button type="button" data-action="close-formula" aria-label="بستن بازرس فرمول" class="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800">' +
              MP.icon('x', 'w-4 h-4') +
            '</button>' +
          '</div>' +
          '<div class="p-5 overflow-y-auto flex-1 space-y-5">' +
            '<div class="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 space-y-1">' +
              '<div class="text-xs font-bold text-slate-900 dark:text-slate-100">' + esc(modal.productName) + '</div>' +
              '<div class="text-[11px] text-slate-500">' + esc(modal.componentName) + '</div>' +
              '<div class="pt-2 flex items-center justify-between text-xs">' +
                '<span class="text-slate-500">مرجع سلول:</span>' +
                '<span class="font-tech font-semibold text-blue-600 dark:text-blue-400" dir="ltr">' + esc(trace.excelReference) + '</span>' +
              '</div>' +
              '<div class="pt-1 flex items-center justify-between text-xs">' +
                '<span class="text-slate-500">فرمول اکسل:</span>' +
                '<code class="font-tech text-[11px] px-2 py-0.5 rounded bg-slate-200/70 dark:bg-slate-800 text-slate-800 dark:text-slate-200" dir="ltr">' + esc(trace.excelFormula) + '</code>' +
              '</div>' +
            '</div>' +
            '<div>' +
              '<h3 class="text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">مقادیر ورودی</h3>' +
              '<div>' + inputsHtml + '</div>' +
            '</div>' +
            '<div class="space-y-2">' +
              '<h3 class="text-xs font-bold text-slate-700 dark:text-slate-300">گام‌های محاسبه</h3>' +
              stepsHtml +
            '</div>' +
            (trace.notes
              ? '<div class="p-3 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-xs text-amber-700 dark:text-amber-300">' +
                  esc(trace.notes) +
                '</div>'
              : '') +
            '<div class="p-4 rounded-xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 flex items-center justify-between">' +
              '<span class="text-xs font-semibold text-blue-700 dark:text-blue-300">نتیجه نهایی محاسبه</span>' +
              '<span class="text-base font-tech font-bold text-blue-700 dark:text-blue-300 tabular-nums">' +
                MP.formatNumber(trace.result, 2) + ' ' + esc(trace.unit) +
              '</span>' +
            '</div>' +
          '</div>' +
          '<div class="p-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between">' +
            '<button type="button" data-action="open-data-dict" class="text-xs text-blue-600 dark:text-blue-400 hover:underline">مشاهده در فرهنگ داده اکسل</button>' +
            '<button type="button" data-action="close-formula" class="px-4 py-2 rounded-lg text-xs font-medium bg-slate-900 dark:bg-slate-800 text-white">بستن</button>' +
          '</div>' +
        '</aside>' +
      '</div>'
    );
  }

  function renderCommandPalette(state) {
    if (!state.commandPaletteOpen) return '';
    var q = (state.ui.cmdQuery || '').trim().toLowerCase();
    var db = state.db;

    var matchingProducts = db.products
      .filter(function (p) {
        return !q || p.name.toLowerCase().indexOf(q) !== -1 || p.group.toLowerCase().indexOf(q) !== -1;
      })
      .slice(0, 8);

    var matchingOrders = db.productionOrders
      .filter(function (o) {
        return !q || o.orderNumber.toLowerCase().indexOf(q) !== -1 || o.operationName.toLowerCase().indexOf(q) !== -1 || o.resourceOrWorkshopName.toLowerCase().indexOf(q) !== -1;
      })
      .slice(0, 5);

    return (
      '<div class="fixed inset-0 z-60 flex items-start justify-center pt-12 p-4 bg-slate-950/60 backdrop-blur-xs" data-action="close-command-palette">' +
        '<div role="dialog" aria-modal="true" aria-label="جستجوی سریع" class="w-full max-w-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-700 rounded-xl shadow-2xl overflow-hidden" data-stop-propagation="1">' +
          '<div class="p-3 border-b border-slate-200 dark:border-slate-800 flex items-center gap-2">' +
            MP.icon('search', 'w-4 h-4 text-slate-400 shrink-0') +
            '<input type="text" data-focus-id="cmd-search" data-action="cmd-search-input" value="' + esc(state.ui.cmdQuery) + '" placeholder="جستجوی مدل محصول، سفارش تولید، کارگاه یا جابجایی بخش..." aria-label="جستجوی سریع فرمان و مدل" class="flex-1 h-8 bg-transparent text-xs focus:outline-none" />' +
            '<button type="button" data-action="close-command-palette" class="px-2 py-1 rounded text-[11px] bg-slate-100 dark:bg-slate-800 text-slate-500">ESC</button>' +
          '</div>' +
          '<div class="max-h-96 overflow-y-auto p-3 space-y-4">' +
            '<div>' +
              '<div class="text-[11px] font-semibold text-slate-400 mb-1.5 px-2">بخش‌های سامانه</div>' +
              '<div class="grid grid-cols-1 sm:grid-cols-2 gap-1">' +
                NAV_ITEMS.map(function (nav) {
                  return '<button type="button" data-action="cmd-go-workspace" data-workspace="' + nav.id + '" class="flex items-center gap-2 px-2.5 py-2 rounded-lg text-xs text-right hover:bg-slate-100 dark:hover:bg-slate-800">' +
                    MP.icon(nav.icon, 'w-3.5 h-3.5 text-blue-500') +
                    '<span>' + esc(nav.label) + '</span>' +
                  '</button>';
                }).join('') +
              '</div>' +
            '</div>' +
            '<div>' +
              '<div class="text-[11px] font-semibold text-slate-400 mb-1.5 px-2">مدل‌های محصول (' + matchingProducts.length + ')</div>' +
              '<div class="space-y-1">' +
                matchingProducts.map(function (p) {
                  return '<button type="button" data-action="cmd-open-product" data-product-id="' + esc(p.id) + '" class="w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-xs text-right hover:bg-slate-100 dark:hover:bg-slate-800">' +
                    '<span class="font-medium">' + esc(p.name) + '</span>' +
                    '<span class="text-[11px] text-slate-500">' + esc(p.group) + ' · #' + p.rowIndex + '</span>' +
                  '</button>';
                }).join('') +
              '</div>' +
            '</div>' +
            (matchingOrders.length > 0
              ? '<div>' +
                  '<div class="text-[11px] font-semibold text-slate-400 mb-1.5 px-2">سفارش‌های تولید</div>' +
                  '<div class="space-y-1">' +
                    matchingOrders.map(function (o) {
                      return '<button type="button" data-action="cmd-open-order" data-order-id="' + esc(o.id) + '" class="w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-xs text-right hover:bg-slate-100 dark:hover:bg-slate-800">' +
                        '<span class="font-tech">' + esc(o.orderNumber) + ' · ' + esc(o.operationName) + '</span>' +
                        '<span class="text-[11px] text-slate-500">' + esc(o.resourceOrWorkshopName) + '</span>' +
                      '</button>';
                    }).join('') +
                  '</div>' +
                '</div>'
              : '') +
          '</div>' +
        '</div>' +
      '</div>'
    );
  }

  function renderDataManagementModal(state) {
    if (!state.dataModalOpen) return '';
    var tab = state.dataModalTab || 'backup';
    var db = state.db;
    var store = MP.store;
    var activeScId = store.getActiveScenarioId();
    var activeCalc = store.getActiveCalculations();
    var backups = MP.loadLocalBackupSnapshots();

    var tabBtn = function (id, label) {
      var act = tab === id;
      return '<button type="button" data-action="set-data-tab" data-tab="' + id + '" class="px-3 py-2 text-xs font-medium border-b-2 whitespace-nowrap cursor-pointer ' +
        (act ? 'border-blue-500 text-blue-600 dark:text-blue-400' : 'border-transparent text-slate-500 hover:text-slate-900 dark:hover:text-slate-200') + '">' +
        esc(label) +
      '</button>';
    };

    var bodyHtml = '';
    if (tab === 'backup') {
      bodyHtml =
        '<div class="space-y-5">' +
          '<div class="grid grid-cols-1 md:grid-cols-2 gap-4">' +
            '<div class="p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-3">' +
              '<h3 class="text-xs font-bold">خروجی و پشتیبان‌گیری داده‌ها</h3>' +
              '<p class="text-[11px] text-slate-500 leading-relaxed">تمام ۳۷ مدل، سناریوها، برنامه‌ریزی هفتگی، OPC، گانت، سفارش‌های تولید و PDCA در مرورگر (IndexedDB) ذخیره می‌شوند. می‌توانید خروجی کامل JSON یا CSV بگیرید.</p>' +
              '<div class="flex flex-wrap gap-2">' +
                '<button type="button" data-action="export-json-backup" class="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium bg-blue-600 hover:bg-blue-700 text-white">' +
                  MP.icon('download', 'w-3.5 h-3.5') + '<span>دانلود پشتیبان کامل JSON</span>' +
                '</button>' +
                '<button type="button" data-action="export-csv-active" class="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800">' +
                  MP.icon('fileSpreadsheet', 'w-3.5 h-3.5') + '<span>خروجی CSV سناریو فعال</span>' +
                '</button>' +
                '<button type="button" data-action="save-local-snapshot" class="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800">' +
                  MP.icon('camera', 'w-3.5 h-3.5') + '<span>ذخیره اسنپ‌شات محلی</span>' +
                '</button>' +
              '</div>' +
            '</div>' +
            '<div class="p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-3">' +
              '<h3 class="text-xs font-bold">بازیابی فایل پشتیبان (JSON)</h3>' +
              '<p class="text-[11px] text-slate-500 leading-relaxed">فایل JSON ذخیره‌شده قبلی را انتخاب کنید تا ساختار و روابط بین جداول اعتبارسنجی و بازیابی شود (اسنپ‌شات پشتیبان خودکار پیش از جایگزینی ذخیره می‌شود).</p>' +
              '<label class="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer">' +
                MP.icon('upload', 'w-3.5 h-3.5') + '<span>انتخاب فایل JSON برای بازیابی</span>' +
                '<input type="file" accept=".json,application/json" data-action="import-json-file" class="sr-only" />' +
              '</label>' +
            '</div>' +
          '</div>' +
          '<div class="p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-3">' +
            '<h3 class="text-xs font-bold">اسنپ‌شات‌های محلی ذخیره شده (' + backups.length + ')</h3>' +
            (backups.length === 0
              ? '<div class="text-xs text-slate-500">هنوز اسنپ‌شاتی در localStorage ثبت نشده است.</div>'
              : '<div class="space-y-2">' +
                  backups.map(function (b) {
                    return '<div class="flex items-center justify-between p-2.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs">' +
                      '<div><div class="font-semibold">' + esc(b.label) + '</div><div class="text-[11px] font-tech text-slate-500">' + esc(b.createdAt) + '</div></div>' +
                      '<button type="button" data-action="restore-local-snapshot" data-backup-id="' + esc(b.id) + '" class="px-2.5 py-1 rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-[11px]">بازیابی</button>' +
                    '</div>';
                  }).join('') +
                '</div>') +
          '</div>' +
          '<div class="p-4 rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 flex flex-col sm:flex-row sm:items-center justify-between gap-3">' +
            '<div class="text-xs text-red-800 dark:text-red-200">' +
              '<div class="font-bold">بازنشانی کامل به داده‌های اولیه اکسل (MP 5-6-7)</div>' +
              '<div class="text-[11px] opacity-90 mt-0.5">تمامی تغییرات محلی پاک شده و ۳۷ مدل مرجع اکسل مجدداً بارگذاری می‌شوند.</div>' +
            '</div>' +
            (state.ui.resetConfirmPending
              ? '<div class="flex items-center gap-2 shrink-0">' +
                  '<button type="button" data-action="confirm-reset-seed" class="px-3 py-1.5 rounded-lg bg-red-600 text-white text-xs font-medium">تایید نهایی بازنشانی</button>' +
                  '<button type="button" data-action="cancel-reset-seed" class="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs">انصراف</button>' +
                '</div>'
              : '<button type="button" data-action="request-reset-seed" class="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-medium shrink-0">' +
                  MP.icon('rotateCcw', 'w-3.5 h-3.5') + '<span>بازنشانی کل داده‌ها</span>' +
                '</button>') +
          '</div>' +
        '</div>';
    } else if (tab === 'dictionary') {
      var meta = MP.WORKBOOK_METADATA || {
        worksheetName: 'MP 5-6-7 & Data',
        inspectionRange: 'MP 5-6-7!A115:FS195',
        columnCount: 175,
        internalSewingWorkersShahrivar: 30,
      };
      var q = (state.ui.dictSearch || '').trim().toLowerCase();
      var gFilter = state.ui.dictGroupFilter || 'all';
      var SEMANTIC_META = {
        user_input: { label: 'ورودی کاربر', cls: 'text-blue-600 dark:text-blue-400' },
        formula_output: { label: 'خروجی فرمولی', cls: 'text-teal-600 dark:text-teal-400' },
        derived_output: { label: 'خروجی فرمولی', cls: 'text-teal-600 dark:text-teal-400' },
        operational_actual: { label: 'عملکرد واقعی (CJ)', cls: 'text-emerald-600 dark:text-emerald-400' },
        master_data: { label: 'اطلاعات پایه Data', cls: 'text-amber-600 dark:text-amber-400' },
      };
      var CONF_META = {
        verified_excel: { label: 'قطعی اکسل', cls: 'text-emerald-600 dark:text-emerald-400' },
        partial_excel: { label: 'ناقص در اکسل', cls: 'text-amber-600 dark:text-amber-400' },
        missing_in_excel: { label: 'خالی در فایل خام', cls: 'text-slate-400' },
        operational_source: { label: 'از ثبت عملیات', cls: 'text-blue-600 dark:text-blue-400' },
      };
      var fields = (MP.SOURCE_FIELD_REGISTRY || []).filter(function (f) {
        if (gFilter !== 'all' && f.sheet !== gFilter) return false;
        if (!q) return true;
        return (
          (f.persianLabel || '').toLowerCase().indexOf(q) !== -1 ||
          (f.columnCode || '').toLowerCase().indexOf(q) !== -1 ||
          (f.range || '').toLowerCase().indexOf(q) !== -1 ||
          (f.fieldName || '').toLowerCase().indexOf(q) !== -1 ||
          (f.formula || '').toLowerCase().indexOf(q) !== -1
        );
      });
      bodyHtml =
        '<div class="space-y-4">' +
          '<div class="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">' +
            '<div class="p-3 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800"><div class="text-[11px] text-slate-500">کاربرگ مبنا</div><div class="font-tech font-bold mt-0.5">' + esc(meta.worksheetName) + '</div></div>' +
            '<div class="p-3 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800"><div class="text-[11px] text-slate-500">محدوده اکسل</div><div class="font-tech font-bold mt-0.5" dir="ltr">' + esc(meta.inspectionRange) + '</div></div>' +
            '<div class="p-3 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800"><div class="text-[11px] text-slate-500">تعداد ستون</div><div class="font-tech font-bold mt-0.5">' + MP.formatNumber(meta.columnCount) + ' ستون</div></div>' +
            '<div class="p-3 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800"><div class="text-[11px] text-slate-500">چرخ‌کار شهریور / تیر</div><div class="font-tech font-bold mt-0.5">' + MP.formatNumber(meta.internalSewingWorkersShahrivar) + ' / ' + MP.formatNumber(meta.internalSewingWorkersTir || 31) + ' نفر</div></div>' +
          '</div>' +
          '<div class="flex flex-wrap items-center gap-2">' +
            '<input type="text" data-focus-id="dict-search" data-action="dict-search-input" value="' + esc(state.ui.dictSearch) + '" placeholder="جستجو در نام فیلد، محدوده یا ستون اکسل (مثلاً AI, AG, EP, Data)..." class="h-9 flex-1 min-w-[210px] px-3 rounded-lg text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700" />' +
            '<select aria-label="فیلتر کاربرگ اکسل" data-action="dict-group-filter" class="h-9 px-2.5 rounded-lg text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700">' +
              '<option value="all"' + (gFilter === 'all' ? ' selected' : '') + '>همه کاربرگ‌ها (' + (MP.SOURCE_FIELD_REGISTRY || []).length + ')</option>' +
              '<option value="MP 5-6-7"' + (gFilter === 'MP 5-6-7' ? ' selected' : '') + '>کاربرگ MP 5-6-7</option>' +
              '<option value="Data"' + (gFilter === 'Data' ? ' selected' : '') + '>کاربرگ Data</option>' +
            '</select>' +
          '</div>' +
          '<div class="border border-slate-200 dark:border-slate-800 rounded-xl overflow-x-auto max-h-96">' +
            '<table class="w-full text-xs">' +
              '<thead class="sticky top-0 bg-slate-100 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 text-slate-500">' +
                '<tr><th class="px-3 py-2 text-right">ستون / محدوده</th><th class="px-3 py-2 text-right">فیلد و عنوان فارسی</th><th class="px-3 py-2 text-right">واحد / اعتبار</th><th class="px-3 py-2 text-right">نوع معنایی</th><th class="px-3 py-2 text-right">وضعیت منبع</th><th class="px-3 py-2 text-right">فرمول و وابستگی</th></tr>' +
              '</thead>' +
              '<tbody class="divide-y divide-slate-100 dark:divide-slate-800">' +
                fields.map(function (f) {
                  var sem = SEMANTIC_META[f.semanticClass] || { label: f.semanticClass || '—', cls: 'text-slate-500' };
                  var conf = CONF_META[f.confidenceStatus] || { label: f.confidenceStatus || '—', cls: 'text-slate-500' };
                  return '<tr>' +
                    '<td class="px-3 py-2 whitespace-nowrap"><div class="font-tech font-bold text-blue-600 dark:text-blue-400" dir="ltr">' + esc(f.columnCode) + '</div><div class="font-tech text-[10px] text-slate-400" dir="ltr">' + esc(f.range) + '</div></td>' +
                    '<td class="px-3 py-2"><div class="font-medium">' + esc(f.persianLabel) + '</div><div class="font-tech text-[10px] text-slate-400" dir="ltr">' + esc(f.fieldName) + ' · ' + esc(f.dataType) + '</div></td>' +
                    '<td class="px-3 py-2 text-slate-500 whitespace-nowrap">' + esc(f.unit || '—') + '<div class="text-[10px] text-slate-400">' + esc(f.validationRule || '') + '</div></td>' +
                    '<td class="px-3 py-2 font-medium whitespace-nowrap ' + sem.cls + '">' + esc(sem.label) + '</td>' +
                    '<td class="px-3 py-2 font-medium whitespace-nowrap ' + conf.cls + '">' + esc(conf.label) + '</td>' +
                    '<td class="px-3 py-2 font-tech text-[11px] text-slate-500 max-w-[260px]" dir="ltr">' + esc(f.formula || '—') + '</td>' +
                  '</tr>';
                }).join('') +
              '</tbody>' +
            '</table>' +
          '</div>' +
        '</div>';
    } else if (tab === 'assumptions') {
      bodyHtml =
        '<div class="space-y-3">' +
          (MP.ASSUMPTIONS_REGISTER || []).map(function (asm) {
            return '<div class="p-4 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 space-y-1.5 text-xs">' +
              '<div class="flex items-center justify-between gap-2">' +
                '<div class="font-bold text-slate-900 dark:text-slate-100">' + esc(asm.title) + '</div>' +
                '<span class="font-tech text-[11px] text-blue-600 dark:text-blue-400">' + esc(asm.sourceReference) + '</span>' +
              '</div>' +
              '<p class="text-slate-600 dark:text-slate-300 leading-relaxed">' + esc(asm.description) + '</p>' +
              '<div class="pt-1 text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">رفتار پیاده‌سازی در سامانه: ' + esc(asm.applicationBehavior) + '</div>' +
            '</div>';
          }).join('') +
        '</div>';
    } else if (tab === 'optimization') {
      var optModel = MP.generateOptimizationModel(db, activeScId, activeCalc);
      var optJson = JSON.stringify(optModel, null, 2);
      bodyHtml =
        '<div class="space-y-3">' +
          '<div class="flex items-center justify-between">' +
            '<div class="text-xs text-slate-500">ساختار مدل برنامه‌ریزی خطی / عددصحیح ترکیبی (LP/MIP) استخراج‌شده از برنامه تولید و ظرفیت منابع</div>' +
            '<button type="button" data-action="download-opt-json" class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-blue-600 hover:bg-blue-700 text-white">' +
              MP.icon('download', 'w-3.5 h-3.5') + '<span>دانلود مدل JSON</span>' +
            '</button>' +
          '</div>' +
          '<pre dir="ltr" class="p-4 rounded-xl bg-slate-900 text-slate-100 border border-slate-800 font-tech text-[11px] overflow-x-auto max-h-96">' + esc(optJson) + '</pre>' +
        '</div>';
    }

    return (
      '<div class="fixed inset-0 z-60 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs" data-action="close-data-modal">' +
        '<div role="dialog" aria-modal="true" aria-label="مدیریت داده و تنظیمات اکسل" class="w-full max-w-4xl max-h-[90vh] bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl flex flex-col overflow-hidden" data-stop-propagation="1">' +
          '<div class="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">' +
            '<div class="flex items-center gap-2">' +
              MP.icon('settings2', 'w-4 h-4 text-blue-500') +
              '<h2 class="text-sm font-bold">مدیریت داده‌ها، فرهنگ اکسل و مدل بهینه‌سازی</h2>' +
            '</div>' +
            '<button type="button" data-action="close-data-modal" aria-label="بستن" class="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800">' + MP.icon('x', 'w-4 h-4') + '</button>' +
          '</div>' +
          '<div class="px-4 border-b border-slate-200 dark:border-slate-800 flex items-center gap-2 overflow-x-auto">' +
            tabBtn('backup', 'پشتیبان‌گیری، CSV و بازنشانی') +
            tabBtn('dictionary', 'فرهنگ فیلدهای اکسل (MP 5-6-7 & Data)') +
            tabBtn('assumptions', 'ثبت فرضیات و منطق اکسل') +
            tabBtn('optimization', 'فرمولاسیون بهینه‌سازی LP/MIP') +
          '</div>' +
          '<div class="p-5 overflow-y-auto flex-1">' + bodyHtml + '</div>' +
        '</div>' +
      '</div>'
    );
  }

  function renderToasts(toasts) {
    if (!toasts || toasts.length === 0) return '';
    return (
      '<div class="fixed bottom-4 left-4 z-70 space-y-2 max-w-sm">' +
        toasts.map(function (t) {
          var cls = t.type === 'error'
            ? 'bg-red-600 text-white border-red-500'
            : t.type === 'info'
            ? 'bg-slate-800 text-slate-100 border-slate-700'
            : 'bg-emerald-600 text-white border-emerald-500';
          return '<div role="status" class="px-4 py-2.5 rounded-xl border shadow-lg text-xs font-medium flex items-center justify-between gap-3 ' + cls + '">' +
            '<span>' + esc(t.message) + '</span>' +
            '<button type="button" data-action="dismiss-toast" data-toast-id="' + esc(t.id) + '" aria-label="بستن اعلان" class="opacity-75 hover:opacity-100">' + MP.icon('x', 'w-3.5 h-3.5') + '</button>' +
          '</div>';
        }).join('') +
      '</div>'
    );
  }

  function renderAppShell(state, mainHtml) {
    var db = state.db;
    var activeMeta = NAV_ITEMS.find(function (n) { return n.id === state.activeWorkspace; }) || NAV_ITEMS[0];
    var activeScId = MP.store.getActiveScenarioId();
    var isDark = db.preferences.theme === 'dark';

    var scenarioOptions = db.scenarios.map(function (s) {
      return '<option value="' + esc(s.id) + '"' + (s.id === activeScId ? ' selected' : '') + '>' + esc(s.name) + '</option>';
    }).join('');

    var saveStatusText = state.saveStatus === 'error'
      ? '<span class="text-red-500 font-semibold">خطا در ذخیره</span>'
      : state.saveStatus === 'saving'
      ? '<span class="text-amber-500">در حال ذخیره...</span>'
      : '<span>IndexedDB (نسخه ' + (db.revision || 1) + ')</span>';

    return (
      '<div class="min-h-screen flex bg-slate-50 dark:bg-[#0B1120] text-slate-900 dark:text-slate-100">' +
        // Desktop Sidebar
        '<aside class="hidden lg:flex lg:w-64 lg:flex-col border-l border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] shrink-0 sticky top-0 h-screen">' +
          '<div class="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center gap-2.5">' +
            '<div class="w-9 h-9 rounded-lg bg-blue-600 text-white flex items-center justify-center shrink-0">' +
              MP.icon('factory', 'w-5 h-5') +
            '</div>' +
            '<div class="min-w-0">' +
              '<div class="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">برنامه‌ریزی تولید یل کیدز</div>' +
              '<div class="text-[10px] font-tech text-slate-500 truncate">MP 5-6-7 · دوره شهریور</div>' +
            '</div>' +
          '</div>' +
          '<nav aria-label="ناوبری اصلی" class="p-3 space-y-1 flex-1 overflow-y-auto">' +
            renderNavButtons(state.activeWorkspace) +
          '</nav>' +
          '<div class="p-3 border-t border-slate-200 dark:border-slate-800 space-y-2">' +
            '<button type="button" data-action="open-data-modal" class="w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800">' +
              '<span class="inline-flex items-center gap-2">' + MP.icon('settings2', 'w-3.5 h-3.5 text-slate-500') + '<span>مدیریت داده و اکسل</span></span>' +
            '</button>' +
            '<div class="text-[10px] text-slate-400 px-1 flex items-center justify-between">' +
              saveStatusText +
              '<span class="font-tech">' + db.products.filter(function (p) { return !p.archived; }).length + ' مدل</span>' +
            '</div>' +
          '</div>' +
        '</aside>' +

        // Mobile Drawer Sidebar
        (state.mobileSidebarOpen
          ? '<div class="fixed inset-0 z-50 lg:hidden flex bg-slate-950/60" data-action="close-mobile-sidebar">' +
              '<aside class="w-64 max-w-full bg-white dark:bg-[#111827] h-full flex flex-col border-l border-slate-200 dark:border-slate-800 shadow-2xl" data-stop-propagation="1">' +
                '<div class="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">' +
                  '<div class="text-xs font-bold">منوی سامانه</div>' +
                  '<button type="button" data-action="close-mobile-sidebar" aria-label="بستن منو" class="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800">' + MP.icon('x', 'w-4 h-4') + '</button>' +
                '</div>' +
                '<nav class="p-3 space-y-1 flex-1 overflow-y-auto">' + renderNavButtons(state.activeWorkspace) + '</nav>' +
                '<div class="p-3 border-t border-slate-200 dark:border-slate-800">' +
                  '<button type="button" data-action="open-data-modal" class="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs border border-slate-200 dark:border-slate-700">' +
                    MP.icon('settings2', 'w-3.5 h-3.5') + '<span>مدیریت داده و اکسل</span>' +
                  '</button>' +
                '</div>' +
              '</aside>' +
            '</div>'
          : '') +

        // Main Workspace Area
        '<div class="flex-1 min-w-0 flex flex-col">' +
          '<header class="sticky top-0 z-30 h-14 bg-white/90 dark:bg-[#111827]/90 backdrop-blur border-b border-slate-200 dark:border-slate-800 px-3 sm:px-4 lg:px-6 flex items-center justify-between gap-2 sm:gap-3">' +
            '<div class="flex items-center gap-2 min-w-0 flex-1">' +
              '<button type="button" data-action="open-mobile-sidebar" aria-label="باز کردن منو" class="lg:hidden p-2 rounded-lg border border-slate-200 dark:border-slate-700 shrink-0">' +
                MP.icon('menu', 'w-4 h-4') +
              '</button>' +
              '<div class="min-w-0">' +
                '<h1 class="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">' + esc(activeMeta.label) + '</h1>' +
                '<p class="text-[11px] text-slate-500 hidden sm:block truncate">' + esc(activeMeta.subtitle) + '</p>' +
              '</div>' +
            '</div>' +

            '<div class="flex items-center gap-1.5 sm:gap-2 shrink-0">' +
              '<select aria-label="انتخاب سناریوی فعال" data-action="change-scenario" class="h-9 max-w-[132px] sm:max-w-none px-1.5 sm:px-2.5 rounded-lg text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 truncate">' +
                scenarioOptions +
              '</select>' +
              '<button type="button" data-action="open-command-palette" aria-label="جستجوی سریع" title="جستجوی سریع (Ctrl+K)" class="h-9 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center gap-1.5 text-xs">' +
                MP.icon('search', 'w-3.5 h-3.5 text-slate-500') +
                '<span class="hidden md:inline text-slate-500">جستجو</span>' +
                '<kbd class="hidden md:inline font-tech text-[10px] px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-500" dir="ltr">⌘K</kbd>' +
              '</button>' +
              '<button type="button" data-action="undo" ' + ((!state.history || state.history.length === 0) ? 'disabled ' : '') + 'aria-label="بازگشت به مرحله قبل" title="بازگشت آخرین تغییر" class="h-9 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 inline-flex items-center gap-1 text-xs">' +
                MP.icon('undo2', 'w-3.5 h-3.5') +
              '</button>' +
              '<button type="button" data-action="toggle-theme" aria-label="تغییر تم روشن و تیره" title="تغییر تم" class="h-9 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center">' +
                (isDark ? MP.icon('sun', 'w-4 h-4 text-amber-400') : MP.icon('moon', 'w-4 h-4 text-slate-600')) +
              '</button>' +
            '</div>' +
          '</header>' +

          '<main class="flex-1 p-4 sm:p-6 max-w-[1600px] w-full mx-auto">' +
            mainHtml +
          '</main>' +
        '</div>' +
      '</div>' +
      renderFormulaInspectorDrawer(state) +
      renderCommandPalette(state) +
      renderDataManagementModal(state) +
      renderToasts(state.toasts)
    );
  }

  MP.renderAppShell = renderAppShell;
})(typeof window !== 'undefined' ? window : globalThis);
