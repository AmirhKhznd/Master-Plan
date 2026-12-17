(function (root) {
  'use strict';

  var MP = root.MP;
  var esc = MP.escapeHtml;

  // Local draft buffer per selected product to support instant typing & explicit Save
  var draftCache = {
    productId: null,
    product: null,
    components: null,
    bomItems: null,
  };

  function ensureDraftForProduct(state, productId) {
    var db = state.db;
    if (draftCache.productId === productId && draftCache.product) {
      return draftCache;
    }
    var orig = db.products.find(function (p) { return p.id === productId; }) || db.products[0];
    if (!orig) return null;
    draftCache.productId = orig.id;
    draftCache.product = JSON.parse(JSON.stringify(orig));
    draftCache.components = JSON.parse(JSON.stringify(db.components.filter(function (c) { return c.productId === orig.id; })));
    draftCache.bomItems = JSON.parse(JSON.stringify(db.bomItems.filter(function (b) { return b.productId === orig.id; })));
    return draftCache;
  }

  function resetDraftCache() {
    draftCache.productId = null;
    draftCache.product = null;
    draftCache.components = null;
    draftCache.bomItems = null;
  }

  function isDraftDirty(db, draft) {
    if (!draft || !draft.product) return false;
    var origProd = db.products.find(function (p) { return p.id === draft.product.id; });
    var origComps = db.components.filter(function (c) { return c.productId === draft.product.id; });
    var origBoms = db.bomItems.filter(function (b) { return b.productId === draft.product.id; });
    return (
      JSON.stringify(origProd) !== JSON.stringify(draft.product) ||
      JSON.stringify(origComps) !== JSON.stringify(draft.components) ||
      JSON.stringify(origBoms) !== JSON.stringify(draft.bomItems)
    );
  }

  function renderRoutingProvenanceBadge(r) {
    var src = r.dataSource || 'missing';
    if (src === 'excel_source') {
      return '<span class="text-[9px] px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-medium">مرجع اکسل</span>';
    }
    if (src === 'user_defined' || r.approved) {
      return '<span class="text-[9px] px-1.5 py-0.5 rounded bg-blue-500/10 text-blue-600 dark:text-blue-400 font-medium">تایید کاربر</span>';
    }
    return '<span class="text-[9px] px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-600 dark:text-amber-400 font-medium">خالی در اکسل</span>';
  }

  function renderProductMasterView(state) {
    var db = state.db;
    var ui = state.ui;
    var activeCalc = MP.store.getActiveCalculations();
    var activeProductId = state.selectedProductId || (db.products[0] && db.products[0].id);
    var draft = ensureDraftForProduct(state, activeProductId);

    var q = (ui.productSearch || '').trim().toLowerCase();
    var filteredProducts = db.products
      .filter(function (p) {
        if (!ui.showArchivedProducts && p.archived) return false;
        if (ui.productGroupFilter !== 'all' && p.group !== ui.productGroupFilter) return false;
        if (q && p.name.toLowerCase().indexOf(q) === -1 && String(p.rowIndex).indexOf(q) === -1) return false;
        return true;
      })
      .slice()
      .sort(function (a, b) {
        if (ui.productSortBy === 'name') return a.name.localeCompare(b.name, 'fa');
        if (ui.productSortBy === 'group') return a.group.localeCompare(b.group, 'fa') || (a.rowIndex - b.rowIndex);
        return a.rowIndex - b.rowIndex;
      });

    var checkedSet = new Set(ui.checkedProductIds || []);

    var leftListHtml =
      '<aside class="lg:col-span-3 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl flex flex-col overflow-hidden max-h-[720px]">' +
        '<div class="p-3 border-b border-slate-200 dark:border-slate-800 space-y-2">' +
          '<div class="flex items-center justify-between gap-2">' +
            '<h2 class="text-xs font-bold">کاتالوگ محصولات (' + filteredProducts.length + ')</h2>' +
            '<button type="button" data-action="pm-add-product" class="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-medium bg-blue-600 hover:bg-blue-700 text-white cursor-pointer">' +
              MP.icon('plus', 'w-3 h-3') + '<span>مدل جدید</span>' +
            '</button>' +
          '</div>' +
          '<input type="text" data-focus-id="pm-search" data-action="pm-search-input" value="' + esc(ui.productSearch) + '" placeholder="جستجوی مدل یا کد..." aria-label="جستجوی کاتالوگ محصولات" class="w-full h-8 px-2.5 rounded-lg text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700" />' +
          '<div class="flex items-center gap-1.5">' +
            '<select aria-label="فیلتر گروه محصولات" data-action="pm-group-filter" class="h-8 flex-1 min-w-0 px-2 rounded-lg text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700">' +
              '<option value="all"' + (ui.productGroupFilter === 'all' ? ' selected' : '') + '>همه گروه‌ها</option>' +
              '<option value="پسرانه"' + (ui.productGroupFilter === 'پسرانه' ? ' selected' : '') + '>پسرانه</option>' +
              '<option value="دخترانه"' + (ui.productGroupFilter === 'دخترانه' ? ' selected' : '') + '>دخترانه</option>' +
              '<option value="اسپورت"' + (ui.productGroupFilter === 'اسپورت' ? ' selected' : '') + '>اسپورت</option>' +
            '</select>' +
            '<select aria-label="مرتب‌سازی محصولات" data-action="pm-sort-by" class="h-8 px-2 rounded-lg text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700">' +
              '<option value="row"' + (ui.productSortBy === 'row' ? ' selected' : '') + '>ردیف #</option>' +
              '<option value="name"' + (ui.productSortBy === 'name' ? ' selected' : '') + '>نام</option>' +
              '<option value="group"' + (ui.productSortBy === 'group' ? ' selected' : '') + '>گروه</option>' +
            '</select>' +
          '</div>' +
          '<label class="inline-flex items-center gap-1.5 text-[11px] text-slate-500 cursor-pointer">' +
            '<input type="checkbox" data-action="pm-toggle-archived"' + (ui.showArchivedProducts ? ' checked' : '') + ' />' +
            '<span>نمایش مدل‌های بایگانی‌شده</span>' +
          '</label>' +
          (checkedSet.size > 0
            ? '<div class="flex items-center justify-between p-2 rounded-lg bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 text-[11px]">' +
                '<span>' + checkedSet.size + ' انتخاب‌شده</span>' +
                '<div class="flex items-center gap-1.5">' +
                  '<button type="button" data-action="pm-bulk-archive" data-archive="true" class="px-2 py-0.5 rounded bg-slate-800 text-white">بایگانی</button>' +
                  '<button type="button" data-action="pm-bulk-archive" data-archive="false" class="px-2 py-0.5 rounded border border-slate-300 dark:border-slate-700">بازگردانی</button>' +
                '</div>' +
              '</div>'
            : '') +
        '</div>' +
        '<div class="overflow-y-auto flex-1 divide-y divide-slate-100 dark:divide-slate-800/70">' +
          filteredProducts.map(function (p) {
            var isSel = draft && draft.product && p.id === draft.product.id;
            var checked = checkedSet.has(p.id);
            return (
              '<div class="flex items-center gap-2 px-3 py-2.5 text-xs ' + (isSel ? 'bg-blue-50/80 dark:bg-blue-950/40' : 'hover:bg-slate-50/90 dark:hover:bg-slate-800/40') + '">' +
                '<input type="checkbox" data-action="pm-check-product" data-product-id="' + esc(p.id) + '" aria-label="انتخاب ' + esc(p.name) + '"' + (checked ? ' checked' : '') + ' class="shrink-0" />' +
                '<button type="button" data-action="pm-select-product" data-product-id="' + esc(p.id) + '" class="flex-1 min-w-0 text-right cursor-pointer">' +
                  '<div class="font-semibold truncate ' + (p.archived ? 'text-slate-400' : 'text-slate-900 dark:text-slate-100') + '">' + esc(p.name) + '</div>' +
                  '<div class="text-[10px] text-slate-500 mt-0.5">' + esc(p.group) + ' · ' + esc(p.productType) + (p.hasSplitPattern ? ' · دوالگویی' : '') + (p.archived ? ' · بایگانی' : '') + '</div>' +
                '</button>' +
                '<span class="font-tech text-[10px] text-slate-400">#' + p.rowIndex + '</span>' +
              '</div>'
            );
          }).join('') +
        '</div>' +
      '</aside>';

    if (!draft || !draft.product) {
      return '<div class="grid grid-cols-1 lg:grid-cols-12 gap-5">' + leftListHtml + '<div class="lg:col-span-9 p-8 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-500">یک مدل را برای ویرایش انتخاب کنید.</div></div>';
    }

    var p = draft.product;
    var comps = draft.components;
    var activeCompIdx = ui.activeComponentTab === 'secondary' && comps.length > 1 ? 1 : 0;
    var activeComp = comps[activeCompIdx] || comps[0];
    var dirty = isDraftDirty(db, draft);

    var refPlan = db.planItems.find(function (pi) {
      return pi.productId === p.id && pi.scenarioId === MP.store.getActiveScenarioId();
    }) || { plannedPacks: 50 };
    var livePiecesPerPack = (Number(p.piecesPerProduct) || 0) * (Number(p.modelCount) || 0) * (Number(p.sizeCount) || 0) * (Number(p.colorCount) || 0);
    var previewQty = MP.calculateProductionQuantity(p, activeComp, refPlan);
    var previewFab = MP.calculateFabricRequirements(activeComp, previewQty.componentTargetPieces, previewQty.piecesPerPack);
    var compBomDraft = draft.bomItems.filter(function (b) { return !b.componentId || b.componentId === activeComp.id; });
    var previewBom = MP.calculateComponentBomRequirements(
      compBomDraft,
      previewQty.componentTargetPieces,
      Boolean(db.preferences && db.preferences.applyWasteAllowance),
      db.materials
    );
    var storedResults = activeCalc.componentResults.filter(function (r) { return r.productId === p.id; });

    var sizeList = Array.isArray(p.sizeNames) ? p.sizeNames : [];
    var colorList = Array.isArray(p.colorNames) ? p.colorNames : [];
    var previewVariantsCount = Math.min(sizeList.length, 4) * Math.min(colorList.length, 4);

    var bomMatOptions = db.materials.filter(function (m) { return m.category !== 'fabric'; });

    var editorHtml =
      '<section class="lg:col-span-6 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-5 overflow-y-auto max-h-[720px]">' +
        '<div class="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200 dark:border-slate-800">' +
          '<div>' +
            '<div class="flex items-center gap-2 text-[11px] font-tech text-slate-500">' +
              '<span>ردیف #' + p.rowIndex + ' · ' + esc(p.sourceWorksheet) + '</span>' +
              (dirty ? '<span class="px-2 py-0.5 rounded bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-amber-700 dark:text-amber-300 font-sans">تغییرات ذخیره‌نشده</span>' : '') +
            '</div>' +
            '<h2 class="text-sm font-bold text-slate-900 dark:text-slate-100">' + esc(p.name) + '</h2>' +
          '</div>' +
          '<div class="flex flex-wrap items-center gap-1.5">' +
            '<button type="button" data-action="pm-duplicate-product" data-product-id="' + esc(p.id) + '" class="px-2.5 py-1.5 rounded-lg text-xs border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center gap-1 cursor-pointer">' + MP.icon('copy', 'w-3.5 h-3.5') + '<span>کپی</span></button>' +
            '<button type="button" data-action="pm-archive-product" data-product-id="' + esc(p.id) + '" class="px-2.5 py-1.5 rounded-lg text-xs border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center gap-1 cursor-pointer">' + MP.icon('archive', 'w-3.5 h-3.5') + '<span>' + (p.archived ? 'بازگردانی' : 'بایگانی') + '</span></button>' +
            '<button type="button" data-action="pm-save-draft" class="px-3.5 py-1.5 rounded-lg text-xs font-medium bg-blue-600 hover:bg-blue-700 text-white cursor-pointer">ذخیره تغییرات</button>' +
          '</div>' +
        '</div>' +

        // Basic Product Info + Pack Spec
        '<div class="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">' +
          '<label class="space-y-1 sm:col-span-2"><span class="text-slate-500 block">نام مدل محصول (G)</span><input type="text" data-focus-id="pm-name" data-action="pm-draft-field" data-target="product" data-field="name" value="' + esc(p.name) + '" class="w-full h-9 px-3 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700" /></label>' +
          '<label class="space-y-1"><span class="text-slate-500 block">گروه محصول (E)</span>' +
            '<select data-action="pm-draft-field" data-target="product" data-field="group" class="w-full h-9 px-2.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700">' +
              ['پسرانه', 'دخترانه', 'اسپورت'].map(function (g) { return '<option value="' + g + '"' + (p.group === g ? ' selected' : '') + '>' + g + '</option>'; }).join('') +
            '</select></label>' +
          '<label class="space-y-1"><span class="text-slate-500 block">نوع مدل (F)</span>' +
            '<select data-action="pm-draft-field" data-target="product" data-field="productType" class="w-full h-9 px-2.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700">' +
              '<option value="تک"' + (p.productType === 'تک' ? ' selected' : '') + '>تک</option>' +
              '<option value="ست"' + (p.productType === 'ست' ? ' selected' : '') + '>ست دو تکه</option>' +
            '</select></label>' +
        '</div>' +

        '<div class="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 space-y-3">' +
          '<div class="flex items-center justify-between text-xs"><span class="font-bold">ساختار پک استاندارد و تنوع سایز × رنگ (H × I × J × L)</span><span class="font-tech font-bold text-blue-600 dark:text-blue-400">' + MP.formatNumber(livePiecesPerPack) + ' قطعه در هر پک</span></div>' +
          '<div class="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">' +
            '<label class="space-y-1"><span class="text-[11px] text-slate-500 block">قطعه/محصول (H)</span><input type="number" min="1" data-focus-id="pm-h" data-action="pm-draft-num" data-target="product" data-field="piecesPerProduct" value="' + p.piecesPerProduct + '" class="w-full h-8 px-2 rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-tech" /></label>' +
            '<label class="space-y-1"><span class="text-[11px] text-slate-500 block">تعداد مدل (I)</span><input type="number" min="1" data-focus-id="pm-i" data-action="pm-draft-num" data-target="product" data-field="modelCount" value="' + p.modelCount + '" class="w-full h-8 px-2 rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-tech" /></label>' +
            '<label class="space-y-1"><span class="text-[11px] text-slate-500 block">تعداد سایز (J)</span><input type="number" min="1" data-focus-id="pm-j" data-action="pm-draft-num" data-target="product" data-field="sizeCount" value="' + p.sizeCount + '" class="w-full h-8 px-2 rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-tech" /></label>' +
            '<label class="space-y-1"><span class="text-[11px] text-slate-500 block">تعداد رنگ (L)</span><input type="number" min="1" data-focus-id="pm-l" data-action="pm-draft-num" data-target="product" data-field="colorCount" value="' + p.colorCount + '" class="w-full h-8 px-2 rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-tech" /></label>' +
          '</div>' +
          '<div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs pt-1">' +
            '<label class="space-y-1"><span class="text-[11px] text-slate-500 block">نام سایزها (K — با ویرگول جدا کنید)</span><input type="text" data-focus-id="pm-snames" data-action="pm-draft-csv-list" data-field="sizeNames" value="' + esc(sizeList.join('، ')) + '" class="w-full h-8 px-2.5 rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs" /></label>' +
            '<label class="space-y-1"><span class="text-[11px] text-slate-500 block">نام رنگ‌ها (M — با ویرگول جدا کنید)</span><input type="text" data-focus-id="pm-cnames" data-action="pm-draft-csv-list" data-field="colorNames" value="' + esc(colorList.join('، ')) + '" class="w-full h-8 px-2.5 rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs" /></label>' +
          '</div>' +
          '<div class="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] text-slate-500">' +
            '<label class="inline-flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">' +
              '<input type="checkbox" data-action="pm-toggle-split"' + (p.hasSplitPattern ? ' checked' : '') + ' />' +
              '<span>ست دارای الگوی یا پارچه مجزای بالاتنه و پایین‌تنه است</span>' +
            '</label>' +
            '<span class="font-tech">تنوع ماتریس SKU: ' + (p.sizeCount * p.colorCount) + ' ترکیب (' + previewVariantsCount + ' پیش‌نمایش)</span>' +
          '</div>' +
        '</div>' +

        (comps.length > 1
          ? '<div class="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-2">' +
              '<button type="button" data-action="pm-comp-tab" data-tab="primary" class="px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer ' + (activeCompIdx === 0 ? 'bg-blue-600 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300') + '">' + esc(comps[0].name) + '</button>' +
              '<button type="button" data-action="pm-comp-tab" data-tab="secondary" class="px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer ' + (activeCompIdx === 1 ? 'bg-blue-600 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300') + '">' + esc(comps[1].name) + '</button>' +
            '</div>'
          : '') +

        // Component Fabric & Marker Specs
        '<div class="space-y-3 text-xs">' +
          '<div class="flex items-center justify-between">' +
            '<h3 class="font-bold">مشخصات پارچه، طاقه و برش (' + esc(activeComp.name) + ')</h3>' +
            '<span class="text-[10px] font-tech text-slate-400">سهم جزء: ' + (activeComp.componentRatio != null ? activeComp.componentRatio : 1) + '</span>' +
          '</div>' +
          '<div class="grid grid-cols-1 sm:grid-cols-3 gap-3">' +
            '<label class="space-y-1"><span class="text-slate-500 block">نوع پارچه (W)</span><input type="text" data-focus-id="pm-fabtype" data-action="pm-comp-field" data-comp-id="' + esc(activeComp.id) + '" data-field="fabricType" value="' + esc(activeComp.fabricType) + '" class="w-full h-8 px-2.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700" /></label>' +
            '<label class="space-y-1"><span class="text-slate-500 block">واحد خرید (X)</span>' +
              '<select data-action="pm-comp-field" data-comp-id="' + esc(activeComp.id) + '" data-field="purchaseUnit" class="w-full h-8 px-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700">' +
                '<option value="کیلو"' + (activeComp.purchaseUnit === 'کیلو' ? ' selected' : '') + '>کیلو</option>' +
                '<option value="متری"' + (activeComp.purchaseUnit === 'متری' ? ' selected' : '') + '>متری</option>' +
              '</select></label>' +
            '<label class="space-y-1"><span class="text-slate-500 block">روش تأمین (CD/CE)</span>' +
              '<select data-action="pm-comp-field" data-comp-id="' + esc(activeComp.id) + '" data-field="procurementMode" class="w-full h-8 px-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700">' +
                '<option value="buy_ready"' + (activeComp.procurementMode === 'buy_ready' ? ' selected' : '') + '>خرید آماده</option>' +
                '<option value="order"' + (activeComp.procurementMode === 'order' ? ' selected' : '') + '>سفارش‌گذاری</option>' +
              '</select></label>' +
            '<label class="space-y-1"><span class="text-slate-500 block">عرض پارچه m (Y)</span><input type="number" step="0.05" data-focus-id="pm-width" data-action="pm-comp-num" data-comp-id="' + esc(activeComp.id) + '" data-field="fabricWidthM" value="' + (activeComp.fabricWidthM != null ? activeComp.fabricWidthM : '') + '" placeholder="مثلاً ۱.۵" class="w-full h-8 px-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-tech" /></label>' +
            '<label class="space-y-1"><span class="text-slate-500 block">وزن طاقه kg (Z)</span><input type="number" step="0.1" data-focus-id="pm-wt" data-action="pm-comp-num" data-comp-id="' + esc(activeComp.id) + '" data-field="rollWeightKg" value="' + (activeComp.rollWeightKg != null ? activeComp.rollWeightKg : '') + '" class="w-full h-8 px-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-tech" /></label>' +
            '<label class="space-y-1"><span class="text-slate-500 block">متراژ طاقه m (AA)</span><input type="number" step="0.1" data-focus-id="pm-len" data-action="pm-comp-num" data-comp-id="' + esc(activeComp.id) + '" data-field="rollLengthM" value="' + (activeComp.rollLengthM != null ? activeComp.rollLengthM : '') + '" class="w-full h-8 px-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-tech" /></label>' +
            '<label class="space-y-1"><span class="text-slate-500 block">قد الگو m (AB)</span><input type="number" step="0.01" data-focus-id="pm-patlen" data-action="pm-comp-num" data-comp-id="' + esc(activeComp.id) + '" data-field="patternLengthM" value="' + (activeComp.patternLengthM != null ? activeComp.patternLengthM : '') + '" class="w-full h-8 px-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-tech" /></label>' +
            '<label class="space-y-1"><span class="text-slate-500 block">قطعه/پلات (AD)</span><input type="number" data-focus-id="pm-pmark" data-action="pm-comp-num" data-comp-id="' + esc(activeComp.id) + '" data-field="piecesPerMarker" value="' + (activeComp.piecesPerMarker != null ? activeComp.piecesPerMarker : '') + '" class="w-full h-8 px-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-tech" /></label>' +
            '<label class="space-y-1"><span class="text-slate-500 block">لایه برش (AE)</span>' +
              '<select data-action="pm-comp-num" data-comp-id="' + esc(activeComp.id) + '" data-field="layerMode" class="w-full h-8 px-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-tech">' +
                '<option value="1"' + (activeComp.layerMode === 1 ? ' selected' : '') + '>۱ لا (تک)</option>' +
                '<option value="2"' + (activeComp.layerMode === 2 ? ' selected' : '') + '>۲ لا (دوبل)</option>' +
              '</select></label>' +
            '<label class="space-y-1"><span class="text-slate-500 block">قطعه دستی/طاقه (AG)</span><input type="number" data-focus-id="pm-manag" data-action="pm-comp-num" data-comp-id="' + esc(activeComp.id) + '" data-field="manualPiecesPerRoll" value="' + (activeComp.manualPiecesPerRoll != null ? activeComp.manualPiecesPerRoll : '') + '" placeholder="فقط بدون الگو" class="w-full h-8 px-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-tech" /></label>' +
            '<label class="space-y-1 sm:col-span-2"><span class="text-slate-500 block">قیمت واحد پارچه — تومان (AL)</span><input type="number" step="1000" data-focus-id="pm-price" data-action="pm-comp-num" data-comp-id="' + esc(activeComp.id) + '" data-field="fabricUnitPrice" value="' + activeComp.fabricUnitPrice + '" class="w-full h-8 px-2.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-tech" /></label>' +
          '</div>' +
          (p.hasSplitPattern
            ? '<label class="inline-flex items-center gap-2 text-[11px] text-amber-600 dark:text-amber-400 cursor-pointer pt-1">' +
                '<input type="checkbox" data-action="pm-comp-bool" data-comp-id="' + esc(activeComp.id) + '" data-field="legacyFullSetTargetMultiplier"' + (activeComp.legacyFullSetTargetMultiplier ? ' checked' : '') + ' />' +
                '<span>عدم تقسیم تیراژ ست بر ۲ (ضریب تاریخی ردیف ۱۴۴-۱۴۵ اکسل)</span>' +
              '</label>'
            : '') +
        '</div>' +

        // BOM Section linked to Materials Bank
        '<div class="space-y-2.5 pt-2 border-t border-slate-200 dark:border-slate-800 text-xs">' +
          '<div class="flex items-center justify-between gap-2">' +
            '<h3 class="font-bold">اقلام BOM، ملزومات و بسته‌بندی (' + compBomDraft.length + ')</h3>' +
            '<div class="flex items-center gap-1.5">' +
              '<select id="pm-bom-mat-select" aria-label="انتخاب ماده از بانک مواد" class="h-7 px-2 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-[11px]">' +
                bomMatOptions.map(function (m) {
                  return '<option value="' + esc(m.id) + '">' + esc(m.name) + ' (' + MP.formatNumber(m.unitCost) + ' ت/' + esc(m.unit) + ')</option>';
                }).join('') +
              '</select>' +
              '<button type="button" data-action="pm-add-bom" data-comp-id="' + esc(activeComp.id) + '" class="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-[11px] cursor-pointer">' + MP.icon('plus', 'w-3 h-3') + '<span>افزودن ردیف</span></button>' +
            '</div>' +
          '</div>' +
          (compBomDraft.length === 0
            ? '<div class="text-[11px] text-slate-500 p-3 rounded-lg bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800">هنوز ردیف BOM اختصاصی برای این جزء ثبت نشده است (بودجه پایه کاربرگ در AM191 لحاظ می‌شود).</div>'
            : '<div class="space-y-2">' +
                compBomDraft.map(function (b) {
                  var matchedItem = (previewBom.itemsBreakdown || []).find(function (pi) { return pi.bomId === b.id; });
                  var monthlyQty = matchedItem ? matchedItem.totalUnits : 0;
                  var monthlyCost = matchedItem ? matchedItem.lineCost : 0;
                  return '<div class="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1.5">' +
                    '<div class="grid grid-cols-12 gap-2 items-center">' +
                      '<input type="text" data-focus-id="bom-name-' + esc(b.id) + '" data-action="pm-bom-field" data-bom-id="' + esc(b.id) + '" data-field="materialName" value="' + esc(b.materialName) + '" class="col-span-4 h-7 px-2 rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs" />' +
                      '<input type="number" step="0.1" data-focus-id="bom-qty-' + esc(b.id) + '" data-action="pm-bom-num" data-bom-id="' + esc(b.id) + '" data-field="consumptionPerPiece" value="' + b.consumptionPerPiece + '" class="col-span-3 h-7 px-2 rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-tech" title="مصرف هر قطعه" />' +
                      '<input type="text" data-focus-id="bom-unit-' + esc(b.id) + '" data-action="pm-bom-field" data-bom-id="' + esc(b.id) + '" data-field="unit" value="' + esc(b.unit) + '" class="col-span-2 h-7 px-2 rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs" />' +
                      '<input type="number" min="0" max="50" data-focus-id="bom-waste-' + esc(b.id) + '" data-action="pm-bom-num" data-bom-id="' + esc(b.id) + '" data-field="wasteAllowancePercent" value="' + b.wasteAllowancePercent + '" title="درصد پرت" class="col-span-2 h-7 px-2 rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-tech" />' +
                      '<button type="button" data-action="pm-del-bom" data-bom-id="' + esc(b.id) + '" aria-label="حذف ردیف" class="col-span-1 text-red-500 flex justify-center cursor-pointer">' + MP.icon('trash2', 'w-3.5 h-3.5') + '</button>' +
                    '</div>' +
                    '<div class="flex items-center justify-between text-[10px] text-slate-500 font-tech tabular-nums">' +
                      '<span>نیاز ماهانه: ' + MP.formatNumber(monthlyQty, 1) + ' ' + esc(b.unit) + (b.wasteAllowancePercent ? ' (پرت ' + b.wasteAllowancePercent + '%)' : '') + (b.sourceColumn ? ' · مرجع اکسل ' + esc(b.sourceColumn) : ' · افزوده به AM191') + '</span>' +
                      '<span>برآورد هزینه: ' + MP.formatCurrencyToman(monthlyCost) + '</span>' +
                    '</div>' +
                  '</div>';
                }).join('') +
              '</div>') +
        '</div>' +
      '</section>';

    var rightPreviewHtml =
      '<aside class="lg:col-span-3 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-4">' +
        '<h3 class="text-xs font-bold text-slate-900 dark:text-slate-100 pb-2 border-b border-slate-200 dark:border-slate-800">پیش‌نمایش محاسبات زنده (' + esc(activeComp.name) + ')</h3>' +
        '<div class="space-y-2.5 text-xs">' +
          '<div class="flex justify-between py-1.5 border-b border-slate-100 dark:border-slate-800"><span class="text-slate-500">تیراژ هر پک:</span><span class="font-tech font-semibold">' + MP.formatNumber(previewQty.piecesPerPack) + ' قطعه</span></div>' +
          '<div class="flex justify-between py-1.5 border-b border-slate-100 dark:border-slate-800"><span class="text-slate-500">تیراژ هدف این جزء:</span><span class="font-tech font-semibold">' + MP.formatNumber(previewQty.componentTargetPieces) + ' قطعه</span></div>' +
          '<div class="flex justify-between py-1.5 border-b border-slate-100 dark:border-slate-800"><span class="text-slate-500">قطعه در هر طاقه (AG):</span><span class="font-tech font-semibold text-blue-600 dark:text-blue-400">' + MP.formatNumber(previewFab.piecesPerRoll, 2) + '</span></div>' +
          '<div class="flex justify-between py-1.5 border-b border-slate-100 dark:border-slate-800"><span class="text-slate-500">طاقه دقیق (AH):</span><span class="font-tech">' + MP.formatNumber(previewFab.requiredRollsExact, 2) + '</span></div>' +
          '<div class="flex justify-between py-1.5 border-b border-slate-100 dark:border-slate-800"><span class="text-slate-500">طاقه گرد INT+1 (AI):</span><span class="font-tech font-bold text-blue-600 dark:text-blue-400">' + MP.formatNumber(previewFab.requiredRollsRounded) + ' طاقه</span></div>' +
          '<div class="flex justify-between py-1.5 border-b border-slate-100 dark:border-slate-800"><span class="text-slate-500">تیراژ واقعی (AJ):</span><span class="font-tech font-bold text-teal-600 dark:text-teal-400">' + MP.formatNumber(previewFab.achievablePieces, 1) + ' قطعه</span></div>' +
          '<div class="flex justify-between py-1.5 border-b border-slate-100 dark:border-slate-800"><span class="text-slate-500">هزینه BOM ردیفی:</span><span class="font-tech">' + MP.formatCurrencyToman(previewBom.dynamicBomCost) + '</span></div>' +
          '<div class="flex justify-between py-1.5 font-bold"><span>هزینه پارچه (AM):</span><span class="font-tech">' + MP.formatCurrencyToman(previewFab.fabricCost) + '</span></div>' +
        '</div>' +
        '<div class="p-3 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1.5 text-[11px]">' +
          '<div class="font-semibold text-slate-700 dark:text-slate-300">ماتریس سایز × رنگ (' + p.sizeCount + '×' + p.colorCount + ')</div>' +
          '<div class="flex flex-wrap gap-1">' +
            sizeList.slice(0, 4).map(function (sz) {
              return colorList.slice(0, 3).map(function (cl) {
                return '<span class="px-1.5 py-0.5 rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[10px]">' + esc(sz) + '·' + esc(cl) + '</span>';
              }).join('');
            }).join('') +
          '</div>' +
        '</div>' +
        (storedResults.length > 0
          ? '<div class="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-2">' +
              '<button type="button" data-action="inspect-formula" data-plan-item-id="' + esc(storedResults[0].planItemId) + '" data-trace-key="rollsRounded" class="w-full py-2 rounded-lg text-xs border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center justify-center gap-1.5 cursor-pointer">' +
                MP.icon('eye', 'w-3.5 h-3.5') + '<span>مشاهده فرمول در بازرس</span>' +
              '</button>' +
            '</div>'
          : '') +
      '</aside>';

    return '<div class="grid grid-cols-1 lg:grid-cols-12 gap-5">' + leftListHtml + editorHtml + rightPreviewHtml + '</div>';
  }

  function renderMaterialsSuppliersView(state) {
    var db = state.db;
    var ui = state.ui;
    var q = (ui.materialSearch || '').trim().toLowerCase();
    var cat = ui.materialCatFilter || 'all';

    var CAT_LABELS = {
      fabric: 'پارچه',
      accessory: 'ملزومات پایه',
      trim: 'خرج‌کار',
      packaging: 'بسته‌بندی',
    };

    var filtered = db.materials.filter(function (m) {
      if (cat !== 'all' && m.category !== cat) return false;
      if (!q) return true;
      return (
        m.name.toLowerCase().indexOf(q) !== -1 ||
        m.code.toLowerCase().indexOf(q) !== -1 ||
        (m.suppliers || []).join(' ').toLowerCase().indexOf(q) !== -1
      );
    });

    return (
      '<div class="space-y-5">' +
        '<section class="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex flex-col xl:flex-row xl:items-center justify-between gap-3">' +
          '<div class="flex flex-wrap items-center gap-2">' +
            '<input type="text" data-focus-id="mat-search" data-action="mat-search-input" value="' + esc(ui.materialSearch) + '" placeholder="جستجو در نام ماده، کد یا تأمین‌کننده..." aria-label="جستجو در بانک مواد اولیه" class="h-9 px-3 rounded-lg text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 w-64" />' +
            '<select aria-label="فیلتر دسته ماده اولیه" data-action="mat-cat-filter" class="h-9 px-2.5 rounded-lg text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700">' +
              '<option value="all"' + (cat === 'all' ? ' selected' : '') + '>همه دسته‌ها (' + db.materials.length + ')</option>' +
              '<option value="fabric"' + (cat === 'fabric' ? ' selected' : '') + '>پارچه</option>' +
              '<option value="accessory"' + (cat === 'accessory' ? ' selected' : '') + '>ملزومات پایه</option>' +
              '<option value="trim"' + (cat === 'trim' ? ' selected' : '') + '>خرج‌کار</option>' +
              '<option value="packaging"' + (cat === 'packaging' ? ' selected' : '') + '>بسته‌بندی</option>' +
            '</select>' +
          '</div>' +
          '<form id="add-material-form" class="flex flex-wrap items-center gap-2 text-xs">' +
            '<input type="text" name="name" required placeholder="نام ماده / قلم جدید..." class="h-9 px-2.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 w-40" />' +
            '<select name="category" class="h-9 px-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"><option value="accessory">ملزومات</option><option value="fabric">پارچه</option><option value="trim">خرج‌کار</option><option value="packaging">بسته‌بندی</option></select>' +
            '<input type="text" name="unit" value="عدد" required class="h-9 px-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 w-20" placeholder="واحد" />' +
            '<input type="number" name="unitCost" min="0" value="5000" required class="h-9 px-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 w-28 font-tech" placeholder="قیمت واحد" />' +
            '<input type="text" name="suppliers" placeholder="تأمین‌کننده" class="h-9 px-2.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 w-32" />' +
            '<button type="submit" class="h-9 px-3 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-medium cursor-pointer">افزودن قلم</button>' +
          '</form>' +
        '</section>' +

        '<section class="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">' +
          '<div class="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">' +
            '<div><h2 class="text-sm font-bold">بانک اطلاعاتی مواد اولیه، قیمت‌ها و تأمین‌کنندگان (کاربرگ Data!D10:I47)</h2><p class="text-[11px] text-slate-500 mt-0.5">ویرایش قیمت واحد بلافاصله هزینه اقلام BOM متصل در کاتالوگ و برنامه تولید را بروزرسانی می‌کند.</p></div>' +
            '<span class="font-tech text-xs text-slate-500">' + filtered.length + ' قلم</span>' +
          '</div>' +
          '<div class="overflow-x-auto max-h-[580px]">' +
            '<table class="w-full text-xs">' +
              '<thead class="sticky top-0 bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 text-slate-500">' +
                '<tr><th class="px-4 py-2.5 text-right">کد</th><th class="px-4 py-2.5 text-right">نام ماده اولیه</th><th class="px-4 py-2.5 text-right">دسته</th><th class="px-4 py-2.5 text-right">واحد</th><th class="px-4 py-2.5 text-right">قیمت واحد (تومان) ✎</th><th class="px-4 py-2.5 text-right">تأمین‌کنندگان تاییدشده (Data) ✎</th></tr>' +
              '</thead>' +
              '<tbody class="divide-y divide-slate-100 dark:divide-slate-800">' +
                filtered.map(function (m) {
                  return '<tr>' +
                    '<td class="px-4 py-2.5 font-tech text-slate-500" dir="ltr">' + esc(m.code) + '</td>' +
                    '<td class="px-4 py-2.5 font-semibold text-slate-900 dark:text-slate-100">' + esc(m.name) + '</td>' +
                    '<td class="px-4 py-2.5 text-slate-500">' + esc(CAT_LABELS[m.category] || m.category) + '</td>' +
                    '<td class="px-4 py-2.5">' + esc(m.unit) + '</td>' +
                    '<td class="px-4 py-2.5"><input type="number" min="0" step="100" data-focus-id="mat-cost-' + esc(m.id) + '" data-action="mat-edit-cost" data-material-id="' + esc(m.id) + '" value="' + m.unitCost + '" aria-label="قیمت واحد ' + esc(m.name) + '" class="w-32 h-7 px-2 rounded bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-tech" /></td>' +
                    '<td class="px-4 py-2.5"><input type="text" data-focus-id="mat-sup-' + esc(m.id) + '" data-action="mat-edit-suppliers" data-material-id="' + esc(m.id) + '" value="' + esc((m.suppliers || []).join('، ')) + '" aria-label="تأمین‌کنندگان ' + esc(m.name) + '" class="w-full min-w-[220px] h-7 px-2 rounded bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs" /></td>' +
                  '</tr>';
                }).join('') +
              '</tbody>' +
            '</table>' +
          '</div>' +
        '</section>' +
      '</div>'
    );
  }

  function renderResourceOpcView(state) {
    var db = state.db;
    var activePeriod = MP.store.getActivePeriod();
    var activeProd = db.products.find(function (p) { return p.id === state.selectedProductId; }) || db.products[0];
    var comps = activeProd ? db.components.filter(function (c) { return c.productId === activeProd.id; }) : [];
    var selectedComp = (state.ui.opcSelectedComponentId && comps.find(function (c) { return c.id === state.ui.opcSelectedComponentId; })) || comps[0];
    var selectedCompId = selectedComp ? selectedComp.id : '';

    var routings = activeProd && selectedCompId
      ? db.routings
          .filter(function (r) { return r.productId === activeProd.id && r.componentId === selectedCompId; })
          .slice()
          .sort(function (a, b) { return a.sequence - b.sequence; })
      : [];

    var unverifiedCount = routings.filter(function (r) { return r.dataSource === 'missing' && !r.approved; }).length;

    var opcCardsHtml = routings.map(function (r, idx) {
      var isInternal = r.executionMode === 'internal';
      var arrowHtml = idx < routings.length - 1
        ? '<div class="hidden md:flex items-center text-slate-400 shrink-0">' + MP.icon('arrowLeft', 'w-4 h-4') + '</div>'
        : '';

      var matchingWorkshops = db.workshops.filter(function (w) {
        return w.active && w.capabilities && w.capabilities.indexOf(r.category) !== -1;
      });
      var selectedWsId = (r.preferredWorkshopIds && r.preferredWorkshopIds[0]) || '';
      var fallbackWsId = r.fallbackWorkshopId || '';

      var opSpecificHtml = '';
      if (r.category === 'cutting' || r.category === 'ironing') {
        var placeholderRate = r.suggestedPiecesPerHour || (r.category === 'cutting' ? 300 : 450);
        opSpecificHtml =
          '<label class="space-y-0.5 block"><span class="text-[10px] text-slate-500 block">توان قطعه/ساعت (' + (r.category === 'cutting' ? 'CL' : 'FN') + ')</span>' +
            '<input type="number" min="0" data-focus-id="opc-rate-' + esc(r.id) + '" data-action="opc-update-num" data-routing-id="' + esc(r.id) + '" data-field="piecesPerHour" value="' + (r.piecesPerHour != null ? r.piecesPerHour : '') + '" placeholder="خالی در اکسل (پیشنهاد: ' + placeholderRate + ')" class="w-full h-7 px-2 rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-tech text-xs" /></label>';
      } else if (r.category === 'sewing') {
        var placeholderLines = r.suggestedStitchLinesPerPiece || 23;
        opSpecificHtml =
          '<label class="space-y-0.5 block"><span class="text-[10px] text-slate-500 block">خط دوخت/قطعه (EP)</span>' +
            '<input type="number" min="0" data-focus-id="opc-ep-' + esc(r.id) + '" data-action="opc-update-num" data-routing-id="' + esc(r.id) + '" data-field="stitchLinesPerPiece" value="' + (r.stitchLinesPerPiece != null ? r.stitchLinesPerPiece : '') + '" placeholder="خالی در اکسل (پیشنهاد: ' + placeholderLines + ')" class="w-full h-7 px-2 rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-tech text-xs" /></label>' +
          '<label class="space-y-0.5 block"><span class="text-[10px] text-slate-500 block">' + (isInternal ? 'نرخ کارمزد داخلی (EW)' : 'نرخ دوخت بیرون (FC/FL)') + '</span>' +
            '<input type="number" min="0" step="1000" data-focus-id="opc-cost-' + esc(r.id) + '" data-action="opc-update-num" data-routing-id="' + esc(r.id) + '" data-field="costPerPiece" value="' + (r.costPerPiece || 0) + '" class="w-full h-7 px-2 rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-tech text-xs" /></label>';
      } else {
        opSpecificHtml =
          '<label class="space-y-0.5 block"><span class="text-[10px] text-slate-500 block">نرخ کارمزد هر قطعه (تومان)</span>' +
            '<input type="number" min="0" step="500" data-focus-id="opc-cost-' + esc(r.id) + '" data-action="opc-update-num" data-routing-id="' + esc(r.id) + '" data-field="costPerPiece" value="' + (r.costPerPiece || 0) + '" class="w-full h-7 px-2 rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-tech text-xs" /></label>';
      }

      if (r.category === 'embroidery' || r.category === 'printing') {
        opSpecificHtml +=
          '<label class="space-y-0.5 block"><span class="text-[10px] text-slate-500 block">ناحیه اجرا (' + (r.category === 'embroidery' ? 'CN' : 'CW') + ')</span>' +
          '<select data-action="opc-update-str" data-routing-id="' + esc(r.id) + '" data-field="bodyZone" class="w-full h-7 px-2 rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs">' +
            ['بالاتنه', 'پایین‌تنه', 'بالا و پایین'].map(function (z) {
              return '<option value="' + z + '"' + ((r.bodyZone || 'بالاتنه') === z ? ' selected' : '') + '>' + z + '</option>';
            }).join('') +
          '</select></label>';
      }

      if (r.category === 'laser') {
        var targets = Array.isArray(r.laserTargets) ? r.laserTargets : ['سرزیپ'];
        opSpecificHtml +=
          '<div class="space-y-1 pt-0.5"><span class="text-[10px] text-slate-500 block">اقلام لیزر (DF..DH)</span><div class="flex flex-wrap gap-2 text-[10px]">' +
            ['سرزیپ', 'سوکت بند', 'دکمه'].map(function (lt) {
              return '<label class="inline-flex items-center gap-1 cursor-pointer"><input type="checkbox" data-action="opc-toggle-laser" data-routing-id="' + esc(r.id) + '" data-target="' + lt + '"' + (targets.indexOf(lt) !== -1 ? ' checked' : '') + ' /><span>' + lt + '</span></label>';
            }).join('') +
          '</div></div>';
      }

      var workshopSelectHtml = matchingWorkshops.length > 0 && (!isInternal || r.category === 'sewing')
        ? '<label class="space-y-0.5 block"><span class="text-[10px] text-slate-500 block">کارگاه اصلی (Primary)</span>' +
            '<select data-action="opc-update-workshop" data-routing-id="' + esc(r.id) + '" class="w-full h-7 px-2 rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs">' +
              '<option value="">انتخاب کارگاه...</option>' +
              matchingWorkshops.map(function (w) {
                return '<option value="' + esc(w.id) + '"' + (selectedWsId === w.id ? ' selected' : '') + '>' + esc(w.name) + ' (' + w.leadTimeDays + ' روز)</option>';
              }).join('') +
            '</select></label>' +
          '<label class="space-y-0.5 block"><span class="text-[10px] text-slate-500 block">کارگاه جایگزین (Fallback)</span>' +
            '<select data-action="opc-update-str" data-routing-id="' + esc(r.id) + '" data-field="fallbackWorkshopId" class="w-full h-7 px-2 rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs">' +
              '<option value="">بدون کارگاه پشتیبان</option>' +
              matchingWorkshops.map(function (w) {
                return '<option value="' + esc(w.id) + '"' + (fallbackWsId === w.id ? ' selected' : '') + '>' + esc(w.name) + '</option>';
              }).join('') +
            '</select></label>'
        : '';

      return (
        '<div class="flex items-center gap-2">' +
          '<div class="w-64 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2 text-xs shrink-0">' +
            '<div class="flex items-center justify-between gap-1">' +
              '<span class="font-bold text-slate-900 dark:text-slate-100 truncate">' + (idx + 1) + '. ' + esc(r.operationName) + '</span>' +
              '<div class="flex items-center gap-1 shrink-0">' +
                '<button type="button" data-action="opc-move" data-product-id="' + esc(activeProd.id) + '" data-comp-id="' + esc(selectedCompId) + '" data-routing-id="' + esc(r.id) + '" data-dir="up" aria-label="جلوتر"' + (idx === 0 ? ' disabled' : '') + ' class="p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-800 disabled:opacity-40 cursor-pointer">' + MP.icon('chevronRight', 'w-3 h-3') + '</button>' +
                '<button type="button" data-action="opc-move" data-product-id="' + esc(activeProd.id) + '" data-comp-id="' + esc(selectedCompId) + '" data-routing-id="' + esc(r.id) + '" data-dir="down" aria-label="عقب‌تر"' + (idx === routings.length - 1 ? ' disabled' : '') + ' class="p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-800 disabled:opacity-40 cursor-pointer">' + MP.icon('chevronLeft', 'w-3 h-3') + '</button>' +
                '<button type="button" data-action="opc-delete" data-routing-id="' + esc(r.id) + '" aria-label="حذف عملیات" class="p-1 rounded text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30 cursor-pointer">' + MP.icon('trash2', 'w-3 h-3') + '</button>' +
              '</div>' +
            '</div>' +
            '<div class="flex items-center justify-between gap-1">' +
              renderRoutingProvenanceBadge(r) +
              '<span class="font-tech text-[10px] text-slate-400">تحویل: ' + (r.leadTimeDays || 2) + ' روز</span>' +
            '</div>' +
            '<select aria-label="نوع اجرا" data-action="opc-update-mode" data-routing-id="' + esc(r.id) + '" class="w-full h-7 px-2 rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs">' +
              '<option value="internal"' + (isInternal ? ' selected' : '') + '>انجام در کارگاه داخل</option>' +
              '<option value="external"' + (!isInternal ? ' selected' : '') + '>برون‌سپاری (کارگاه بیرون)</option>' +
            '</select>' +
            '<div class="grid grid-cols-2 gap-1.5">' +
              '<select aria-label="درجه سختی" data-action="opc-update-difficulty" data-routing-id="' + esc(r.id) + '" class="w-full h-7 px-1.5 rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs">' +
                ['آسان', 'متوسط', 'سخت'].map(function (d) { return '<option value="' + d + '"' + (r.difficulty === d ? ' selected' : '') + '>سختی: ' + d + '</option>'; }).join('') +
              '</select>' +
              '<input type="number" min="1" data-focus-id="opc-lead-' + esc(r.id) + '" data-action="opc-update-num" data-routing-id="' + esc(r.id) + '" data-field="leadTimeDays" value="' + (r.leadTimeDays || 2) + '" aria-label="مدت زمان روز" title="زمان اجرا (روز)" class="w-full h-7 px-2 rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-tech text-xs" />' +
            '</div>' +
            opSpecificHtml +
            workshopSelectHtml +
          '</div>' +
          arrowHtml +
        '</div>'
      );
    }).join('');

    return (
      '<div class="space-y-6">' +
        // OPC Flow Designer (Strict component-level routing!)
        '<section class="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">' +
          '<div class="flex flex-col xl:flex-row xl:items-center justify-between gap-3 pb-3 border-b border-slate-200 dark:border-slate-800">' +
            '<div>' +
              '<h2 class="text-sm font-bold">فرآیند جریان تولید مستقل در سطح جزء (OPC — CN:FO)</h2>' +
              '<p class="text-[11px] text-slate-500 mt-0.5">مدیریت توالی عملیات هر جزء (بالاتنه/پایین‌تنه)، کارگاه اصلی و جایگزین، تایید نرخ‌های CR و هزینه کارمزد</p>' +
            '</div>' +
            '<div class="flex flex-wrap items-center gap-2">' +
              '<select aria-label="انتخاب مدل برای OPC" data-action="opc-select-product" class="h-9 px-2.5 rounded-lg text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700">' +
                db.products.filter(function (p) { return !p.archived; }).map(function (p) {
                  return '<option value="' + esc(p.id) + '"' + (activeProd && p.id === activeProd.id ? ' selected' : '') + '>#' + p.rowIndex + ' · ' + esc(p.name) + '</option>';
                }).join('') +
              '</select>' +
              '<select aria-label="انتخاب جزء محصول برای OPC" data-action="opc-select-component" class="h-9 px-2.5 rounded-lg text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700">' +
                comps.map(function (c) {
                  return '<option value="' + esc(c.id) + '"' + (selectedCompId === c.id ? ' selected' : '') + '>' + esc(c.name) + ' (' + esc(c.fabricType) + ')</option>';
                }).join('') +
              '</select>' +
              '<select id="opc-add-op-select" aria-label="انتخاب عملیات برای افزودن" class="h-9 px-2.5 rounded-lg text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700">' +
                db.operations.map(function (op) { return '<option value="' + esc(op.id) + '">' + esc(op.name) + '</option>'; }).join('') +
              '</select>' +
              '<button type="button" data-action="opc-add-step" data-product-id="' + esc(activeProd ? activeProd.id : '') + '" data-comp-id="' + esc(selectedCompId) + '" class="h-9 px-3 rounded-lg text-xs font-medium bg-blue-600 hover:bg-blue-700 text-white inline-flex items-center gap-1 cursor-pointer">' +
                MP.icon('plus', 'w-3.5 h-3.5') + '<span>افزودن مرحله</span>' +
              '</button>' +
              (unverifiedCount > 0
                ? '<button type="button" data-action="opc-approve-component" data-product-id="' + esc(activeProd ? activeProd.id : '') + '" data-comp-id="' + esc(selectedCompId) + '" class="h-9 px-3 rounded-lg text-xs font-medium bg-emerald-600 hover:bg-emerald-700 text-white inline-flex items-center gap-1 cursor-pointer">' +
                    MP.icon('check', 'w-3.5 h-3.5') + '<span>تایید پارامترها و اعمال در CR</span>' +
                  '</button>'
                : '') +
            '</div>' +
          '</div>' +
          '<div class="flex flex-wrap items-center gap-3 overflow-x-auto pb-2">' + opcCardsHtml + '</div>' +
        '</section>' +

        // Internal Resources (Full Equipment, Availability/Efficiency/Utilization & Nominal vs Effective Capacity)
        '<section class="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">' +
          '<div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2">' +
            '<div><h3 class="text-sm font-bold">منابع داخلی و ظرفیت ادغامی کارخانه (کاربرگ Data!Z9:BC16)</h3><p class="text-[11px] text-slate-500 mt-0.5">ظرفیت اسمی در برابر ظرفیت موثر (با اعمال دسترس‌پذیری، بهره‌وری، اشتغال و زمان آماده‌سازی)</p></div>' +
            '<span class="text-[11px] font-tech text-blue-600 dark:text-blue-400">کارخانه شهریور: ۳۰ چرخکار · ۴۵۰ اتو/ساعت · ۳۷۵ برش/ساعت</span>' +
          '</div>' +
          '<div class="grid grid-cols-1 lg:grid-cols-3 gap-4">' +
            db.resources.map(function (res) {
              var cap = MP.computeResourceCapacities(res, activePeriod);
              var unitLabel = res.department === 'sewing_internal' ? 'خط/ساعت' : 'قطعه/ساعت';
              var deptFieldsHtml = '';
              if (res.department === 'cutting') {
                deptFieldsHtml =
                  '<label class="space-y-1"><span class="text-[10px] text-slate-500 block">برشکار</span><input type="number" min="1" data-focus-id="res-w-' + esc(res.id) + '" data-action="res-update-num" data-resource-id="' + esc(res.id) + '" data-field="workerCount" value="' + res.workerCount + '" class="w-full h-8 px-2 rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-tech" /></label>' +
                  '<label class="space-y-1"><span class="text-[10px] text-slate-500 block">کمک‌کار</span><input type="number" min="0" data-focus-id="res-h-' + esc(res.id) + '" data-action="res-update-num" data-resource-id="' + esc(res.id) + '" data-field="helperCount" value="' + (res.helperCount || 0) + '" class="w-full h-8 px-2 rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-tech" /></label>' +
                  '<label class="space-y-1"><span class="text-[10px] text-slate-500 block">تعداد میز</span><input type="number" min="0" data-focus-id="res-tb-' + esc(res.id) + '" data-action="res-update-num" data-resource-id="' + esc(res.id) + '" data-field="tableCount" value="' + (res.tableCount || 0) + '" class="w-full h-8 px-2 rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-tech" /></label>' +
                  '<label class="space-y-1"><span class="text-[10px] text-slate-500 block">نرخ نفر/ساعت</span><input type="number" min="1" data-focus-id="res-rh-' + esc(res.id) + '" data-action="res-update-num" data-resource-id="' + esc(res.id) + '" data-field="ratePerWorkerPerHour" value="' + (res.ratePerWorkerPerHour || 125) + '" class="w-full h-8 px-2 rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-tech" /></label>';
              } else if (res.department === 'sewing_internal') {
                deptFieldsHtml =
                  '<label class="space-y-1"><span class="text-[10px] text-slate-500 block">چرخکار (شهریور)</span><input type="number" min="1" data-focus-id="res-w-' + esc(res.id) + '" data-action="res-update-num" data-resource-id="' + esc(res.id) + '" data-field="workerCount" value="' + res.workerCount + '" class="w-full h-8 px-2 rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-tech" /></label>' +
                  '<label class="space-y-1"><span class="text-[10px] text-slate-500 block">خط دوخت/دقیقه</span><input type="number" step="0.1" min="0.5" data-focus-id="res-rm-' + esc(res.id) + '" data-action="res-update-num" data-resource-id="' + esc(res.id) + '" data-field="ratePerWorkerPerMinute" value="' + (res.ratePerWorkerPerMinute || 3.2) + '" class="w-full h-8 px-2 rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-tech" /></label>';
              } else {
                deptFieldsHtml =
                  '<label class="space-y-1"><span class="text-[10px] text-slate-500 block">اتوکار</span><input type="number" min="1" data-focus-id="res-w-' + esc(res.id) + '" data-action="res-update-num" data-resource-id="' + esc(res.id) + '" data-field="workerCount" value="' + res.workerCount + '" class="w-full h-8 px-2 rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-tech" /></label>' +
                  '<label class="space-y-1"><span class="text-[10px] text-slate-500 block">میز / دستگاه اتو</span><input type="number" min="1" data-focus-id="res-mc-' + esc(res.id) + '" data-action="res-update-num" data-resource-id="' + esc(res.id) + '" data-field="machineCount" value="' + (res.machineCount || 6) + '" class="w-full h-8 px-2 rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-tech" /></label>' +
                  '<label class="space-y-1"><span class="text-[10px] text-slate-500 block">نرخ نفر/ساعت</span><input type="number" min="1" data-focus-id="res-rh-' + esc(res.id) + '" data-action="res-update-num" data-resource-id="' + esc(res.id) + '" data-field="ratePerWorkerPerHour" value="' + (res.ratePerWorkerPerHour || 75) + '" class="w-full h-8 px-2 rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-tech" /></label>';
              }
              return (
                '<div class="p-4 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 space-y-3 text-xs">' +
                  '<div class="flex items-center justify-between gap-2">' +
                    '<span class="font-bold text-slate-900 dark:text-slate-100">' + esc(res.name) + '</span>' +
                    '<span class="text-[10px] font-tech text-blue-600 dark:text-blue-400">' + esc(res.machineLabel || '') + '</span>' +
                  '</div>' +
                  '<div class="grid grid-cols-2 gap-2">' +
                    deptFieldsHtml +
                    '<label class="space-y-1"><span class="text-[10px] text-slate-500 block">روز کاری ماه</span><input type="number" min="1" data-focus-id="res-d-' + esc(res.id) + '" data-action="res-update-num" data-resource-id="' + esc(res.id) + '" data-field="workingDaysPerMonth" value="' + res.workingDaysPerMonth + '" class="w-full h-8 px-2 rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-tech" /></label>' +
                    '<label class="space-y-1"><span class="text-[10px] text-slate-500 block">ساعت شیفت</span><input type="number" min="1" data-focus-id="res-s-' + esc(res.id) + '" data-action="res-update-num" data-resource-id="' + esc(res.id) + '" data-field="shiftHours" value="' + res.shiftHours + '" class="w-full h-8 px-2 rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-tech" /></label>' +
                  '</div>' +
                  '<div class="grid grid-cols-4 gap-1.5 pt-1">' +
                    '<label class="space-y-0.5"><span class="text-[9px] text-slate-500 block">دسترسی %</span><input type="number" min="10" max="100" data-focus-id="res-av-' + esc(res.id) + '" data-action="res-update-num" data-resource-id="' + esc(res.id) + '" data-field="availabilityPercent" value="' + (res.availabilityPercent != null ? res.availabilityPercent : 100) + '" class="w-full h-7 px-1.5 rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-tech text-[11px]" /></label>' +
                    '<label class="space-y-0.5"><span class="text-[9px] text-slate-500 block">بهره‌وری %</span><input type="number" min="10" max="150" data-focus-id="res-ef-' + esc(res.id) + '" data-action="res-update-num" data-resource-id="' + esc(res.id) + '" data-field="efficiencyPercent" value="' + (res.efficiencyPercent != null ? res.efficiencyPercent : 100) + '" class="w-full h-7 px-1.5 rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-tech text-[11px]" /></label>' +
                    '<label class="space-y-0.5"><span class="text-[9px] text-slate-500 block">اشتغال %</span><input type="number" min="10" max="100" data-focus-id="res-ut-' + esc(res.id) + '" data-action="res-update-num" data-resource-id="' + esc(res.id) + '" data-field="utilizationPercent" value="' + (res.utilizationPercent != null ? res.utilizationPercent : 100) + '" class="w-full h-7 px-1.5 rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-tech text-[11px]" /></label>' +
                    '<label class="space-y-0.5"><span class="text-[9px] text-slate-500 block">ست‌آپ (دق)</span><input type="number" min="0" max="240" data-focus-id="res-st-' + esc(res.id) + '" data-action="res-update-num" data-resource-id="' + esc(res.id) + '" data-field="setupTimeMinutesPerBatch" value="' + (res.setupTimeMinutesPerBatch != null ? res.setupTimeMinutesPerBatch : 0) + '" class="w-full h-7 px-1.5 rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-tech text-[11px]" /></label>' +
                  '</div>' +
                  '<div class="p-2.5 rounded-lg bg-white dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 grid grid-cols-2 gap-2 font-tech text-[11px] tabular-nums">' +
                    '<div><span class="text-[10px] text-slate-400 font-sans block">اسمی (Nominal)</span><strong>' + MP.formatNumber(cap.nominalHourly, 0) + ' ' + unitLabel + '</strong><div class="text-[10px] text-slate-500">' + MP.formatNumber(cap.nominalMonthlyHours, 0) + ' ساعت/ماه</div></div>' +
                    '<div><span class="text-[10px] text-emerald-600 dark:text-emerald-400 font-sans block">موثر (Effective)</span><strong class="text-emerald-600 dark:text-emerald-400">' + MP.formatNumber(cap.effectiveHourly, 0) + ' ' + unitLabel + '</strong><div class="text-[10px] text-slate-500">' + MP.formatNumber(cap.effectiveMonthlyHours, 1) + ' ساعت/ماه</div></div>' +
                  '</div>' +
                  '<p class="text-[10px] text-slate-500 leading-relaxed">' + esc(res.notes) + '</p>' +
                '</div>'
              );
            }).join('') +
          '</div>' +
        '</section>' +

        // Data!V10:X22 12-Month Seasonality Calendar
        (Array.isArray(db.seasonalityCalendar) && db.seasonalityCalendar.length > 0
          ? '<section class="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-3">' +
              '<div class="flex items-center justify-between">' +
                '<h3 class="text-xs font-bold">تقویم فصلی ۱۲ ماه کارخانه (کاربرگ Data!V10:X22)</h3>' +
                '<span class="text-[11px] text-blue-600 dark:text-blue-400">بازه فعال: شهریور (ماه ۶ · تولید پاییز / آستین بلند)</span>' +
              '</div>' +
              '<div class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2 text-[11px]">' +
                db.seasonalityCalendar.map(function (sc) {
                  var isActive = activePeriod && sc.monthNumber === activePeriod.monthNumber;
                  return '<div class="p-2.5 rounded-lg border ' + (isActive ? 'bg-blue-50 dark:bg-blue-950/40 border-blue-300 dark:border-blue-800' : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800') + '">' +
                    '<div class="font-bold flex items-center justify-between"><span>' + sc.monthNumber + '. ' + esc(sc.monthName) + '</span>' + (isActive ? '<span class="text-[9px] text-blue-600 dark:text-blue-400">فعال</span>' : '') + '</div>' +
                    '<div class="text-slate-500 mt-0.5">' + esc(sc.sleeveType) + ' · ' + esc(sc.productCategory) + '</div>' +
                  '</div>';
                }).join('') +
              '</div>' +
            '</section>'
          : '') +

        // External Workshops Directory (Full 9 Capabilities)
        '<section class="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">' +
          '<div class="p-4 border-b border-slate-200 dark:border-slate-800 flex flex-col xl:flex-row xl:items-center justify-between gap-3">' +
            '<div><h3 class="text-sm font-bold">فهرست کارگاه‌های برون‌سپاری و خدمات (' + db.workshops.length + ' کارگاه — Data!M10:O34)</h3><p class="text-[11px] text-slate-500 mt-0.5">شامل تمامی ۹ رسته تخصصی: دوخت کتان و دورس، چاپ، گلدوزی، لیزر، رنگرزی، پرس نگین، دکمه و مادگی، یقه آماده و شستشو</p></div>' +
            '<form id="add-workshop-form" class="flex flex-wrap items-center gap-2">' +
              '<input type="text" name="name" required placeholder="نام کارگاه جدید..." class="h-8 px-2.5 rounded-lg text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 w-40" />' +
              '<input type="text" name="location" placeholder="شهر / منطقه" class="h-8 px-2.5 rounded-lg text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 w-24" />' +
              '<select name="capability" aria-label="رسته تخصصی کارگاه" class="h-8 px-2 rounded-lg text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700">' +
                '<option value="sewing">دوخت</option>' +
                '<option value="printing">چاپ</option>' +
                '<option value="embroidery">گلدوزی</option>' +
                '<option value="laser">لیزر</option>' +
                '<option value="dyeing">رنگرزی نوار</option>' +
                '<option value="pressing">پرس نگین و خرجکار</option>' +
                '<option value="buttonhole">دکمه و مادگی</option>' +
                '<option value="piping">تولید گان و یقه آماده</option>' +
                '<option value="washing">شستشو</option>' +
              '</select>' +
              '<input type="number" name="leadTimeDays" min="1" value="5" class="h-8 px-2 rounded-lg text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 w-16 font-tech" title="زمان تحویل (روز)" />' +
              '<input type="number" name="monthlyCapacityPieces" min="0" value="12000" class="h-8 px-2 rounded-lg text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 w-24 font-tech" title="ظرفیت ماهانه (قطعه)" />' +
              '<button type="submit" class="h-8 px-3 rounded-lg text-xs font-medium bg-blue-600 hover:bg-blue-700 text-white cursor-pointer">افزودن</button>' +
            '</form>' +
          '</div>' +
          '<div class="overflow-x-auto max-h-96">' +
            '<table class="w-full text-xs">' +
              '<thead class="bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 text-slate-500">' +
                '<tr><th class="px-4 py-2.5 text-right">نام کارگاه</th><th class="px-4 py-2.5 text-right">موقعیت</th><th class="px-4 py-2.5 text-right">رسته / تخصص</th><th class="px-4 py-2.5 text-right">زمان تحویل</th><th class="px-4 py-2.5 text-right">ظرفیت ماهانه</th><th class="px-4 py-2.5 text-right">وضعیت</th></tr>' +
              '</thead>' +
              '<tbody class="divide-y divide-slate-100 dark:divide-slate-800">' +
                db.workshops.map(function (ws) {
                  return '<tr>' +
                    '<td class="px-4 py-2.5 font-semibold">' + esc(ws.name) + '</td>' +
                    '<td class="px-4 py-2.5 text-slate-500">' + esc(ws.location) + '</td>' +
                    '<td class="px-4 py-2.5">' + esc(ws.sewingSpecialty || ws.capabilities.join('، ')) + '</td>' +
                    '<td class="px-4 py-2.5 font-tech">' + ws.leadTimeDays + ' روز</td>' +
                    '<td class="px-4 py-2.5 font-tech">' + (ws.monthlyCapacityPieces ? MP.formatNumber(ws.monthlyCapacityPieces) + ' قطعه' : '—') + '</td>' +
                    '<td class="px-4 py-2.5">' +
                      '<button type="button" data-action="ws-toggle-active" data-workshop-id="' + esc(ws.id) + '" class="px-2.5 py-1 rounded text-[11px] border cursor-pointer ' + (ws.active ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300' : 'border-slate-200 dark:border-slate-700 text-slate-500') + '">' +
                        (ws.active ? 'فعال' : 'غیرفعال') +
                      '</button>' +
                    '</td>' +
                  '</tr>';
                }).join('') +
              '</tbody>' +
            '</table>' +
          '</div>' +
        '</section>' +
      '</div>'
    );
  }

  function renderMasterDataWorkspace(state) {
    var activeTab = state.activeMasterTab || 'products';
    var tabs = [
      { id: 'products', label: 'کاتالوگ محصولات، پک و BOM' },
      { id: 'materials', label: 'بانک مواد اولیه و تأمین‌کنندگان (Data)' },
      { id: 'opc', label: 'فرآیند تولید (OPC)، منابع و کارگاه‌ها' },
    ];
    return (
      '<div class="space-y-5">' +
        '<div role="tablist" class="flex items-center gap-1.5 border-b border-slate-200 dark:border-slate-800 pb-2 overflow-x-auto">' +
          tabs.map(function (t) {
            var act = activeTab === t.id;
            return '<button type="button" role="tab" aria-selected="' + act + '" data-action="set-master-tab" data-tab="' + t.id + '" class="px-3.5 py-2 rounded-lg text-xs font-medium whitespace-nowrap cursor-pointer ' + (act ? 'bg-blue-600 text-white' : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800') + '">' + t.label + '</button>';
          }).join('') +
        '</div>' +
        (activeTab === 'products'
          ? renderProductMasterView(state)
          : activeTab === 'materials'
          ? renderMaterialsSuppliersView(state)
          : renderResourceOpcView(state)) +
      '</div>'
    );
  }

  MP.renderMasterDataWorkspace = renderMasterDataWorkspace;
  MP._masterDraft = draftCache;
  MP._resetMasterDraft = resetDraftCache;
})(typeof window !== 'undefined' ? window : globalThis);
