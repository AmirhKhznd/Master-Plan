(function (root) {
  'use strict';

  var MP = (root.MP = root.MP || {});

  var state = {
    db: null,
    isHydrated: false,
    saveStatus: 'saved',
    lastSaveError: null,
    activeWorkspace: 'planning',
    activePlanningTab: 'grid',
    activeMasterTab: 'products',
    activeOperationsTab: 'board',
    selectedProductId: 'prod-1',
    selectedComponentId: null,
    history: [],
    toasts: [],
    formulaModal: null,
    dataModalOpen: false,
    dataModalTab: 'backup',
    commandPaletteOpen: false,
    mobileSidebarOpen: false,
    ganttAddOpen: false,
    ganttSelectedTaskId: null,
    newOrderModalOpen: false,
    pdcaModalOpen: false,
    editingPdcaId: null,
    editingExecutionId: null,
    calculationMap: new Map(),
    ui: {
      gridSearch: '',
      gridGroupFilter: 'all',
      gridSortBy: 'row',
      gridSortAsc: true,
      gridVisibleGroups: {
        mr_fabric: true,
        ms_schedule: true,
        cr_capacity: true,
        exec_actuals: true,
      },
      planningDrawerPlanItemId: null,
      scenarioNewName: '',
      scenarioSnapshotTitle: '',
      scenarioEditingId: null,
      scenarioTempName: '',
      productSearch: '',
      productGroupFilter: 'all',
      productSortBy: 'row',
      showArchivedProducts: false,
      checkedProductIds: [],
      activeComponentTab: 'primary',
      opcSelectedComponentId: null,
      materialSearch: '',
      materialCatFilter: 'all',
      ganttGroupBy: 'resource',
      ganttDeptFilter: 'all',
      ganttStatusFilter: 'all',
      ganttZoom: 'normal',
      boardSearch: '',
      boardPriorityFilter: 'all',
      boardResourceFilter: 'all',
      boardStatusFilter: 'all',
      boardDelayedOnly: false,
      boardDetailOrderId: null,
      selectedLogOrderId: null,
      pdcaStageFilter: 'all',
      pdcaStatusFilter: 'all',
      dictGroupFilter: 'all',
      dictSearch: '',
      cmdQuery: '',
      resetConfirmPending: false,
      showDemoInOps: true,
    },
  };

  var listeners = [];

  function subscribe(fn) {
    listeners.push(fn);
    return function () {
      listeners = listeners.filter(function (l) { return l !== fn; });
    };
  }

  function notify() {
    for (var i = 0; i < listeners.length; i++) {
      listeners[i](state);
    }
  }

  function recomputeCalculations() {
    var map = new Map();
    if (!state.db) return;
    for (var i = 0; i < state.db.scenarios.length; i++) {
      var sc = state.db.scenarios[i];
      map.set(sc.id, MP.calculateScenarioPlan(state.db, sc.id));
    }
    state.calculationMap = map;
  }

  function getActiveScenarioId() {
    if (!state.db) return 'scenario-1';
    var exists = state.db.scenarios.some(function (s) { return s.id === state.db.preferences.activeScenarioId; });
    return exists ? state.db.preferences.activeScenarioId : 'scenario-1';
  }

  function getActivePeriod() {
    if (!state.db) return null;
    var pId = (state.db.preferences && state.db.preferences.activePeriodId) || 'period-shahrivar';
    return state.db.periods.find(function (p) { return p.id === pId; }) || state.db.periods[0];
  }

  function getActiveCalculations() {
    var id = getActiveScenarioId();
    return state.calculationMap.get(id) || Array.from(state.calculationMap.values())[0];
  }

  function applyTheme(theme) {
    if (typeof document === 'undefined') return;
    var rootEl = document.documentElement;
    if (theme === 'dark') {
      rootEl.classList.add('dark');
    } else {
      rootEl.classList.remove('dark');
    }
  }

  function pushToast(type, message) {
    var id = 'toast-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6);
    state.toasts = state.toasts.concat([{ id: id, type: type, message: message }]);
    notify();
    var timer = setTimeout(function () {
      dismissToast(id);
    }, 4500);
    if (timer && typeof timer.unref === 'function') timer.unref();
  }

  function dismissToast(id) {
    state.toasts = state.toasts.filter(function (t) { return t.id !== id; });
    notify();
  }

  // Recomputes Orders & Gantt task actuals strictly from execution logs (Single Source of Truth)
  function recomputeOperationalProgressFromExecutions(db) {
    if (!db) return db;
    var execs = Array.isArray(db.executions) ? db.executions : [];
    var orderStats = new Map();

    for (var i = 0; i < execs.length; i++) {
      var ex = execs[i];
      if (!ex.orderId) continue;
      var bucket = orderStats.get(ex.orderId) || { produced: 0, rejected: 0, rework: 0, dates: [] };
      bucket.produced += Number(ex.producedQty || 0);
      bucket.rejected += Number(ex.rejectedQty || 0);
      bucket.rework += Number(ex.reworkQty || 0);
      if (ex.executionDate) bucket.dates.push(ex.executionDate);
      orderStats.set(ex.orderId, bucket);
    }

    var nextOrders = (db.productionOrders || []).map(function (o) {
      var st = orderStats.get(o.id);
      if (!st) {
        if (o.completedQuantity === 0 && o.rejectedQuantity === 0) return o;
        return Object.assign({}, o, {
          completedQuantity: 0,
          rejectedQuantity: 0,
          reworkQuantity: 0,
          actualStartDate: undefined,
          actualFinishDate: undefined,
          status: o.status === 'completed' || o.status === 'in_progress' ? 'ready' : o.status,
        });
      }
      var nextStatus = o.status;
      if (o.status !== 'blocked' && o.status !== 'waiting') {
        if (st.produced >= o.plannedQuantity) nextStatus = 'completed';
        else if (st.produced > 0) nextStatus = 'in_progress';
      }
      st.dates.sort();
      return Object.assign({}, o, {
        completedQuantity: st.produced,
        rejectedQuantity: st.rejected,
        reworkQuantity: st.rework,
        actualStartDate: st.dates[0] || o.actualStartDate || '1404/06/01',
        actualFinishDate: nextStatus === 'completed' ? (st.dates[st.dates.length - 1] || o.actualFinishDate || '1404/06/10') : undefined,
        status: nextStatus,
      });
    });

    var orderById = new Map(nextOrders.map(function (o) { return [o.id, o]; }));
    var nextTasks = (db.ganttTasks || []).map(function (t) {
      var linkedOrder = t.orderId ? orderById.get(t.orderId) : null;
      if (!linkedOrder) {
        linkedOrder = nextOrders.find(function (o) {
          return o.productId === t.productId &&
            o.componentId === t.componentId &&
            (o.operationId === t.operationId || o.operationName === (t.operationId === 'op-cutting' ? 'برش' : t.operationId === 'op-sewing' ? 'دوخت' : 'اتو'));
        });
      }
      if (!linkedOrder) return t;
      var tStatus = t.status;
      if (linkedOrder.completedQuantity >= t.plannedQuantity) tStatus = 'completed';
      else if (linkedOrder.completedQuantity > 0) tStatus = 'in_progress';
      else if (linkedOrder.completedQuantity === 0 && (tStatus === 'completed' || tStatus === 'in_progress')) tStatus = 'ready';
      return Object.assign({}, t, {
        orderId: linkedOrder.id,
        actualQuantity: linkedOrder.completedQuantity,
        status: tStatus,
      });
    });

    return Object.assign({}, db, {
      productionOrders: nextOrders,
      ganttTasks: nextTasks,
    });
  }

  // Propagates Scenario 1 -> Scenario 2 (when scenarioMode === 'derived_plus_5')
  function syncDerivedScenariosInDb(db) {
    if (!db) return db;
    var derivedScenarios = (db.scenarios || []).filter(function (s) {
      return s.scenarioMode === 'derived_plus_5' && s.baseScenarioId;
    });
    if (derivedScenarios.length === 0) return db;

    var nextPlanItems = (db.planItems || []).slice();
    for (var i = 0; i < derivedScenarios.length; i++) {
      var sc = derivedScenarios[i];
      var offset = Number(sc.packDeltaOffset != null ? sc.packDeltaOffset : 5);
      var baseMap = new Map();
      nextPlanItems.forEach(function (pi) {
        if (pi.scenarioId === sc.baseScenarioId && pi.isActive !== false) {
          baseMap.set(pi.componentId, pi);
        }
      });
      nextPlanItems = nextPlanItems.map(function (pi) {
        if (pi.scenarioId !== sc.id) return pi;
        var baseItem = baseMap.get(pi.componentId);
        if (!baseItem) return pi;
        return Object.assign({}, pi, { plannedPacks: Math.max(0, Number(baseItem.plannedPacks || 0) + offset) });
      });
    }
    return Object.assign({}, db, { planItems: nextPlanItems });
  }

  function mutateDb(mutator, options) {
    if (!state.db) return Promise.resolve({ ok: false });
    var opts = options || {};
    var prevDb = JSON.parse(JSON.stringify(state.db));
    var nextDb = mutator(state.db);
    if (!nextDb) return Promise.resolve({ ok: false });

    nextDb = syncDerivedScenariosInDb(nextDb);
    nextDb = recomputeOperationalProgressFromExecutions(nextDb);

    if (opts.recordHistory !== false) {
      state.history = state.history.slice(-24).concat([prevDb]);
    }
    state.db = nextDb;
    state.saveStatus = 'saving';
    state.lastSaveError = null;
    recomputeCalculations();
    notify();

    return MP.saveAppState(nextDb).then(function (res) {
      if (res && res.ok) {
        state.saveStatus = 'saved';
        if (res.revision) state.db.revision = res.revision;
        if (opts.toast) pushToast('success', opts.toast);
      } else {
        state.saveStatus = 'error';
        state.lastSaveError = (res && res.error) || 'ذخیره‌سازی با خطا مواجه شد.';
        pushToast('error', 'خطا در ذخیره‌سازی پایدار اطلاعات در مرورگر.');
      }
      notify();
      return res;
    });
  }

  function undo() {
    if (state.history.length === 0) return;
    var previous = state.history[state.history.length - 1];
    state.history = state.history.slice(0, -1);
    state.db = previous;
    recomputeCalculations();
    applyTheme(previous.preferences.theme);
    MP.saveAppState(previous);
    pushToast('info', 'آخرین تغییر بازگردانی شد (Undo).');
    notify();
  }

  function initStore() {
    return MP.loadAppState().then(function (loaded) {
      var synced = syncDerivedScenariosInDb(loaded);
      synced = recomputeOperationalProgressFromExecutions(synced);
      state.db = synced;
      state.isHydrated = true;
      applyTheme(synced.preferences.theme);
      recomputeCalculations();
      notify();
    });
  }

  function setWorkspace(ws) {
    state.activeWorkspace = ws;
    state.mobileSidebarOpen = false;
    notify();
  }

  function setPlanningTab(tab) {
    state.activePlanningTab = tab;
    notify();
  }

  function setMasterTab(tab) {
    state.activeMasterTab = tab;
    notify();
  }

  function setOperationsTab(tab) {
    state.activeOperationsTab = tab;
    notify();
  }

  function toggleTheme() {
    if (!state.db) return;
    var nextTheme = state.db.preferences.theme === 'dark' ? 'light' : 'dark';
    applyTheme(nextTheme);
    mutateDb(
      function (db) {
        return Object.assign({}, db, {
          preferences: Object.assign({}, db.preferences, { theme: nextTheme }),
        });
      },
      { recordHistory: false }
    );
  }

  function toggleWasteAllowance() {
    mutateDb(function (db) {
      return Object.assign({}, db, {
        preferences: Object.assign({}, db.preferences, {
          applyWasteAllowance: !db.preferences.applyWasteAllowance,
        }),
      });
    });
  }

  function toggleSuggestedCrAssumptions() {
    if (!state.db) return;
    var nextFlag = !state.db.preferences.includeSuggestedCrAssumptions;
    mutateDb(
      function (db) {
        return Object.assign({}, db, {
          preferences: Object.assign({}, db.preferences, {
            includeSuggestedCrAssumptions: nextFlag,
          }),
        });
      },
      {
        toast: nextFlag
          ? 'فرضیات پیشنهادی CR با برچسب واضح «فرضی/نیازمند تایید» فعال شد.'
          : 'محاسبه CR به مقادیر تاییدشده و مرجع اکسل (EU184 = 5.17) بازگردانده شد.',
      }
    );
  }

  function toggleShowDemoOperationalData() {
    if (!state.db) return;
    var next = state.db.preferences.showDemoOperationalData === false;
    mutateDb(
      function (db) {
        return Object.assign({}, db, {
          preferences: Object.assign({}, db.preferences, { showDemoOperationalData: next }),
        });
      },
      { toast: next ? 'نمایش داده‌های نمونه در عملیات فعال شد.' : 'داده‌های نمونه از گزارش عملیات و CJ پنهان شد.' }
    );
  }

  function clearDemoOperationalData() {
    mutateDb(
      function (db) {
        return Object.assign({}, db, {
          productionOrders: (db.productionOrders || []).filter(function (o) { return !o.isDemo; }),
          ganttTasks: (db.ganttTasks || []).filter(function (t) { return !t.isDemo; }),
          executions: (db.executions || []).filter(function (e) { return !e.isDemo; }),
          correctiveActions: (db.correctiveActions || []).filter(function (c) { return !c.isDemo; }),
        });
      },
      { toast: 'تمام داده‌های نمونه کارگاهی، گانت و PDCA پاک‌سازی شدند (داده‌های واقعی شما حفظ شد).' }
    );
  }

  function setActiveScenarioId(scenarioId) {
    mutateDb(
      function (db) {
        return Object.assign({}, db, {
          preferences: Object.assign({}, db.preferences, { activeScenarioId: scenarioId }),
        });
      },
      { recordHistory: false }
    );
  }

  function setScenarioMode(scenarioId, mode) {
    mutateDb(
      function (db) {
        var nextScenarios = db.scenarios.map(function (s) {
          if (s.id !== scenarioId) return s;
          return Object.assign({}, s, {
            scenarioMode: mode === 'derived_plus_5' ? 'derived_plus_5' : 'independent',
            baseScenarioId: mode === 'derived_plus_5' ? (s.baseScenarioId || 'scenario-1') : null,
            packDeltaOffset: mode === 'derived_plus_5' ? 5 : 0,
          });
        });
        return Object.assign({}, db, { scenarios: nextScenarios });
      },
      {
        toast:
          mode === 'derived_plus_5'
            ? 'سناریو به حالت مشتق‌شده (O = N + 5) متصل شد.'
            : 'سناریو به حالت مستقل (بدون همگام‌سازی خودکار از سناریو ۱) تغییر یافت.',
      }
    );
  }

  // Enforces product-level pack coupling across all components of split sets!
  function updatePlanItem(updated, toastMsg) {
    mutateDb(
      function (db) {
        var existing = db.planItems.find(function (pi) { return pi.id === updated.id; });
        var packsChanged = existing && Number(existing.plannedPacks) !== Number(updated.plannedPacks);
        var targetScId = updated.scenarioId;
        var targetProdId = updated.productId;

        var targetSc = db.scenarios.find(function (s) { return s.id === targetScId; });
        var extraNote = '';
        if (packsChanged && targetSc && targetSc.scenarioMode === 'derived_plus_5') {
          extraNote = ' (سناریو ۲ مستقل شد)';
        }

        var nextScenarios = db.scenarios.map(function (s) {
          if (packsChanged && s.id === targetScId && s.scenarioMode === 'derived_plus_5') {
            return Object.assign({}, s, { scenarioMode: 'independent', baseScenarioId: null });
          }
          return s;
        });

        var nextPlanItems = db.planItems.map(function (pi) {
          if (pi.id === updated.id) return updated;
          // Product-level pack coupling for split sets: changing packs updates sibling components of same product & scenario
          if (packsChanged && pi.scenarioId === targetScId && pi.productId === targetProdId) {
            return Object.assign({}, pi, { plannedPacks: updated.plannedPacks });
          }
          return pi;
        });

        return Object.assign({}, db, { scenarios: nextScenarios, planItems: nextPlanItems });
      },
      { toast: toastMsg }
    );
  }

  function distributeAllUnallocated(method, forceAll) {
    var activeId = getActiveScenarioId();
    var chosenMethod = method || (state.db && state.db.preferences && state.db.preferences.weeklyAllocationMethod) || 'priority_capacity_balanced';
    mutateDb(
      function (db) {
        var res = MP.allocateMonthlyToWeeks(db, activeId, chosenMethod);
        var nextPlanItems = db.planItems.map(function (pi) {
          if (pi.scenarioId !== activeId) return pi;
          var sumW = (pi.weeklyAllocation.week1 || 0) + (pi.weeklyAllocation.week2 || 0) + (pi.weeklyAllocation.week3 || 0) + (pi.weeklyAllocation.week4 || 0);
          if (!forceAll && sumW > 0) return pi;
          var nextW = res.allocationsByPlanId.get(pi.id);
          if (!nextW) return pi;
          return Object.assign({}, pi, { weeklyAllocation: nextW, allocationMethod: chosenMethod });
        });
        return Object.assign({}, db, {
          preferences: Object.assign({}, db.preferences, { weeklyAllocationMethod: chosenMethod }),
          planItems: nextPlanItems,
        });
      },
      {
        toast:
          (chosenMethod === 'priority_capacity_balanced' ? 'توزیع اولویت‌محور و مبتنی بر ظرفیت باقی‌مانده' : 'توزیع مساوی ۴ هفته‌ای') +
          (forceAll ? ' برای تمام ردیف‌ها اعمال شد.' : ' برای ردیف‌های تخصیص‌نشده اعمال شد.'),
      }
    );
  }

  function duplicateScenario(sourceScenarioId, newName) {
    mutateDb(
      function (db) {
        var newId = 'scenario-' + Date.now();
        var src = db.scenarios.find(function (s) { return s.id === sourceScenarioId; });
        var clonedScenario = {
          id: newId,
          key: 'custom_' + Date.now(),
          name: newName,
          description: 'کپی از ' + ((src && src.name) || sourceScenarioId),
          scenarioMode: 'independent',
          baseScenarioId: null,
          packDeltaOffset: 0,
          isBaseline: false,
          createdAt: new Date().toISOString(),
          snapshots: [],
        };
        var clonedItems = db.planItems
          .filter(function (pi) { return pi.scenarioId === sourceScenarioId; })
          .map(function (pi) {
            return Object.assign({}, pi, {
              id: 'plan-' + newId + '-' + pi.componentId + '-' + Math.random().toString(36).slice(2, 6),
              scenarioId: newId,
              weeklyAllocation: Object.assign({}, pi.weeklyAllocation),
            });
          });
        return Object.assign({}, db, {
          scenarios: db.scenarios.concat([clonedScenario]),
          planItems: db.planItems.concat(clonedItems),
          preferences: Object.assign({}, db.preferences, { activeScenarioId: newId }),
        });
      },
      { toast: 'سناریوی جدید "' + newName + '" ایجاد و فعال شد.' }
    );
  }

  function renameScenario(scenarioId, newName) {
    mutateDb(
      function (db) {
        return Object.assign({}, db, {
          scenarios: db.scenarios.map(function (s) {
            return s.id === scenarioId ? Object.assign({}, s, { name: newName }) : s;
          }),
        });
      },
      { toast: 'نام سناریو به "' + newName + '" تغییر یافت.' }
    );
  }

  function saveScenarioSnapshot(scenarioId, title) {
    var calc = state.calculationMap.get(scenarioId);
    if (!calc) return;
    mutateDb(
      function (db) {
        var snap = {
          id: 'snap-' + Date.now(),
          name: title,
          timestamp: new Date().toISOString(),
          totalPlannedPieces: calc.summary.totalPlannedPieces,
          totalAchievablePieces: calc.summary.totalAchievablePieces,
          totalFabricCost: calc.summary.fabricBreakdown.totalFabricWithRibbing,
          totalMaterialCost: calc.summary.grandTotalMaterialsCost,
        };
        return Object.assign({}, db, {
          scenarios: db.scenarios.map(function (s) {
            return s.id === scenarioId
              ? Object.assign({}, s, { snapshots: (s.snapshots || []).concat([snap]) })
              : s;
          }),
        });
      },
      { toast: 'اسنپ‌شات "' + title + '" ثبت شد.' }
    );
  }

  function resetScenarioToSeed(scenarioId) {
    var seed = MP.createSeedDatabaseState();
    var target = seed.planItems.filter(function (pi) { return pi.scenarioId === scenarioId; });
    if (target.length === 0) return;
    mutateDb(
      function (db) {
        var kept = db.planItems.filter(function (pi) { return pi.scenarioId !== scenarioId; });
        var seedSc = seed.scenarios.find(function (s) { return s.id === scenarioId; });
        var nextScenarios = db.scenarios.map(function (s) {
          return s.id === scenarioId && seedSc ? Object.assign({}, s, { scenarioMode: seedSc.scenarioMode, baseScenarioId: seedSc.baseScenarioId, packDeltaOffset: seedSc.packDeltaOffset }) : s;
        });
        return Object.assign({}, db, { scenarios: nextScenarios, planItems: kept.concat(target) });
      },
      { toast: 'مقادیر سناریو به نسخه پایه اکسل بازگردانی شد.' }
    );
  }

  function addNewProduct() {
    mutateDb(
      function (db) {
        var maxRow = db.products.reduce(function (m, p) { return Math.max(m, p.rowIndex); }, 0);
        var prodId = 'prod-custom-' + Date.now();
        var compId = 'comp-custom-' + Date.now();
        var newProd = {
          id: prodId,
          rowIndex: maxRow + 1,
          group: 'پسرانه',
          subGroup: 'سفارشی',
          name: 'مدل جدید #' + (maxRow + 1),
          productType: 'تک',
          piecesPerProduct: 1,
          modelCount: 1,
          sizeCount: 4,
          sizeNames: ['سایز ۱', 'سایز ۲', 'سایز ۳', 'سایز ۴'],
          colorCount: 4,
          colorNames: ['رنگ ۱', 'رنگ ۲', 'رنگ ۳', 'رنگ ۴'],
          hasSplitPattern: false,
          archived: false,
          sourceWorksheet: 'User Created',
        };
        var newComp = {
          id: compId,
          productId: prodId,
          name: 'قطعه اصلی',
          position: 'single',
          componentRatio: 1,
          fabricType: 'دورس دونخ',
          purchaseUnit: 'کیلو',
          fabricWidthM: 1.1,
          rollWeightKg: 19,
          rollLengthM: 36,
          patternLengthM: 3.5,
          piecesPerMarker: 4,
          layerMode: 2,
          manualPiecesPerRoll: null,
          fabricUnitPrice: 1750000,
          procurementMode: 'buy_ready',
        };
        var newRoutings = [
          { id: 'rte-' + prodId + '-cut', productId: prodId, componentId: compId, sequence: 1, operationId: 'op-cutting', operationName: 'برش', category: 'cutting', executionMode: 'internal', resourceId: 'res-cutting', preferredWorkshopIds: [], difficulty: 'متوسط', piecesPerHour: 300, standardUnit: 'قطعه/ساعت', leadTimeDays: 2, costPerPiece: 0, dataSource: 'user_defined', approved: true },
          { id: 'rte-' + prodId + '-sew', productId: prodId, componentId: compId, sequence: 2, operationId: 'op-sewing', operationName: 'دوخت', category: 'sewing', executionMode: 'internal', resourceId: 'res-sewing-internal', preferredWorkshopIds: [], difficulty: 'متوسط', stitchLinesPerPiece: 23, standardUnit: 'خط دوخت/قطعه', leadTimeDays: 4, costPerPiece: 0, dataSource: 'user_defined', approved: true },
          { id: 'rte-' + prodId + '-irn', productId: prodId, componentId: compId, sequence: 3, operationId: 'op-ironing', operationName: 'اتو و بسته‌بندی', category: 'ironing', executionMode: 'internal', resourceId: 'res-ironing', preferredWorkshopIds: [], difficulty: 'آسان', piecesPerHour: 450, standardUnit: 'قطعه/ساعت', leadTimeDays: 2, costPerPiece: 0, dataSource: 'user_defined', approved: true },
        ];
        var newPlanItems = db.scenarios.map(function (sc) {
          return {
            id: 'plan-' + sc.id + '-' + compId,
            periodId: (db.preferences && db.preferences.activePeriodId) || 'period-shahrivar',
            scenarioId: sc.id,
            productId: prodId,
            componentId: compId,
            plannedPacks: sc.scenarioMode === 'derived_plus_5' ? 25 : 20,
            priority: 2,
            weeklyAllocation: { week1: 0, week2: 0, week3: 0, week4: 0 },
            allocationMethod: 'unallocated',
            isActive: true,
          };
        });
        state.selectedProductId = prodId;
        state.selectedComponentId = compId;
        return Object.assign({}, db, {
          products: [newProd].concat(db.products),
          components: db.components.concat([newComp]),
          routings: db.routings.concat(newRoutings),
          planItems: db.planItems.concat(newPlanItems),
        });
      },
      { toast: 'محصول جدید به کاتالوگ و تمامی سناریوها اضافه شد.' }
    );
  }

  function saveProductAndComponents(updatedProduct, updatedComponents, updatedBomItems) {
    mutateDb(
      function (db) {
        var upCompIds = new Set(updatedComponents.map(function (c) { return c.id; }));
        var existingCompIds = new Set(db.components.map(function (c) { return c.id; }));
        var keptComps = db.components.filter(function (c) { return c.productId !== updatedProduct.id || upCompIds.has(c.id); });
        var nextComps = keptComps.map(function (c) {
          var m = updatedComponents.find(function (uc) { return uc.id === c.id; });
          return m || c;
        });

        var addedComps = updatedComponents.filter(function (uc) { return !existingCompIds.has(uc.id); });
        var extraPlans = [];
        var extraRoutings = [];
        var basePacksBySc = new Map();
        db.planItems.forEach(function (pi) {
          if (pi.productId === updatedProduct.id) basePacksBySc.set(pi.scenarioId, pi.plannedPacks);
        });

        addedComps.forEach(function (nc) {
          nextComps.push(nc);
          db.scenarios.forEach(function (sc) {
            extraPlans.push({
              id: 'plan-' + sc.id + '-' + nc.id,
              periodId: (db.preferences && db.preferences.activePeriodId) || 'period-shahrivar',
              scenarioId: sc.id,
              productId: updatedProduct.id,
              componentId: nc.id,
              plannedPacks: basePacksBySc.get(sc.id) || 50,
              priority: 2,
              weeklyAllocation: { week1: 0, week2: 0, week3: 0, week4: 0 },
              allocationMethod: 'unallocated',
              isActive: true,
            });
          });
          extraRoutings.push({
            id: 'rte-' + nc.id + '-cut',
            productId: updatedProduct.id,
            componentId: nc.id,
            sequence: 1,
            operationId: 'op-cutting',
            operationName: 'برش',
            category: 'cutting',
            executionMode: 'internal',
            resourceId: 'res-cutting',
            preferredWorkshopIds: [],
            difficulty: 'متوسط',
            piecesPerHour: 300,
            standardUnit: 'قطعه/ساعت',
            leadTimeDays: 2,
            costPerPiece: 0,
            dataSource: 'user_defined',
            approved: true,
          });
        });

        var nextBom = db.bomItems;
        if (updatedBomItems) {
          var otherBom = db.bomItems.filter(function (b) { return b.productId !== updatedProduct.id; });
          nextBom = otherBom.concat(updatedBomItems);
        }

        return Object.assign({}, db, {
          products: db.products.map(function (p) { return p.id === updatedProduct.id ? updatedProduct : p; }),
          components: nextComps,
          bomItems: nextBom,
          routings: db.routings.concat(extraRoutings),
          planItems: db.planItems.concat(extraPlans),
        });
      },
      { toast: 'مشخصات "' + updatedProduct.name + '" ذخیره و در موتور محاسبات اعمال شد.' }
    );
  }

  function duplicateProduct(productId) {
    mutateDb(
      function (db) {
        var src = db.products.find(function (p) { return p.id === productId; });
        if (!src) return db;
        var maxRow = db.products.reduce(function (m, p) { return Math.max(m, p.rowIndex); }, 0);
        var newProdId = 'prod-dup-' + Date.now();
        var newProd = Object.assign({}, src, {
          id: newProdId,
          rowIndex: maxRow + 1,
          name: src.name + ' (کپی)',
          archived: false,
        });
        var srcComps = db.components.filter(function (c) { return c.productId === productId; });
        var compIdMap = new Map();
        var newComps = srcComps.map(function (c, idx) {
          var ncid = 'comp-dup-' + Date.now() + '-' + idx;
          compIdMap.set(c.id, ncid);
          return Object.assign({}, c, { id: ncid, productId: newProdId });
        });
        var newRoutings = db.routings
          .filter(function (r) { return r.productId === productId; })
          .map(function (r, idx) {
            return Object.assign({}, r, {
              id: 'rte-dup-' + Date.now() + '-' + idx,
              productId: newProdId,
              componentId: compIdMap.get(r.componentId) || newComps[0].id,
            });
          });
        var newBoms = db.bomItems
          .filter(function (b) { return b.productId === productId; })
          .map(function (b, idx) {
            return Object.assign({}, b, {
              id: 'bom-dup-' + Date.now() + '-' + idx,
              productId: newProdId,
              componentId: compIdMap.get(b.componentId) || newComps[0].id,
            });
          });
        var newPlans = [];
        db.scenarios.forEach(function (sc) {
          newComps.forEach(function (nc) {
            newPlans.push({
              id: 'plan-' + sc.id + '-' + nc.id,
              periodId: (db.preferences && db.preferences.activePeriodId) || 'period-shahrivar',
              scenarioId: sc.id,
              productId: newProdId,
              componentId: nc.id,
              plannedPacks: sc.scenarioMode === 'derived_plus_5' ? 55 : 50,
              priority: 2,
              weeklyAllocation: { week1: 0, week2: 0, week3: 0, week4: 0 },
              allocationMethod: 'unallocated',
              isActive: true,
            });
          });
        });
        state.selectedProductId = newProdId;
        return Object.assign({}, db, {
          products: [newProd].concat(db.products),
          components: db.components.concat(newComps),
          routings: db.routings.concat(newRoutings),
          bomItems: db.bomItems.concat(newBoms),
          planItems: db.planItems.concat(newPlans),
        });
      },
      { toast: 'محصول با تمام اجزا، BOM و مسیر تولید کپی شد.' }
    );
  }

  function toggleArchiveProduct(productId) {
    mutateDb(
      function (db) {
        return Object.assign({}, db, {
          products: db.products.map(function (p) {
            return p.id === productId ? Object.assign({}, p, { archived: !p.archived }) : p;
          }),
        });
      },
      { toast: 'وضعیت آرشیو محصول بروزرسانی شد.' }
    );
  }

  function bulkArchiveProducts(productIds, archiveFlag) {
    if (!productIds || productIds.length === 0) return;
    var set = new Set(productIds);
    mutateDb(
      function (db) {
        state.ui.checkedProductIds = [];
        return Object.assign({}, db, {
          products: db.products.map(function (p) {
            return set.has(p.id) ? Object.assign({}, p, { archived: archiveFlag }) : p;
          }),
        });
      },
      { toast: productIds.length + ' محصول ' + (archiveFlag ? 'آرشیو شدند.' : 'از آرشیو خارج شدند.') }
    );
  }

  function updateMaterial(updatedMat) {
    mutateDb(
      function (db) {
        return Object.assign({}, db, {
          materials: db.materials.map(function (m) { return m.id === updatedMat.id ? updatedMat : m; }),
        });
      },
      { toast: 'قیمت/تامین‌کننده "' + updatedMat.name + '" ذخیره و در محاسبات به‌روز شد.' }
    );
  }

  function addMaterial(newMat) {
    mutateDb(
      function (db) {
        var mat = Object.assign({}, newMat, {
          id: 'mat-custom-' + Date.now(),
          code: 'MAT-' + (db.materials.length + 1),
        });
        return Object.assign({}, db, {
          materials: db.materials.concat([mat]),
        });
      },
      { toast: 'ماده اولیه / ملزومات جدید "' + newMat.name + '" اضافه شد.' }
    );
  }

  function addRoutingOperation(productId, componentId, operationId) {
    if (!componentId) {
      pushToast('error', 'ابتدا جزء محصول (Component) را برای مسیر تولید مشخص کنید.');
      return;
    }
    mutateDb(
      function (db) {
        var op = db.operations.find(function (o) { return o.id === operationId; });
        if (!op) return db;
        var existing = db.routings.filter(function (r) {
          return r.productId === productId && r.componentId === componentId;
        });
        var maxSeq = existing.reduce(function (m, r) { return Math.max(m, r.sequence); }, 0);
        var nextRouting = {
          id: 'rte-' + Date.now() + '-' + Math.random().toString(36).slice(2, 5),
          productId: productId,
          componentId: componentId,
          sequence: maxSeq + 1,
          operationId: op.id,
          operationName: op.name,
          category: op.category,
          executionMode: op.isInternalCapable && !op.isExternalCapable ? 'internal' : 'external',
          resourceId: op.category === 'cutting' ? 'res-cutting' : op.category === 'sewing' ? 'res-sewing-internal' : op.category === 'ironing' ? 'res-ironing' : undefined,
          preferredWorkshopIds: [],
          fallbackWorkshopId: '',
          difficulty: 'متوسط',
          piecesPerHour: op.category === 'cutting' ? 300 : op.category === 'ironing' ? 450 : undefined,
          stitchLinesPerPiece: op.category === 'sewing' ? 23 : undefined,
          standardUnit: op.defaultUnit,
          leadTimeDays: 3,
          costPerPiece: op.isInternalCapable ? 0 : 15000,
          dataSource: 'user_defined',
          costDataSource: 'user_defined',
          approved: true,
        };
        return Object.assign({}, db, { routings: db.routings.concat([nextRouting]) });
      },
      { toast: 'مرحله جدید به مسیر تولید جزء انتخاب‌شده اضافه شد.' }
    );
  }

  function updateRouting(updated) {
    mutateDb(function (db) {
      var promoted = Object.assign({}, updated, {
        dataSource: 'user_defined',
        costDataSource: Number(updated.costPerPiece || 0) > 0 ? 'user_defined' : (updated.costDataSource || 'missing'),
        approved: true,
      });
      return Object.assign({}, db, {
        routings: db.routings.map(function (r) { return r.id === updated.id ? promoted : r; }),
      });
    });
  }

  function approveComponentRoutings(productId, componentId) {
    mutateDb(
      function (db) {
        var count = 0;
        var nextRoutings = db.routings.map(function (r) {
          if (r.productId !== productId) return r;
          if (componentId && r.componentId !== componentId) return r;
          count += 1;
          return Object.assign({}, r, {
            piecesPerHour: r.piecesPerHour != null ? r.piecesPerHour : r.suggestedPiecesPerHour,
            stitchLinesPerPiece: r.stitchLinesPerPiece != null ? r.stitchLinesPerPiece : r.suggestedStitchLinesPerPiece,
            costPerPiece: Number(r.costPerPiece || 0) > 0 ? r.costPerPiece : (r.suggestedCostPerPiece || 0),
            dataSource: r.dataSource === 'excel_source' ? 'excel_source' : 'user_defined',
            costDataSource: 'user_defined',
            approved: true,
          });
        });
        return Object.assign({}, db, { routings: nextRoutings });
      },
      { toast: 'نرخ‌ها و هزینه‌های مسیر تولید برای این جزء به عنوان پارامتر تاییدشده ثبت شدند.' }
    );
  }

  function moveRoutingOperation(productId, componentId, routingId, direction) {
    mutateDb(function (db) {
      var prodSteps = db.routings
        .filter(function (r) { return r.productId === productId && (!componentId || r.componentId === componentId); })
        .sort(function (a, b) { return a.sequence - b.sequence; });
      var others = db.routings.filter(function (r) { return !(r.productId === productId && (!componentId || r.componentId === componentId)); });
      var idx = prodSteps.findIndex(function (r) { return r.id === routingId; });
      if (idx === -1) return db;
      var swapIdx = direction === 'up' ? idx - 1 : idx + 1;
      if (swapIdx < 0 || swapIdx >= prodSteps.length) return db;
      var tmp = prodSteps[idx];
      prodSteps[idx] = prodSteps[swapIdx];
      prodSteps[swapIdx] = tmp;
      var reseq = prodSteps.map(function (r, i) { return Object.assign({}, r, { sequence: i + 1 }); });
      return Object.assign({}, db, { routings: others.concat(reseq) });
    });
  }

  function deleteRoutingOperation(routingId) {
    mutateDb(
      function (db) {
        return Object.assign({}, db, {
          routings: db.routings.filter(function (r) { return r.id !== routingId; }),
        });
      },
      { toast: 'مرحله از مسیر تولید حذف شد.' }
    );
  }

  function updateResource(updated) {
    mutateDb(
      function (db) {
        var next = Object.assign({}, updated, { dataSource: 'user_defined' });
        if (next.department === 'sewing_internal') {
          var wCount = Number(next.workerCount || 0);
          var rPerMin = Number(next.ratePerWorkerPerMinute || 3.2);
          next.machineCount = wCount;
          next.totalHourlyLineCapacity = wCount * rPerMin * 60;
        } else {
          var workers = Number(next.workerCount || 0);
          var rateHr = Number(next.ratePerWorkerPerHour || 0);
          if (rateHr > 0 && workers > 0) {
            next.totalHourlyPieceCapacity = workers * rateHr;
          }
        }
        return Object.assign({}, db, {
          resources: db.resources.map(function (r) { return r.id === next.id ? next : r; }),
        });
      },
      { toast: 'ظرفیت منبع "' + updated.name + '" به‌روز شد و موتور CR بازمحاسبه گردید.' }
    );
  }

  function addWorkshop(newWs) {
    mutateDb(
      function (db) {
        var ws = Object.assign({}, newWs, {
          id: 'ws-custom-' + Date.now(),
          dataSource: 'user_defined',
          status: 'available',
          active: true,
        });
        return Object.assign({}, db, { workshops: db.workshops.concat([ws]) });
      },
      { toast: 'کارگاه "' + newWs.name + '" اضافه شد.' }
    );
  }

  function toggleWorkshopActive(workshopId) {
    mutateDb(function (db) {
      return Object.assign({}, db, {
        workshops: db.workshops.map(function (w) {
          return w.id === workshopId ? Object.assign({}, w, { active: !w.active }) : w;
        }),
      });
    });
  }

  function updatePeriodWeekDays(weekIndex, workingDays) {
    mutateDb(function (db) {
      var nextPeriods = db.periods.map(function (p, idx) {
        if (idx !== 0) return p;
        return Object.assign({}, p, {
          weeks: p.weeks.map(function (w) {
            return w.weekIndex === weekIndex ? Object.assign({}, w, { workingDays: Math.max(1, Math.min(10, workingDays)) }) : w;
          }),
        });
      });
      return Object.assign({}, db, { periods: nextPeriods });
    });
  }

  function updateGanttTask(updated) {
    mutateDb(function (db) {
      return Object.assign({}, db, {
        ganttTasks: db.ganttTasks.map(function (t) { return t.id === updated.id ? updated : t; }),
      });
    });
  }

  function addGanttTask(task) {
    if (!task.productId || !task.componentId || !task.operationId || !task.resourceId) {
      pushToast('error', 'اطلاعات عملیات گانت ناقص است (محصول، جزء، عملیات و منبع الزامی هستند).');
      return;
    }
    var period = getActivePeriod();
    var maxDays = (period && period.totalCalendarDays) || 31;
    var startDay = Math.max(1, Math.min(maxDays, Number(task.startDay) || 1));
    var dur = Math.max(1, Math.min(maxDays + 1 - startDay, Number(task.durationDays) || 3));
    var newTask = Object.assign({}, task, {
      id: 'gt-' + Date.now(),
      isDemo: false,
      startDay: startDay,
      durationDays: dur,
      actualQuantity: 0,
    });
    mutateDb(
      function (db) {
        return Object.assign({}, db, { ganttTasks: db.ganttTasks.concat([newTask]) });
      },
      { toast: 'عملیات جدید به جدول گانت اضافه شد.' }
    );
  }

  function deleteGanttTask(taskId) {
    mutateDb(
      function (db) {
        return Object.assign({}, db, {
          ganttTasks: db.ganttTasks.filter(function (t) { return t.id !== taskId; }),
        });
      },
      { toast: 'ردیف گانت حذف شد.' }
    );
  }

  function syncGanttQuantitiesFromPlan() {
    var calc = getActiveCalculations();
    if (!calc) return;
    mutateDb(
      function (db) {
        var resMap = new Map(calc.componentResults.map(function (r) { return [r.componentId, r]; }));
        var nextTasks = db.ganttTasks.map(function (t) {
          var cr = resMap.get(t.componentId);
          return cr ? Object.assign({}, t, { plannedQuantity: Math.round(cr.achievablePieces) }) : t;
        });
        return Object.assign({}, db, { ganttTasks: nextTasks });
      },
      { toast: 'مقادیر هدف گانت با تیراژ واقعی سناریوی فعال (ستون AJ) همگام‌سازی شد.' }
    );
  }

  function addProductionOrder(order) {
    if (!order.productId || !order.componentId || !order.operationName) {
      pushToast('error', 'مشخصات سفارش تولید ناقص است.');
      return;
    }
    if (order.plannedStartDate && order.plannedFinishDate && order.plannedFinishDate < order.plannedStartDate) {
      pushToast('error', 'تاریخ پایان برنامه‌ریزی‌شده نمی‌تواند پیش از تاریخ شروع باشد.');
      return;
    }
    mutateDb(
      function (db) {
        var existingNums = new Set(db.productionOrders.map(function (o) { return o.orderNumber; }));
        var seq = db.productionOrders.length + 1;
        var code = order.orderNumber && !existingNums.has(order.orderNumber)
          ? order.orderNumber
          : 'PO-1404-' + String(700 + seq);
        while (existingNums.has(code)) {
          seq += 1;
          code = 'PO-1404-' + String(700 + seq);
        }
        var newOrd = Object.assign({}, order, {
          id: 'po-' + Date.now(),
          isDemo: false,
          orderNumber: code,
          periodId: order.periodId || (db.preferences && db.preferences.activePeriodId) || 'period-shahrivar',
          scenarioId: order.scenarioId || getActiveScenarioId(),
          completedQuantity: 0,
          rejectedQuantity: 0,
          reworkQuantity: 0,
          status: 'ready',
        });
        return Object.assign({}, db, {
          productionOrders: [newOrd].concat(db.productionOrders),
        });
      },
      { toast: 'سفارش تولید جدید صادر شد.' }
    );
  }

  function updateProductionOrder(updated) {
    mutateDb(function (db) {
      return Object.assign({}, db, {
        productionOrders: db.productionOrders.map(function (o) { return o.id === updated.id ? updated : o; }),
      });
    });
  }

  function recordProductionExecution(entry) {
    if (!state.db) return;
    var order = state.db.productionOrders.find(function (o) { return o.id === entry.orderId; });
    if (!order) return;

    // Duplicate protection check (same order + same date + same operator + same exact quantity within active batch)
    var isDup = !entry.allowDuplicate && (state.db.executions || []).some(function (ex) {
      return ex.orderId === order.id &&
        ex.executionDate === (entry.executionDate || '1404/06/15') &&
        ex.operatorName === (entry.operatorName || 'سرپرست شیفت روز') &&
        Number(ex.producedQty) === Number(entry.producedQty) &&
        Number(ex.weekIndex) === Number(entry.weekIndex || 1);
    });
    if (isDup) {
      pushToast('error', 'گزارش مشابهی قبلاً برای این سفارش، تاریخ، هفته و مسئول ثبت شده است. در صورت تکرار عمدی تیک ثبت مجدد را بزنید.');
      return;
    }

    mutateDb(
      function (db) {
        var newExec = {
          id: 'exec-' + Date.now(),
          isDemo: false,
          orderId: order.id,
          orderNumber: order.orderNumber,
          periodId: order.periodId || (db.preferences && db.preferences.activePeriodId) || 'period-shahrivar',
          weekIndex: Math.max(1, Math.min(4, Number(entry.weekIndex) || 1)),
          productId: order.productId,
          componentId: order.componentId,
          operationId: order.operationId || (order.operationCategory === 'cutting' ? 'op-cutting' : order.operationCategory === 'sewing' ? 'op-sewing' : 'op-ironing'),
          operationName: order.operationName,
          resourceId: order.resourceId || undefined,
          resourceOrWorkshopName: order.resourceOrWorkshopName,
          producedQty: Math.max(0, Number(entry.producedQty) || 0),
          rejectedQty: Math.max(0, Number(entry.rejectedQty) || 0),
          reworkQty: Math.max(0, Number(entry.reworkQty) || 0),
          downtimeMinutes: Math.max(0, Number(entry.downtimeMinutes) || 0),
          actualDurationHours: Math.max(0, Number(entry.actualDurationHours) || 0),
          operatorName: entry.operatorName || 'سرپرست شیفت روز',
          executionDate: entry.executionDate || '1404/06/15',
          verificationStatus: entry.verificationStatus || 'verified',
          delayReason: entry.delayReason || undefined,
          notes: entry.notes || undefined,
          timestamp: new Date().toISOString(),
        };

        var nextOrders = db.productionOrders.map(function (o) {
          if (o.id !== order.id) return o;
          if (entry.delayReason) {
            return Object.assign({}, o, { status: 'blocked', delayReason: entry.delayReason });
          }
          return o;
        });

        return Object.assign({}, db, {
          productionOrders: nextOrders,
          executions: [newExec].concat(db.executions),
        });
      },
      { toast: 'عملکرد ثبت شد و سفارش، گانت و ستون CJ به‌صورت خودکار به‌روز شدند.' }
    );
  }

  function updateProductionExecution(execId, patch) {
    mutateDb(
      function (db) {
        return Object.assign({}, db, {
          executions: db.executions.map(function (ex) {
            return ex.id === execId ? Object.assign({}, ex, patch, { editedAt: new Date().toISOString() }) : ex;
          }),
        });
      },
      { toast: 'گزارش تولید اصلاح شد و جمع کل سفارش، گانت و CJ بازمحاسبه گردید.' }
    );
  }

  function deleteProductionExecution(execId) {
    mutateDb(
      function (db) {
        return Object.assign({}, db, {
          executions: db.executions.filter(function (ex) { return ex.id !== execId; }),
        });
      },
      { toast: 'رکورد گزارش حذف و آمار تولید بازمحاسبه شد.' }
    );
  }

  function saveCorrectiveAction(item) {
    mutateDb(
      function (db) {
        var exists = db.correctiveActions.some(function (a) { return a.id === item.id; });
        var old = exists ? db.correctiveActions.find(function (a) { return a.id === item.id; }) : null;
        var prevHistory = old && Array.isArray(old.history) ? old.history.slice() : [];
        var historyEntry = {
          at: new Date().toISOString(),
          stage: item.pdcaStage || 'plan',
          status: item.status || 'open',
          note: exists ? 'بروزرسانی چرخه PDCA' : 'ایجاد پرونده PDCA',
        };
        var enriched = Object.assign({}, item, {
          isDemo: exists && old ? Boolean(old.isDemo) : false,
          history: prevHistory.concat([historyEntry]),
        });
        var nextActions = exists
          ? db.correctiveActions.map(function (a) { return a.id === enriched.id ? enriched : a; })
          : [enriched].concat(db.correctiveActions);
        return Object.assign({}, db, { correctiveActions: nextActions });
      },
      { toast: 'پرونده PDCA و تاریخچه مرحله ذخیره شد.' }
    );
  }

  function deleteCorrectiveAction(id) {
    mutateDb(
      function (db) {
        return Object.assign({}, db, {
          correctiveActions: db.correctiveActions.filter(function (a) { return a.id !== id; }),
        });
      },
      { toast: 'اقدام اصلاحی حذف شد.' }
    );
  }

  function importDatabaseState(newState) {
    if (state.db) {
      MP.saveLocalBackupSnapshot(state.db, 'بکاپ خودکار پیش از بازیابی JSON');
    }
    var hydrated = syncDerivedScenariosInDb(newState);
    hydrated = recomputeOperationalProgressFromExecutions(hydrated);
    state.history = [];
    state.db = hydrated;
    applyTheme(hydrated.preferences.theme);
    recomputeCalculations();
    state.saveStatus = 'saving';
    notify();

    MP.saveAppState(hydrated).then(function (res) {
      state.saveStatus = res && res.ok ? 'saved' : 'error';
      if (res && res.ok) {
        pushToast('success', 'بازیابی اطلاعات با اعتبارسنجی کامل انجام و ذخیره شد.');
      } else {
        pushToast('error', 'داده‌ها بارگذاری شد اما ذخیره پایدار در مرورگر با خطا مواجه شد.');
      }
      notify();
    });
  }

  function resetDatabaseToSeed() {
    if (state.db) {
      MP.saveLocalBackupSnapshot(state.db, 'بکاپ خودکار پیش از بازنشانی');
    }
    var fresh = MP.createSeedDatabaseState();
    state.history = [];
    state.db = fresh;
    state.selectedProductId = 'prod-1';
    state.selectedComponentId = null;
    applyTheme(fresh.preferences.theme);
    recomputeCalculations();
    state.ui.resetConfirmPending = false;
    notify();

    MP.saveAppState(fresh).then(function (res) {
      if (res && res.ok) pushToast('info', 'تمامی جداول به داده‌های مرجع اکسل بازگردانی شدند.');
      else pushToast('error', 'خطا در ذخیره بازنشانی.');
      notify();
    });
  }

  function openFormulaInspector(payload) {
    state.formulaModal = payload;
    notify();
  }

  function closeFormulaInspector() {
    state.formulaModal = null;
    notify();
  }

  MP.store = {
    state: state,
    subscribe: subscribe,
    notify: notify,
    initStore: initStore,
    getActiveScenarioId: getActiveScenarioId,
    getActivePeriod: getActivePeriod,
    getActiveCalculations: getActiveCalculations,
    setWorkspace: setWorkspace,
    setPlanningTab: setPlanningTab,
    setMasterTab: setMasterTab,
    setOperationsTab: setOperationsTab,
    toggleTheme: toggleTheme,
    toggleWasteAllowance: toggleWasteAllowance,
    toggleSuggestedCrAssumptions: toggleSuggestedCrAssumptions,
    toggleShowDemoOperationalData: toggleShowDemoOperationalData,
    clearDemoOperationalData: clearDemoOperationalData,
    setActiveScenarioId: setActiveScenarioId,
    setScenarioMode: setScenarioMode,
    updatePlanItem: updatePlanItem,
    distributeAllUnallocated: distributeAllUnallocated,
    duplicateScenario: duplicateScenario,
    renameScenario: renameScenario,
    saveScenarioSnapshot: saveScenarioSnapshot,
    resetScenarioToSeed: resetScenarioToSeed,
    addNewProduct: addNewProduct,
    saveProductAndComponents: saveProductAndComponents,
    duplicateProduct: duplicateProduct,
    toggleArchiveProduct: toggleArchiveProduct,
    bulkArchiveProducts: bulkArchiveProducts,
    updateMaterial: updateMaterial,
    addMaterial: addMaterial,
    addRoutingOperation: addRoutingOperation,
    updateRouting: updateRouting,
    approveComponentRoutings: approveComponentRoutings,
    moveRoutingOperation: moveRoutingOperation,
    deleteRoutingOperation: deleteRoutingOperation,
    updateResource: updateResource,
    addWorkshop: addWorkshop,
    toggleWorkshopActive: toggleWorkshopActive,
    updatePeriodWeekDays: updatePeriodWeekDays,
    updateGanttTask: updateGanttTask,
    addGanttTask: addGanttTask,
    deleteGanttTask: deleteGanttTask,
    syncGanttQuantitiesFromPlan: syncGanttQuantitiesFromPlan,
    addProductionOrder: addProductionOrder,
    updateProductionOrder: updateProductionOrder,
    recordProductionExecution: recordProductionExecution,
    updateProductionExecution: updateProductionExecution,
    deleteProductionExecution: deleteProductionExecution,
    saveCorrectiveAction: saveCorrectiveAction,
    deleteCorrectiveAction: deleteCorrectiveAction,
    importDatabaseState: importDatabaseState,
    resetDatabaseToSeed: resetDatabaseToSeed,
    openFormulaInspector: openFormulaInspector,
    closeFormulaInspector: closeFormulaInspector,
    pushToast: pushToast,
    dismissToast: dismissToast,
    undo: undo,
  };
})(typeof window !== 'undefined' ? window : globalThis);
