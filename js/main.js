(function (root) {
  'use strict';

  var MP = root.MP;
  var store = MP.store;
  var rootEl = document.getElementById('root');
  var dragOrderId = null;

  function renderCurrentWorkspace(state) {
    if (state.activeWorkspace === 'planning') return MP.renderPlanningWorkspace(state);
    if (state.activeWorkspace === 'master_data') return MP.renderMasterDataWorkspace(state);
    if (state.activeWorkspace === 'gantt') return MP.renderGanttWorkspace(state);
    if (state.activeWorkspace === 'operations') return MP.renderOperationsWorkspace(state);
    return MP.renderPerformanceDashboardsEmpty(state);
  }

  function getActiveMaxDays() {
    var p = store.getActivePeriod();
    return (p && Number(p.totalCalendarDays)) || 31;
  }

  function captureViewState() {
    var active = document.activeElement;
    var focusId = active && active.getAttribute ? active.getAttribute('data-focus-id') : null;
    var selStart = active && typeof active.selectionStart === 'number' ? active.selectionStart : null;
    var selEnd = active && typeof active.selectionEnd === 'number' ? active.selectionEnd : null;

    var scrollPositions = [];
    var scrollers = rootEl.querySelectorAll('.overflow-x-auto, .overflow-y-auto');
    for (var i = 0; i < scrollers.length; i++) {
      scrollPositions.push({
        top: scrollers[i].scrollTop,
        left: scrollers[i].scrollLeft,
      });
    }
    return {
      windowY: window.scrollY,
      focusId: focusId,
      selStart: selStart,
      selEnd: selEnd,
      scrollPositions: scrollPositions,
    };
  }

  function restoreViewState(snap) {
    if (!snap) return;
    var scrollers = rootEl.querySelectorAll('.overflow-x-auto, .overflow-y-auto');
    for (var i = 0; i < scrollers.length && i < snap.scrollPositions.length; i++) {
      scrollers[i].scrollTop = snap.scrollPositions[i].top;
      scrollers[i].scrollLeft = snap.scrollPositions[i].left;
    }
    if (snap.focusId) {
      var target = rootEl.querySelector('[data-focus-id="' + CSS.escape(snap.focusId) + '"]');
      if (target) {
        target.focus({ preventScroll: true });
        if (snap.selStart !== null && typeof target.setSelectionRange === 'function') {
          try {
            target.setSelectionRange(snap.selStart, snap.selEnd);
          } catch (_e) {}
        }
      }
    }
    if (Math.abs(window.scrollY - snap.windowY) > 2) {
      window.scrollTo(0, snap.windowY);
    }
  }

  function render() {
    var state = store.state;
    if (!state.isHydrated || !state.db) {
      rootEl.innerHTML =
        '<div class="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-[#0B1120] text-xs text-slate-500">' +
          'در حال بارگذاری داده‌های برنامه‌ریزی تولید (MP 5-6-7)...' +
        '</div>';
      return;
    }
    var snap = captureViewState();
    var bodyHtml = renderCurrentWorkspace(state);
    rootEl.innerHTML = MP.renderAppShell(state, bodyHtml);
    restoreViewState(snap);
  }

  // Click delegation
  rootEl.addEventListener('click', function (ev) {
    var el = ev.target.closest('[data-action]');
    if (!el) return;

    // Respect backdrop clicks vs dialog interior
    var backdropAction = el.getAttribute('data-action');
    if (backdropAction === 'backdrop-close-formula' ||
        backdropAction === 'close-command-palette' ||
        backdropAction === 'close-data-modal' ||
        backdropAction === 'close-mobile-sidebar' ||
        backdropAction === 'gantt-close-add' ||
        backdropAction === 'close-new-order' ||
        backdropAction === 'close-pdca-modal' ||
        backdropAction === 'close-plan-row-drawer' ||
        backdropAction === 'close-order-detail') {
      if (ev.target !== el && !el.closest('button')) return;
    }

    var action = el.getAttribute('data-action');
    var st = store.state;
    var db = st.db;

    switch (action) {
      case 'set-workspace':
        store.setWorkspace(el.getAttribute('data-workspace'));
        break;
      case 'open-mobile-sidebar':
        st.mobileSidebarOpen = true;
        store.notify();
        break;
      case 'close-mobile-sidebar':
        st.mobileSidebarOpen = false;
        store.notify();
        break;
      case 'open-command-palette':
        st.commandPaletteOpen = true;
        st.ui.cmdQuery = '';
        store.notify();
        setTimeout(function () {
          var inp = rootEl.querySelector('[data-focus-id="cmd-search"]');
          if (inp) inp.focus();
        }, 20);
        break;
      case 'close-command-palette':
        st.commandPaletteOpen = false;
        store.notify();
        break;
      case 'cmd-go-workspace':
        st.commandPaletteOpen = false;
        store.setWorkspace(el.getAttribute('data-workspace'));
        break;
      case 'cmd-open-product':
        st.commandPaletteOpen = false;
        st.ui.planningDrawerPlanItemId = null;
        st.selectedProductId = el.getAttribute('data-product-id');
        MP._resetMasterDraft();
        st.activeMasterTab = 'products';
        store.setWorkspace('master_data');
        break;
      case 'cmd-open-order':
        st.commandPaletteOpen = false;
        st.ui.selectedLogOrderId = el.getAttribute('data-order-id');
        st.ui.boardDetailOrderId = el.getAttribute('data-order-id');
        st.activeOperationsTab = 'board';
        store.setWorkspace('operations');
        break;
      case 'undo':
        store.undo();
        break;
      case 'toggle-theme':
        store.toggleTheme();
        break;
      case 'dismiss-toast':
        store.dismissToast(el.getAttribute('data-toast-id'));
        break;
      case 'open-data-modal':
        st.dataModalOpen = true;
        st.dataModalTab = 'backup';
        st.mobileSidebarOpen = false;
        store.notify();
        break;
      case 'open-data-dict':
        store.closeFormulaInspector();
        st.dataModalOpen = true;
        st.dataModalTab = 'dictionary';
        store.notify();
        break;
      case 'close-data-modal':
        st.dataModalOpen = false;
        st.ui.resetConfirmPending = false;
        store.notify();
        break;
      case 'set-data-tab':
        st.dataModalTab = el.getAttribute('data-tab');
        store.notify();
        break;
      case 'export-json-backup':
        MP.downloadTextFile('mp-5-6-7-backup.json', JSON.stringify(db, null, 2), 'application/json;charset=utf-8');
        store.pushToast('success', 'فایل پشتیبان کامل JSON دانلود شد.');
        break;
      case 'export-csv-active': {
        var calc = store.getActiveCalculations();
        var activeScId = store.getActiveScenarioId();
        var scName = (db.scenarios.find(function (s) { return s.id === activeScId; }) || {}).name || activeScId;
        var csv = MP.exportScenarioCsv(calc.componentResults, scName);
        MP.downloadTextFile('master-plan-' + activeScId + '.csv', csv, 'text/csv;charset=utf-8');
        store.pushToast('success', 'فایل CSV برنامه کل دانلود شد.');
        break;
      }
      case 'save-local-snapshot':
        MP.saveLocalBackupSnapshot(db);
        store.pushToast('success', 'اسنپ‌شات محلی در مرورگر ذخیره شد.');
        store.notify();
        break;
      case 'restore-local-snapshot': {
        var bId = el.getAttribute('data-backup-id');
        var found = MP.loadLocalBackupSnapshots().find(function (b) { return b.id === bId; });
        if (found && found.state) {
          store.importDatabaseState(found.state);
          MP._resetMasterDraft();
        }
        break;
      }
      case 'request-reset-seed':
        st.ui.resetConfirmPending = true;
        store.notify();
        break;
      case 'cancel-reset-seed':
        st.ui.resetConfirmPending = false;
        store.notify();
        break;
      case 'confirm-reset-seed':
        MP._resetMasterDraft();
        store.resetDatabaseToSeed();
        break;
      case 'download-opt-json': {
        var ac = store.getActiveCalculations();
        var opt = MP.generateOptimizationModel(db, store.getActiveScenarioId(), ac);
        MP.downloadTextFile('mp-optimization-model.json', JSON.stringify(opt, null, 2), 'application/json;charset=utf-8');
        store.pushToast('success', 'مدل بهینه‌سازی LP/MIP دانلود شد.');
        break;
      }
      case 'close-formula':
      case 'backdrop-close-formula':
        store.closeFormulaInspector();
        break;

      // Planning Workspace
      case 'set-planning-tab':
        store.setPlanningTab(el.getAttribute('data-tab'));
        break;
      case 'grid-toggle-group': {
        var g = el.getAttribute('data-group');
        st.ui.gridVisibleGroups[g] = !st.ui.gridVisibleGroups[g];
        store.notify();
        break;
      }
      case 'grid-sort': {
        var col = el.getAttribute('data-sort');
        if (st.ui.gridSortBy === col) st.ui.gridSortAsc = !st.ui.gridSortAsc;
        else {
          st.ui.gridSortBy = col;
          st.ui.gridSortAsc = col === 'row';
        }
        store.notify();
        break;
      }
      case 'inspect-formula': {
        var piId = el.getAttribute('data-plan-item-id');
        var traceKey = el.getAttribute('data-trace-key');
        var activeRes = store.getActiveCalculations().componentResults.find(function (r) { return r.planItemId === piId; });
        if (activeRes && activeRes.traces && activeRes.traces[traceKey]) {
          store.openFormulaInspector({
            productName: activeRes.productName,
            componentName: activeRes.componentName,
            trace: activeRes.traces[traceKey],
          });
        }
        break;
      }
      case 'sc-duplicate': {
        var srcId = el.getAttribute('data-scenario-id');
        var newName = (st.ui.scenarioNewName || '').trim() || ('کپی سناریو (' + (db.scenarios.length + 1) + ')');
        st.ui.scenarioNewName = '';
        store.duplicateScenario(srcId, newName);
        break;
      }
      case 'sc-save-snapshot': {
        var title = (st.ui.scenarioSnapshotTitle || '').trim() || ('اسنپ‌شات ' + new Date().toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' }));
        st.ui.scenarioSnapshotTitle = '';
        store.saveScenarioSnapshot(store.getActiveScenarioId(), title);
        break;
      }
      case 'sc-start-rename': {
        var scId = el.getAttribute('data-scenario-id');
        var sc = db.scenarios.find(function (s) { return s.id === scId; });
        st.ui.scenarioEditingId = scId;
        st.ui.scenarioTempName = sc ? sc.name : '';
        store.notify();
        break;
      }
      case 'sc-save-rename': {
        var rScId = el.getAttribute('data-scenario-id');
        if ((st.ui.scenarioTempName || '').trim()) {
          store.renameScenario(rScId, st.ui.scenarioTempName.trim());
        }
        st.ui.scenarioEditingId = null;
        store.notify();
        break;
      }
      case 'sc-activate':
        store.setActiveScenarioId(el.getAttribute('data-scenario-id'));
        break;
      case 'sc-reset-seed':
        store.resetScenarioToSeed(el.getAttribute('data-scenario-id'));
        break;
      case 'weekly-distribute-all': {
        var mSel1 = document.getElementById('weekly-alloc-method-select');
        store.distributeAllUnallocated(mSel1 ? mSel1.value : null, false);
        break;
      }
      case 'weekly-distribute-force-all': {
        var mSel2 = document.getElementById('weekly-alloc-method-select');
        store.distributeAllUnallocated(mSel2 ? mSel2.value : null, true);
        break;
      }
      case 'weekly-auto-row':
      case 'weekly-fix-overflow': {
        var itemId = el.getAttribute('data-plan-item-id');
        var tgt = Number(el.getAttribute('data-target-pieces')) || 0;
        var item = db.planItems.find(function (pi) { return pi.id === itemId; });
        if (item) {
          var q = Math.floor(tgt / 4);
          var rem = tgt - q * 3;
          store.updatePlanItem(
            Object.assign({}, item, { weeklyAllocation: { week1: q, week2: q, week3: q, week4: rem }, allocationMethod: 'equal_4_weeks' }),
            'توزیع متوازن ۴ هفته‌ای انجام شد.'
          );
        }
        break;
      }
      case 'open-plan-row-drawer':
        st.ui.planningDrawerPlanItemId = el.getAttribute('data-plan-item-id');
        store.notify();
        break;
      case 'close-plan-row-drawer':
        st.ui.planningDrawerPlanItemId = null;
        store.notify();
        break;

      // Master Data & OPC
      case 'set-master-tab':
        store.setMasterTab(el.getAttribute('data-tab'));
        break;
      case 'pm-add-product':
        MP._resetMasterDraft();
        store.addNewProduct();
        break;
      case 'pm-select-product':
        st.selectedProductId = el.getAttribute('data-product-id');
        st.ui.activeComponentTab = 'primary';
        st.ui.opcSelectedComponentId = null;
        MP._resetMasterDraft();
        store.notify();
        break;
      case 'pm-duplicate-product':
        MP._resetMasterDraft();
        store.duplicateProduct(el.getAttribute('data-product-id'));
        break;
      case 'pm-archive-product':
        MP._resetMasterDraft();
        store.toggleArchiveProduct(el.getAttribute('data-product-id'));
        break;
      case 'pm-bulk-archive': {
        var flag = el.getAttribute('data-archive') === 'true';
        MP._resetMasterDraft();
        store.bulkArchiveProducts(st.ui.checkedProductIds || [], flag);
        break;
      }
      case 'pm-comp-tab':
        st.ui.activeComponentTab = el.getAttribute('data-tab');
        store.notify();
        break;
      case 'pm-add-bom': {
        var compId = el.getAttribute('data-comp-id');
        var draft = MP._masterDraft;
        if (draft && draft.product) {
          var matSel = document.getElementById('pm-bom-mat-select');
          var chosenMat = matSel ? db.materials.find(function (m) { return m.id === matSel.value; }) : null;
          draft.bomItems.push({
            id: 'bom-custom-' + Date.now(),
            productId: draft.product.id,
            componentId: compId,
            materialId: chosenMat ? chosenMat.id : 'mat-custom',
            materialName: chosenMat ? chosenMat.name : 'ملزومات جدید',
            category: chosenMat ? chosenMat.category : 'accessory',
            unit: chosenMat ? chosenMat.unit : 'عدد',
            unitCost: chosenMat ? chosenMat.unitCost : 0,
            consumptionPerPiece: 1,
            wasteAllowancePercent: 2,
          });
          store.notify();
        }
        break;
      }
      case 'pm-del-bom': {
        var bIdDel = el.getAttribute('data-bom-id');
        var d2 = MP._masterDraft;
        if (d2 && d2.bomItems) {
          d2.bomItems = d2.bomItems.filter(function (b) { return b.id !== bIdDel; });
          store.notify();
        }
        break;
      }
      case 'pm-save-draft': {
        var dr = MP._masterDraft;
        if (dr && dr.product) {
          store.saveProductAndComponents(
            JSON.parse(JSON.stringify(dr.product)),
            JSON.parse(JSON.stringify(dr.components)),
            JSON.parse(JSON.stringify(dr.bomItems))
          );
          MP._resetMasterDraft();
        }
        break;
      }
      case 'opc-add-step': {
        var prodId = el.getAttribute('data-product-id');
        var cId = el.getAttribute('data-comp-id');
        var sel = document.getElementById('opc-add-op-select');
        if (sel && prodId) {
          store.addRoutingOperation(prodId, cId, sel.value);
        }
        break;
      }
      case 'opc-approve-component':
        store.approveComponentRoutings(
          el.getAttribute('data-product-id'),
          el.getAttribute('data-comp-id')
        );
        break;
      case 'opc-move':
        store.moveRoutingOperation(
          el.getAttribute('data-product-id'),
          el.getAttribute('data-comp-id'),
          el.getAttribute('data-routing-id'),
          el.getAttribute('data-dir')
        );
        break;
      case 'opc-delete':
        store.deleteRoutingOperation(el.getAttribute('data-routing-id'));
        break;
      case 'ws-toggle-active':
        store.toggleWorkshopActive(el.getAttribute('data-workshop-id'));
        break;

      // Gantt
      case 'gantt-zoom':
        st.ui.ganttZoom = el.getAttribute('data-zoom');
        store.notify();
        break;
      case 'gantt-open-add':
        st.ganttAddOpen = true;
        store.notify();
        break;
      case 'gantt-close-add':
        st.ganttAddOpen = false;
        store.notify();
        break;
      case 'gantt-select-task':
        st.ganttSelectedTaskId = el.getAttribute('data-task-id');
        store.notify();
        break;
      case 'gantt-open-log': {
        var gOrdId = el.getAttribute('data-order-id');
        if (gOrdId) st.ui.selectedLogOrderId = gOrdId;
        st.activeOperationsTab = 'logs';
        store.setWorkspace('operations');
        break;
      }
      case 'gantt-shift-day': {
        var gtId = el.getAttribute('data-task-id');
        var delta = Number(el.getAttribute('data-delta')) || 0;
        var tsk = db.ganttTasks.find(function (t) { return t.id === gtId; });
        if (tsk) {
          var maxDays = getActiveMaxDays();
          var nextStart = Math.max(1, Math.min(maxDays + 1 - tsk.durationDays, tsk.startDay + delta));
          store.updateGanttTask(Object.assign({}, tsk, { startDay: nextStart }));
          st.ganttSelectedTaskId = gtId;
          store.notify();
        }
        break;
      }
      case 'gantt-sync-plan':
        store.syncGanttQuantitiesFromPlan();
        break;
      case 'gantt-delete-task':
        store.deleteGanttTask(el.getAttribute('data-task-id'));
        break;

      // Operations & PDCA
      case 'set-ops-tab':
        store.setOperationsTab(el.getAttribute('data-tab'));
        break;
      case 'clear-demo-ops':
        st.ui.clearDemoConfirmPending = true;
        store.notify();
        break;
      case 'cancel-clear-demo-ops':
        st.ui.clearDemoConfirmPending = false;
        store.notify();
        break;
      case 'confirm-clear-demo-ops':
        st.ui.clearDemoConfirmPending = false;
        store.clearDemoOperationalData();
        break;
      case 'open-new-order':
        st.newOrderModalOpen = true;
        store.notify();
        break;
      case 'close-new-order':
        st.newOrderModalOpen = false;
        store.notify();
        break;
      case 'open-pdca-new':
        st.editingPdcaId = null;
        st.pdcaModalOpen = true;
        store.notify();
        break;
      case 'edit-pdca':
        st.editingPdcaId = el.getAttribute('data-pdca-id');
        st.pdcaModalOpen = true;
        store.notify();
        break;
      case 'delete-pdca':
        store.deleteCorrectiveAction(el.getAttribute('data-pdca-id'));
        break;
      case 'edit-execution':
        st.editingExecutionId = el.getAttribute('data-exec-id');
        store.notify();
        break;
      case 'cancel-edit-execution':
        st.editingExecutionId = null;
        store.notify();
        break;
      case 'delete-execution': {
        var delExId = el.getAttribute('data-exec-id');
        if (st.editingExecutionId === delExId) st.editingExecutionId = null;
        store.deleteProductionExecution(delExId);
        break;
      }
      case 'open-order-detail':
        st.ui.boardDetailOrderId = el.getAttribute('data-order-id');
        store.notify();
        break;
      case 'close-order-detail':
        st.ui.boardDetailOrderId = null;
        store.notify();
        break;
      case 'order-open-log':
        st.ui.selectedLogOrderId = el.getAttribute('data-order-id');
        st.ui.boardDetailOrderId = null;
        st.activeOperationsTab = 'logs';
        store.notify();
        break;
      case 'close-pdca-modal':
        st.pdcaModalOpen = false;
        st.editingPdcaId = null;
        store.notify();
        break;
    }
  });

  // Live Input Delegation
  rootEl.addEventListener('input', function (ev) {
    var el = ev.target;
    var action = el.getAttribute && el.getAttribute('data-action');
    if (!action) return;
    var st = store.state;
    var db = st.db;

    switch (action) {
      case 'cmd-search-input':
        st.ui.cmdQuery = el.value;
        store.notify();
        break;
      case 'dict-search-input':
        st.ui.dictSearch = el.value;
        store.notify();
        break;
      case 'grid-search-input':
        st.ui.gridSearch = el.value;
        store.notify();
        break;
      case 'sc-new-name-input':
        st.ui.scenarioNewName = el.value;
        break;
      case 'sc-snap-title-input':
        st.ui.scenarioSnapshotTitle = el.value;
        break;
      case 'sc-temp-name-input':
        st.ui.scenarioTempName = el.value;
        break;
      case 'grid-change-packs': {
        var piId = el.getAttribute('data-plan-item-id');
        var val = Math.max(0, Number(el.value) || 0);
        var pi = db.planItems.find(function (p) { return p.id === piId; });
        if (pi) store.updatePlanItem(Object.assign({}, pi, { plannedPacks: val }));
        break;
      }
      case 'weekly-input-change': {
        var wkId = el.getAttribute('data-plan-item-id');
        var wkKey = el.getAttribute('data-week-key');
        var wVal = Math.max(0, Number(el.value) || 0);
        var wPi = db.planItems.find(function (p) { return p.id === wkId; });
        if (wPi) {
          var nextAlloc = Object.assign({}, wPi.weeklyAllocation);
          nextAlloc[wkKey] = wVal;
          store.updatePlanItem(Object.assign({}, wPi, { weeklyAllocation: nextAlloc, allocationMethod: 'manual' }));
        }
        break;
      }
      case 'pm-search-input':
        st.ui.productSearch = el.value;
        store.notify();
        break;
      case 'pm-draft-field': {
        var dr = MP._masterDraft;
        if (dr && dr.product) {
          dr.product[el.getAttribute('data-field')] = el.value;
          store.notify();
        }
        break;
      }
      case 'pm-draft-num': {
        var dr2 = MP._masterDraft;
        if (dr2 && dr2.product) {
          dr2.product[el.getAttribute('data-field')] = Math.max(1, Number(el.value) || 1);
          store.notify();
        }
        break;
      }
      case 'pm-comp-field': {
        var dr3 = MP._masterDraft;
        var cid = el.getAttribute('data-comp-id');
        if (dr3 && dr3.components) {
          var comp = dr3.components.find(function (c) { return c.id === cid; });
          if (comp) {
            comp[el.getAttribute('data-field')] = el.value;
            store.notify();
          }
        }
        break;
      }
      case 'pm-comp-num': {
        var dr4 = MP._masterDraft;
        var cid2 = el.getAttribute('data-comp-id');
        if (dr4 && dr4.components) {
          var comp2 = dr4.components.find(function (c) { return c.id === cid2; });
          if (comp2) {
            var fld = el.getAttribute('data-field');
            comp2[fld] = el.value === '' ? null : Number(el.value);
            store.notify();
          }
        }
        break;
      }
      case 'pm-bom-field': {
        var dr5 = MP._masterDraft;
        var bid = el.getAttribute('data-bom-id');
        if (dr5 && dr5.bomItems) {
          var bi = dr5.bomItems.find(function (b) { return b.id === bid; });
          if (bi) bi[el.getAttribute('data-field')] = el.value;
        }
        break;
      }
      case 'pm-bom-num': {
        var dr6 = MP._masterDraft;
        var bid2 = el.getAttribute('data-bom-id');
        if (dr6 && dr6.bomItems) {
          var bi2 = dr6.bomItems.find(function (b) { return b.id === bid2; });
          if (bi2) bi2[el.getAttribute('data-field')] = Math.max(0, Number(el.value) || 0);
        }
        break;
      }
      case 'opc-update-num': {
        var rId = el.getAttribute('data-routing-id');
        var r = db.routings.find(function (item) { return item.id === rId; });
        if (r) {
          var copy = Object.assign({}, r);
          var rFld = el.getAttribute('data-field');
          copy[rFld] = el.value === '' ? null : Math.max(0, Number(el.value) || 0);
          store.updateRouting(copy);
        }
        break;
      }
      case 'res-update-num': {
        var resId = el.getAttribute('data-resource-id');
        var res = db.resources.find(function (item) { return item.id === resId; });
        if (res) {
          var copyRes = Object.assign({}, res);
          var resField = el.getAttribute('data-field');
          var rawVal = Number(el.value);
          if (isNaN(rawVal)) rawVal = 0;
          if (resField === 'helperCount' || resField === 'setupTimeMinutesPerBatch') {
            copyRes[resField] = Math.max(0, rawVal);
          } else if (resField === 'availabilityPercent' || resField === 'efficiencyPercent' || resField === 'utilizationPercent') {
            copyRes[resField] = Math.max(10, Math.min(150, rawVal));
          } else if (resField === 'ratePerWorkerPerMinute') {
            copyRes[resField] = Math.max(0.1, rawVal);
          } else {
            copyRes[resField] = Math.max(1, rawVal);
          }
          store.updateResource(copyRes);
        }
        break;
      }
      case 'pm-draft-csv-list': {
        var drCsv = MP._masterDraft;
        if (drCsv && drCsv.product) {
          var csvField = el.getAttribute('data-field');
          drCsv.product[csvField] = String(el.value || '')
            .split(/[،,]/)
            .map(function (s) { return s.trim(); })
            .filter(Boolean);
          store.notify();
        }
        break;
      }
      case 'mat-search-input':
        st.ui.materialSearch = el.value;
        store.notify();
        break;
      case 'mat-edit-cost': {
        var mIdCost = el.getAttribute('data-material-id');
        var matC = db.materials.find(function (m) { return m.id === mIdCost; });
        if (matC) {
          store.updateMaterial(Object.assign({}, matC, { unitCost: Math.max(0, Number(el.value) || 0) }));
        }
        break;
      }
      case 'mat-edit-suppliers': {
        var mIdSup = el.getAttribute('data-material-id');
        var matS = db.materials.find(function (m) { return m.id === mIdSup; });
        if (matS) {
          var supArr = String(el.value || '').split(/[،,]/).map(function (s) { return s.trim(); }).filter(Boolean);
          store.updateMaterial(Object.assign({}, matS, { suppliers: supArr }));
        }
        break;
      }
      case 'plan-drawer-comp-num': {
        var dcId = el.getAttribute('data-comp-id');
        var dcField = el.getAttribute('data-field');
        var dcComp = db.components.find(function (c) { return c.id === dcId; });
        var dcProd = dcComp ? db.products.find(function (p) { return p.id === dcComp.productId; }) : null;
        if (dcComp && dcProd) {
          var updatedDc = Object.assign({}, dcComp);
          updatedDc[dcField] = Math.max(0, Number(el.value) || 0);
          store.saveProductAndComponents(dcProd, [updatedDc], null);
          MP._resetMasterDraft();
        }
        break;
      }
      case 'week-days-change': {
        var wIdx = Number(el.getAttribute('data-week-index'));
        store.updatePeriodWeekDays(wIdx, Number(el.value) || 6);
        break;
      }
      case 'gantt-edit-num': {
        var gtId = el.getAttribute('data-task-id');
        var gt = db.ganttTasks.find(function (t) { return t.id === gtId; });
        if (gt) {
          var maxDays = getActiveMaxDays();
          var copyGt = Object.assign({}, gt);
          var f = el.getAttribute('data-field');
          var v = Math.max(1, Math.min(maxDays, Number(el.value) || 1));
          copyGt[f] = v;
          if (copyGt.startDay + copyGt.durationDays > maxDays + 1) {
            copyGt.durationDays = Math.max(1, maxDays + 1 - copyGt.startDay);
          }
          store.updateGanttTask(copyGt);
        }
        break;
      }
      case 'board-search-input':
        st.ui.boardSearch = el.value;
        store.notify();
        break;
    }
  });

  // Change delegation for <select>, checkboxes, and file inputs
  rootEl.addEventListener('change', function (ev) {
    var el = ev.target;
    var action = el.getAttribute && el.getAttribute('data-action');
    if (!action) return;
    var st = store.state;
    var db = st.db;

    switch (action) {
      case 'change-scenario':
        store.setActiveScenarioId(el.value);
        break;
      case 'sc-set-mode':
        store.setScenarioMode(el.getAttribute('data-scenario-id'), el.value);
        break;
      case 'toggle-cr-assumptions':
        store.toggleSuggestedCrAssumptions();
        break;
      case 'toggle-demo-ops':
        store.toggleShowDemoOperationalData();
        break;
      case 'grid-group-filter':
        st.ui.gridGroupFilter = el.value;
        store.notify();
        break;
      case 'grid-change-priority': {
        var piId = el.getAttribute('data-plan-item-id');
        var pi = db.planItems.find(function (p) { return p.id === piId; });
        if (pi) store.updatePlanItem(Object.assign({}, pi, { priority: Number(el.value) || 2 }));
        break;
      }
      case 'toggle-waste-allowance':
        store.toggleWasteAllowance();
        break;
      case 'pm-group-filter':
        st.ui.productGroupFilter = el.value;
        store.notify();
        break;
      case 'pm-toggle-archived':
        st.ui.showArchivedProducts = Boolean(el.checked);
        store.notify();
        break;
      case 'pm-check-product': {
        var pid = el.getAttribute('data-product-id');
        var list = st.ui.checkedProductIds || [];
        if (el.checked) st.ui.checkedProductIds = list.concat([pid]);
        else st.ui.checkedProductIds = list.filter(function (id) { return id !== pid; });
        store.notify();
        break;
      }
      case 'pm-toggle-split': {
        var dr = MP._masterDraft;
        if (dr && dr.product) {
          dr.product.hasSplitPattern = Boolean(el.checked);
          if (el.checked && dr.components.length === 1) {
            dr.components[0].name = 'بخش بالا';
            dr.components[0].position = 'upper';
            dr.components.push({
              id: 'comp-lower-' + Date.now(),
              productId: dr.product.id,
              name: 'بخش پایین',
              position: 'lower',
              componentRatio: 1,
              fabricType: 'کتان',
              purchaseUnit: 'متری',
              fabricWidthM: 1.5,
              rollWeightKg: null,
              rollLengthM: 150,
              patternLengthM: 4,
              piecesPerMarker: 4,
              layerMode: 1,
              manualPiecesPerRoll: null,
              fabricUnitPrice: 479000,
              procurementMode: 'buy_ready',
            });
          }
          store.notify();
        }
        break;
      }
      case 'opc-select-product':
        st.selectedProductId = el.value;
        st.ui.opcSelectedComponentId = null;
        store.notify();
        break;
      case 'opc-select-component':
        st.ui.opcSelectedComponentId = el.value;
        store.notify();
        break;
      case 'opc-update-mode': {
        var rId = el.getAttribute('data-routing-id');
        var r = db.routings.find(function (item) { return item.id === rId; });
        if (r) {
          store.updateRouting(Object.assign({}, r, { executionMode: el.value }));
        }
        break;
      }
      case 'opc-update-difficulty': {
        var rId2 = el.getAttribute('data-routing-id');
        var r2 = db.routings.find(function (item) { return item.id === rId2; });
        if (r2) {
          store.updateRouting(Object.assign({}, r2, { difficulty: el.value }));
        }
        break;
      }
      case 'gantt-group-by':
        st.ui.ganttGroupBy = el.value;
        store.notify();
        break;
      case 'gantt-dept-filter':
        st.ui.ganttDeptFilter = el.value;
        store.notify();
        break;
      case 'gantt-add-prod-change':
        st.ui.ganttAddProductId = el.value;
        st.ui.ganttAddComponentId = null;
        st.ui.ganttAddOperationId = null;
        store.notify();
        break;
      case 'gantt-add-comp-change':
        st.ui.ganttAddComponentId = el.value;
        st.ui.ganttAddOperationId = null;
        store.notify();
        break;
      case 'gantt-add-op-change':
        st.ui.ganttAddOperationId = el.value;
        store.notify();
        break;
      case 'new-order-prod-change':
        st.ui.newOrderProductId = el.value;
        store.notify();
        break;
      case 'gantt-edit-field': {
        var gtId = el.getAttribute('data-task-id');
        var gt = db.ganttTasks.find(function (t) { return t.id === gtId; });
        if (gt) {
          var copyGt = Object.assign({}, gt);
          var f = el.getAttribute('data-field');
          copyGt[f] = el.value || undefined;
          store.updateGanttTask(copyGt);
        }
        break;
      }
      case 'board-priority-filter':
        st.ui.boardPriorityFilter = el.value;
        store.notify();
        break;
      case 'kanban-change-status': {
        var ordId = el.getAttribute('data-order-id');
        var ord = db.productionOrders.find(function (o) { return o.id === ordId; });
        if (ord) {
          store.updateProductionOrder(Object.assign({}, ord, { status: el.value }));
          store.pushToast('success', 'وضعیت سفارش ' + ord.orderNumber + ' بروزرسانی شد.');
        }
        break;
      }
      case 'log-select-order':
        st.ui.selectedLogOrderId = el.value;
        store.notify();
        break;
      case 'pdca-stage-filter':
        st.ui.pdcaStageFilter = el.value;
        store.notify();
        break;
      case 'pdca-status-filter':
        st.ui.pdcaStatusFilter = el.value;
        store.notify();
        break;
      case 'pm-sort-by':
        st.ui.productSortBy = el.value;
        store.notify();
        break;
      case 'pm-comp-bool': {
        var drBool = MP._masterDraft;
        var bCompId = el.getAttribute('data-comp-id');
        var bField = el.getAttribute('data-field');
        if (drBool && drBool.components) {
          var bComp = drBool.components.find(function (c) { return c.id === bCompId; });
          if (bComp) {
            bComp[bField] = Boolean(el.checked);
            store.notify();
          }
        }
        break;
      }
      case 'mat-cat-filter':
        st.ui.materialCatFilter = el.value;
        store.notify();
        break;
      case 'plan-drawer-comp-select': {
        var psCompId = el.getAttribute('data-comp-id');
        var psField = el.getAttribute('data-field');
        var psComp = db.components.find(function (c) { return c.id === psCompId; });
        var psProd = psComp ? db.products.find(function (p) { return p.id === psComp.productId; }) : null;
        if (psComp && psProd) {
          var updatedPs = Object.assign({}, psComp);
          updatedPs[psField] = el.value;
          store.saveProductAndComponents(psProd, [updatedPs], null);
          MP._resetMasterDraft();
        }
        break;
      }
      case 'opc-update-str': {
        var rStrId = el.getAttribute('data-routing-id');
        var rStr = db.routings.find(function (item) { return item.id === rStrId; });
        if (rStr) {
          var copyStr = Object.assign({}, rStr);
          copyStr[el.getAttribute('data-field')] = el.value;
          store.updateRouting(copyStr);
        }
        break;
      }
      case 'opc-toggle-laser': {
        var rLId = el.getAttribute('data-routing-id');
        var rL = db.routings.find(function (item) { return item.id === rLId; });
        var tgtL = el.getAttribute('data-target');
        if (rL) {
          var curTargets = Array.isArray(rL.laserTargets) ? rL.laserTargets.slice() : ['سرزیپ'];
          var nextTargets = el.checked
            ? (curTargets.indexOf(tgtL) === -1 ? curTargets.concat([tgtL]) : curTargets)
            : curTargets.filter(function (x) { return x !== tgtL; });
          store.updateRouting(Object.assign({}, rL, { laserTargets: nextTargets }));
        }
        break;
      }
      case 'opc-update-workshop': {
        var rWId = el.getAttribute('data-routing-id');
        var rW = db.routings.find(function (item) { return item.id === rWId; });
        if (rW) {
          store.updateRouting(Object.assign({}, rW, { preferredWorkshopIds: el.value ? [el.value] : [] }));
        }
        break;
      }
      case 'gantt-status-filter':
        st.ui.ganttStatusFilter = el.value;
        store.notify();
        break;
      case 'gantt-reassign-resource': {
        var gtRId = el.getAttribute('data-task-id');
        var gtR = db.ganttTasks.find(function (t) { return t.id === gtRId; });
        var nextResId = el.value;
        if (gtR && nextResId) {
          var matchedRes = db.resources.find(function (r) { return r.id === nextResId; });
          var matchedWs = db.workshops.find(function (w) { return w.id === nextResId; });
          var nextDept = gtR.department;
          var nextName = gtR.resourceName;
          if (matchedRes) {
            nextDept = matchedRes.department;
            nextName = matchedRes.name;
          } else if (matchedWs) {
            nextName = matchedWs.name;
            nextDept = (matchedWs.capabilities || []).indexOf('sewing') !== -1 ? 'sewing_external' : 'services';
          }
          store.updateGanttTask(Object.assign({}, gtR, { resourceId: nextResId, resourceName: nextName, department: nextDept }));
          store.pushToast('success', 'منبع/کارگاه عملیات گانت تغییر یافت.');
        }
        break;
      }
      case 'board-resource-filter':
        st.ui.boardResourceFilter = el.value;
        store.notify();
        break;
      case 'board-status-filter':
        st.ui.boardStatusFilter = el.value;
        store.notify();
        break;
      case 'board-delayed-toggle':
        st.ui.boardDelayedOnly = Boolean(el.checked);
        store.notify();
        break;
      case 'dict-group-filter':
        st.ui.dictGroupFilter = el.value;
        store.notify();
        break;
      case 'import-json-file': {
        var file = el.files && el.files[0];
        if (!file) return;
        var reader = new FileReader();
        reader.onload = function () {
          var check = MP.validateImportedJson(String(reader.result || ''));
          if (!check.ok) {
            store.pushToast('error', check.error);
          } else {
            MP._resetMasterDraft();
            store.importDatabaseState(check.state);
          }
        };
        reader.readAsText(file);
        break;
      }
    }
  });

  // Form submissions
  rootEl.addEventListener('submit', function (ev) {
    ev.preventDefault();
    var form = ev.target;
    var fd = new FormData(form);
    var db = store.state.db;

    if (form.id === 'add-workshop-form') {
      var name = String(fd.get('name') || '').trim();
      if (!name) return;
      store.addWorkshop({
        name: name,
        location: String(fd.get('location') || 'تهران').trim(),
        capabilities: [String(fd.get('capability') || 'sewing')],
        leadTimeDays: Math.max(1, Number(fd.get('leadTimeDays')) || 5),
        monthlyCapacityPieces: Math.max(0, Number(fd.get('monthlyCapacityPieces')) || 12000),
      });
    } else if (form.id === 'gantt-add-form') {
      var maxDays = getActiveMaxDays();
      var prodId = String(fd.get('productId') || '');
      var compId = String(fd.get('componentId') || '');
      var opId = String(fd.get('operationId') || 'op-cutting');
      var resId = String(fd.get('resourceId') || '');
      var linkedOrderId = String(fd.get('orderId') || '');
      var depTaskId = String(fd.get('dependsOnTaskId') || '');

      var prod = db.products.find(function (p) { return p.id === prodId; });
      var opObj = db.operations.find(function (o) { return o.id === opId; });
      var resObj = db.resources.find(function (r) { return r.id === resId; });
      var wsObj = db.workshops.find(function (w) { return w.id === resId; });

      var dept = resObj
        ? resObj.department
        : wsObj
        ? ((wsObj.capabilities || []).indexOf('sewing') !== -1 ? 'sewing_external' : 'services')
        : 'cutting';
      var resName = resObj ? resObj.name : wsObj ? wsObj.name : 'منبع نامشخص';
      var startDay = Math.max(1, Math.min(maxDays, Number(fd.get('startDay')) || 1));
      var dur = Math.max(1, Math.min(maxDays + 1 - startDay, Number(fd.get('durationDays')) || 4));
      var qty = Math.max(1, Number(fd.get('plannedQuantity')) || 1000);

      store.addGanttTask({
        planItemId: '',
        orderId: linkedOrderId || undefined,
        dependsOnTaskId: depTaskId || undefined,
        productId: prodId,
        componentId: compId,
        operationId: opId,
        title: (opObj ? opObj.name : 'عملیات') + ' · ' + (prod ? prod.name : ''),
        resourceId: resId,
        resourceName: resName,
        department: dept,
        startDay: startDay,
        durationDays: dur,
        plannedQuantity: qty,
        priority: 1,
        status: 'planned',
      });
      store.state.ganttAddOpen = false;
      store.notify();
    } else if (form.id === 'new-order-form') {
      var pId = String(fd.get('productId') || '');
      var cId = String(fd.get('componentId') || '');
      var oId = String(fd.get('operationId') || 'op-cutting');
      var rIdOrd = String(fd.get('resourceId') || 'res-cutting');
      var opMatch = db.operations.find(function (o) { return o.id === oId; });
      var resMatch = db.resources.find(function (r) { return r.id === rIdOrd; });
      var wsMatch = db.workshops.find(function (w) { return w.id === rIdOrd; });

      store.addProductionOrder({
        orderNumber: String(fd.get('orderNumber') || '').trim(),
        productId: pId,
        componentId: cId,
        operationId: oId,
        operationName: opMatch ? opMatch.name : 'برش',
        operationCategory: opMatch ? opMatch.category : 'cutting',
        resourceId: rIdOrd,
        resourceOrWorkshopName: resMatch ? resMatch.name : wsMatch ? wsMatch.name : 'واحد برش داخلی (یل کیدز)',
        plannedQuantity: Math.max(1, Number(fd.get('plannedQuantity')) || 100),
        plannedStartDate: String(fd.get('plannedStartDate') || '1404/06/01').trim(),
        plannedFinishDate: String(fd.get('plannedFinishDate') || '1404/06/12').trim(),
        priority: Number(fd.get('priority')) || 2,
      });
      store.state.newOrderModalOpen = false;
      store.notify();
    } else if (form.id === 'production-log-form') {
      var editingExecId = String(fd.get('editingExecutionId') || '');
      var producedQty = Math.max(0, Number(fd.get('producedQty')) || 0);
      var rejectedQty = Math.max(0, Number(fd.get('rejectedQty')) || 0);
      var reworkQty = Math.max(0, Number(fd.get('reworkQty')) || 0);
      var downtimeMinutes = Math.max(0, Number(fd.get('downtimeMinutes')) || 0);
      var actualDurationHours = Math.max(0, Number(fd.get('actualDurationHours')) || 0);
      var weekIndex = Math.max(1, Math.min(4, Number(fd.get('weekIndex')) || 1));
      var executionDate = String(fd.get('executionDate') || '1404/06/15').trim();
      var verificationStatus = String(fd.get('verificationStatus') || 'verified');
      var allowOverrun = fd.get('allowOverrun') === 'on';
      var allowDuplicate = fd.get('allowDuplicate') === 'on';

      if (editingExecId) {
        store.updateProductionExecution(editingExecId, {
          weekIndex: weekIndex,
          executionDate: executionDate,
          producedQty: producedQty,
          rejectedQty: rejectedQty,
          reworkQty: reworkQty,
          downtimeMinutes: downtimeMinutes,
          actualDurationHours: actualDurationHours,
          verificationStatus: verificationStatus,
          operatorName: String(fd.get('operatorName') || ''),
          delayReason: String(fd.get('delayReason') || '').trim() || undefined,
          notes: String(fd.get('notes') || '').trim() || undefined,
        });
        store.state.editingExecutionId = null;
        store.notify();
        return;
      }

      var orderId = String(fd.get('orderId') || store.state.ui.selectedLogOrderId || '');
      var order = db.productionOrders.find(function (o) { return o.id === orderId; });
      if (!order) return;
      var remaining = Math.max(0, order.plannedQuantity - order.completedQuantity);
      if (!allowOverrun && producedQty > remaining) {
        store.pushToast('error', 'تعداد ثبت‌شده (' + producedQty + ') بیشتر از مانده سفارش (' + remaining + ') است. برای ثبت مازاد، تیک اجازه مازاد را بزنید.');
        return;
      }
      store.recordProductionExecution({
        orderId: orderId,
        weekIndex: weekIndex,
        executionDate: executionDate,
        producedQty: producedQty,
        rejectedQty: rejectedQty,
        reworkQty: reworkQty,
        downtimeMinutes: downtimeMinutes,
        actualDurationHours: actualDurationHours,
        verificationStatus: verificationStatus,
        allowDuplicate: allowDuplicate,
        operatorName: String(fd.get('operatorName') || ''),
        delayReason: String(fd.get('delayReason') || ''),
        notes: String(fd.get('notes') || ''),
      });
    } else if (form.id === 'add-material-form') {
      var matName = String(fd.get('name') || '').trim();
      if (!matName) return;
      var supStr = String(fd.get('suppliers') || '').trim();
      store.addMaterial({
        name: matName,
        category: String(fd.get('category') || 'accessory'),
        unit: String(fd.get('unit') || 'عدد').trim() || 'عدد',
        unitCost: Math.max(0, Number(fd.get('unitCost')) || 0),
        suppliers: supStr ? supStr.split(/[،,]/).map(function (s) { return s.trim(); }).filter(Boolean) : [],
      });
    } else if (form.id === 'order-detail-form') {
      var dOrdId = String(fd.get('orderId') || '');
      var dOrd = db.productionOrders.find(function (o) { return o.id === dOrdId; });
      if (!dOrd) return;
      store.updateProductionOrder(Object.assign({}, dOrd, {
        status: String(fd.get('status') || dOrd.status),
        resourceOrWorkshopName: String(fd.get('resourceOrWorkshopName') || dOrd.resourceOrWorkshopName).trim(),
        delayReason: String(fd.get('delayReason') || '').trim() || undefined,
        notes: String(fd.get('notes') || '').trim() || undefined,
      }));
      store.state.ui.boardDetailOrderId = null;
      store.pushToast('success', 'جزئیات سفارش تولید ' + dOrd.orderNumber + ' ذخیره شد.');
    } else if (form.id === 'pdca-form') {
      var existingId = String(fd.get('id') || '');
      var existing = db.correctiveActions.find(function (c) { return c.id === existingId; });
      store.saveCorrectiveAction(Object.assign({}, existing || {}, {
        id: existingId || ('pdca-' + Date.now()),
        title: String(fd.get('title') || '').trim(),
        pdcaStage: String(fd.get('pdcaStage') || 'check'),
        status: String(fd.get('status') || 'open'),
        relatedProductId: String(fd.get('relatedProductId') || '').trim() || undefined,
        relatedOperationName: String(fd.get('relatedOperationName') || '').trim() || undefined,
        detectedIssue: String(fd.get('detectedIssue') || '').trim(),
        deviationMagnitude: String(fd.get('deviationMagnitude') || '').trim() || undefined,
        rootCause: String(fd.get('rootCause') || '').trim(),
        targetGoal: String(fd.get('targetGoal') || '').trim() || undefined,
        actionPlan: String(fd.get('actionPlan') || '').trim() || undefined,
        owner: String(fd.get('owner') || 'سرپرست تولید').trim(),
        startDate: String(fd.get('startDate') || '1404/06/10').trim(),
        dueDate: String(fd.get('dueDate') || '1404/06/20').trim(),
        actualResult: String(fd.get('actualResult') || '').trim() || undefined,
        standardizationAction: String(fd.get('standardizationAction') || '').trim() || undefined,
        description: String(fd.get('description') || '').trim(),
        outcome: String(fd.get('status')) === 'verified' ? String(fd.get('description') || '') : undefined,
      }));
      store.state.pdcaModalOpen = false;
      store.state.editingPdcaId = null;
      store.notify();
    }
  });

  // HTML5 Drag and Drop for Kanban
  rootEl.addEventListener('dragstart', function (ev) {
    var card = ev.target.closest('[data-kanban-card]');
    if (!card) return;
    dragOrderId = card.getAttribute('data-kanban-card');
    if (ev.dataTransfer) {
      ev.dataTransfer.setData('text/plain', dragOrderId);
      ev.dataTransfer.effectAllowed = 'move';
    }
  });

  rootEl.addEventListener('dragover', function (ev) {
    if (ev.target.closest('[data-kanban-col]')) {
      ev.preventDefault();
    }
  });

  rootEl.addEventListener('drop', function (ev) {
    var col = ev.target.closest('[data-kanban-col]');
    if (!col || !dragOrderId) return;
    ev.preventDefault();
    var targetStatus = col.getAttribute('data-kanban-col');
    var ord = store.state.db.productionOrders.find(function (o) { return o.id === dragOrderId; });
    dragOrderId = null;
    if (ord && ord.status !== targetStatus) {
      store.updateProductionOrder(Object.assign({}, ord, { status: targetStatus }));
      store.pushToast('success', 'کارت به ستون جدید منتقل شد.');
    }
  });

  // Pointer drag/resize for Gantt bars (RTL coordinate direction, dynamic 31-day span)
  rootEl.addEventListener('pointerdown', function (ev) {
    var resizeHandle = ev.target.closest('[data-gantt-resize]');
    var bar = ev.target.closest('[data-gantt-bar]');
    if (!bar) return;

    var taskId = bar.getAttribute('data-gantt-bar');
    var task = store.state.db.ganttTasks.find(function (t) { return t.id === taskId; });
    var track = bar.closest('[data-gantt-track]');
    if (!task || !track) return;

    var maxDays = getActiveMaxDays();
    var trackRect = track.getBoundingClientRect();
    var startX = ev.clientX;
    var origStart = task.startDay;
    var origDur = task.durationDays;
    var isResize = Boolean(resizeHandle);
    var moved = false;

    function onMove(moveEv) {
      var dx = startX - moveEv.clientX; // RTL: moving left increases day index
      var dayDelta = Math.round((dx / trackRect.width) * maxDays);
      if (Math.abs(dx) > 4) moved = true;
      if (dayDelta === 0) return;
      if (isResize) {
        var newDur = Math.max(1, Math.min(maxDays + 1 - origStart, origDur + dayDelta));
        bar.style.width = ((newDur / maxDays) * 100) + '%';
      } else {
        var newStart = Math.max(1, Math.min(maxDays + 1 - origDur, origStart + dayDelta));
        bar.style.right = (((newStart - 1) / maxDays) * 100) + '%';
      }
    }

    function onUp(upEv) {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      if (!moved) {
        store.state.ganttSelectedTaskId = taskId;
        store.notify();
        return;
      }
      var dx = startX - upEv.clientX;
      var dayDelta = Math.round((dx / trackRect.width) * maxDays);
      if (dayDelta === 0) return;
      if (isResize) {
        var finalDur = Math.max(1, Math.min(maxDays + 1 - origStart, origDur + dayDelta));
        store.updateGanttTask(Object.assign({}, task, { durationDays: finalDur }));
      } else {
        var finalStart = Math.max(1, Math.min(maxDays + 1 - origDur, origStart + dayDelta));
        store.updateGanttTask(Object.assign({}, task, { startDay: finalStart }));
      }
      store.state.ganttSelectedTaskId = taskId;
      store.notify();
    }

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  });

  // Global keyboard shortcuts (Ctrl+K, Escape, Gantt bar ArrowLeft/ArrowRight)
  window.addEventListener('keydown', function (ev) {
    var st = store.state;
    if ((ev.ctrlKey || ev.metaKey) && (ev.key === 'k' || ev.key === 'K')) {
      ev.preventDefault();
      st.commandPaletteOpen = !st.commandPaletteOpen;
      st.ui.cmdQuery = '';
      store.notify();
      if (st.commandPaletteOpen) {
        setTimeout(function () {
          var inp = rootEl.querySelector('[data-focus-id="cmd-search"]');
          if (inp) inp.focus();
        }, 20);
      }
      return;
    }

    if (ev.key === 'Escape') {
      var changed = false;
      if (st.commandPaletteOpen) { st.commandPaletteOpen = false; changed = true; }
      if (st.dataModalOpen) { st.dataModalOpen = false; changed = true; }
      if (st.formulaModal) { st.formulaModal = null; changed = true; }
      if (st.ganttAddOpen) { st.ganttAddOpen = false; changed = true; }
      if (st.newOrderModalOpen) { st.newOrderModalOpen = false; changed = true; }
      if (st.pdcaModalOpen) { st.pdcaModalOpen = false; changed = true; }
      if (st.ui.planningDrawerPlanItemId) { st.ui.planningDrawerPlanItemId = null; changed = true; }
      if (st.ui.boardDetailOrderId) { st.ui.boardDetailOrderId = null; changed = true; }
      if (changed) store.notify();
      return;
    }

    var focusedBar = document.activeElement && document.activeElement.getAttribute && document.activeElement.getAttribute('data-gantt-bar');
    if (focusedBar && (ev.key === 'ArrowLeft' || ev.key === 'ArrowRight')) {
      ev.preventDefault();
      var gt = st.db.ganttTasks.find(function (t) { return t.id === focusedBar; });
      if (gt) {
        var maxDays = getActiveMaxDays();
        var step = ev.key === 'ArrowLeft' ? 1 : -1;
        var nextDay = Math.max(1, Math.min(maxDays + 1 - gt.durationDays, gt.startDay + step));
        store.updateGanttTask(Object.assign({}, gt, { startDay: nextDay }));
        st.ganttSelectedTaskId = focusedBar;
        store.notify();
      }
    }
  });

  store.subscribe(render);
  store.initStore();
})(typeof window !== 'undefined' ? window : globalThis);
