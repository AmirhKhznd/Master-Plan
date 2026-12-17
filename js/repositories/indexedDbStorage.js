(function (root) {
  'use strict';

  var DB_NAME = 'mp_production_db';
  var DB_VERSION = 2;
  var STORE_NAME = 'app_state';
  var RECORD_KEY = 'singleton';
  var LS_STATE_KEY = 'mp_production_state_fallback_v2';
  var LS_BACKUPS_KEY = 'mp_local_backups_v2';

  var seedMod = (typeof require !== 'undefined') ? require('../data/seedWorkbookData.js') : root.MP;

  function openDb() {
    return new Promise(function (resolve, reject) {
      if (typeof indexedDB === 'undefined') {
        reject(new Error('IndexedDB unavailable'));
        return;
      }
      var req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = function () {
        var db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME);
        }
      };
      req.onsuccess = function () { resolve(req.result); };
      req.onerror = function () { reject(req.error || new Error('IndexedDB open failed')); };
    });
  }

  function migrateToLatestSchema(raw, seed) {
    var base = Object.assign({}, raw);
    var version = Number(base.schemaVersion || 1);

    // Migrate v1 -> v2 (add scenarioMode, componentRatio, resource effective fields, calendar, provenance)
    if (version < 2) {
      var prodCompLookup = new Map();
      (base.components || []).forEach(function (c) {
        if (c.componentRatio == null) {
          var p = (base.products || []).find(function (pr) { return pr.id === c.productId; });
          c.componentRatio = p && p.hasSplitPattern && !c.legacyFullSetTargetMultiplier ? 0.5 : 1;
        }
        prodCompLookup.set(c.id, c);
      });

      if (Array.isArray(base.scenarios)) {
        base.scenarios = base.scenarios.map(function (sc) {
          if (sc.id === 'scenario-2' && !sc.scenarioMode) {
            return Object.assign({}, sc, {
              scenarioMode: 'derived_plus_5',
              baseScenarioId: 'scenario-1',
              packDeltaOffset: 5,
            });
          }
          if (!sc.scenarioMode) {
            return Object.assign({}, sc, { scenarioMode: 'independent', baseScenarioId: null, packDeltaOffset: 0 });
          }
          return sc;
        });
      }

      if (Array.isArray(base.resources)) {
        base.resources = base.resources.map(function (res) {
          var seedMatch = (seed.resources || []).find(function (sr) { return sr.id === res.id; }) || {};
          return Object.assign({}, seedMatch, res);
        });
      }

      base.schemaVersion = 2;
    }

    return base;
  }

  function hydrateWithDefaults(raw) {
    var seed = seedMod.createSeedDatabaseState();
    if (!raw || typeof raw !== 'object') return seed;
    var migrated = migrateToLatestSchema(raw, seed);
    return {
      schemaVersion: Math.max(seed.schemaVersion || 2, Number(migrated.schemaVersion || 2)),
      revision: Number(migrated.revision || 1),
      lastSavedAt: migrated.lastSavedAt || new Date().toISOString(),
      products: Array.isArray(migrated.products) && migrated.products.length > 0 ? migrated.products : seed.products,
      components: Array.isArray(migrated.components) && migrated.components.length > 0 ? migrated.components : seed.components,
      materials: Array.isArray(migrated.materials) && migrated.materials.length > 0 ? migrated.materials : seed.materials,
      bomItems: Array.isArray(migrated.bomItems) ? migrated.bomItems : seed.bomItems,
      operations: Array.isArray(migrated.operations) && migrated.operations.length > 0 ? migrated.operations : seed.operations,
      routings: Array.isArray(migrated.routings) ? migrated.routings : seed.routings,
      resources: Array.isArray(migrated.resources) && migrated.resources.length > 0 ? migrated.resources : seed.resources,
      workshops: Array.isArray(migrated.workshops) && migrated.workshops.length > 0 ? migrated.workshops : seed.workshops,
      seasonalityCalendar: Array.isArray(migrated.seasonalityCalendar) && migrated.seasonalityCalendar.length > 0 ? migrated.seasonalityCalendar : seed.seasonalityCalendar,
      periods: Array.isArray(migrated.periods) && migrated.periods.length > 0 ? migrated.periods : seed.periods,
      scenarios: Array.isArray(migrated.scenarios) && migrated.scenarios.length > 0 ? migrated.scenarios : seed.scenarios,
      planItems: Array.isArray(migrated.planItems) && migrated.planItems.length > 0 ? migrated.planItems : seed.planItems,
      ganttTasks: Array.isArray(migrated.ganttTasks) ? migrated.ganttTasks : seed.ganttTasks,
      productionOrders: Array.isArray(migrated.productionOrders) ? migrated.productionOrders : seed.productionOrders,
      executions: Array.isArray(migrated.executions) ? migrated.executions : seed.executions,
      correctiveActions: Array.isArray(migrated.correctiveActions) ? migrated.correctiveActions : seed.correctiveActions,
      preferences: Object.assign({}, seed.preferences, migrated.preferences || {}),
    };
  }

  function pickNewestState(idbState, lsState) {
    if (!idbState && !lsState) return null;
    if (!idbState) return lsState;
    if (!lsState) return idbState;
    var rIdb = Number(idbState.revision || 0);
    var rLs = Number(lsState.revision || 0);
    if (rLs > rIdb) return lsState;
    if (rIdb > rLs) return idbState;
    var tIdb = Date.parse(idbState.lastSavedAt || 0) || 0;
    var tLs = Date.parse(lsState.lastSavedAt || 0) || 0;
    return tLs > tIdb ? lsState : idbState;
  }

  function loadAppState() {
    var lsCandidate = null;
    try {
      var lsRaw = localStorage.getItem(LS_STATE_KEY);
      if (lsRaw) lsCandidate = hydrateWithDefaults(JSON.parse(lsRaw));
    } catch (_e) {}

    return openDb()
      .then(function (db) {
        return new Promise(function (resolve) {
          var tx = db.transaction(STORE_NAME, 'readonly');
          var store = tx.objectStore(STORE_NAME);
          var req = store.get(RECORD_KEY);
          req.onsuccess = function () {
            var idbCandidate = req.result ? hydrateWithDefaults(req.result) : null;
            var best = pickNewestState(idbCandidate, lsCandidate);
            resolve(best || seedMod.createSeedDatabaseState());
          };
          req.onerror = function () {
            resolve(lsCandidate || seedMod.createSeedDatabaseState());
          };
        });
      })
      .catch(function () {
        return lsCandidate || seedMod.createSeedDatabaseState();
      });
  }

  function saveAppState(state) {
    var nextRevision = Number(state.revision || 0) + 1;
    var payload = Object.assign({}, state, {
      revision: nextRevision,
      lastSavedAt: new Date().toISOString(),
    });
    var lsOk = false;
    try {
      localStorage.setItem(LS_STATE_KEY, JSON.stringify(payload));
      lsOk = true;
    } catch (_e) {}

    return openDb()
      .then(function (db) {
        return new Promise(function (resolve) {
          var tx = db.transaction(STORE_NAME, 'readwrite');
          var store = tx.objectStore(STORE_NAME);
          store.put(payload, RECORD_KEY);
          tx.oncomplete = function () {
            resolve({ ok: true, backend: 'indexeddb', revision: nextRevision });
          };
          tx.onerror = function () {
            resolve({ ok: lsOk, backend: lsOk ? 'localstorage_fallback' : 'none', error: tx.error && tx.error.message });
          };
        });
      })
      .catch(function (err) {
        return {
          ok: lsOk,
          backend: lsOk ? 'localstorage_fallback' : 'none',
          error: err && err.message ? err.message : 'IndexedDB unavailable',
        };
      });
  }

  function loadLocalBackupSnapshots() {
    try {
      var raw = localStorage.getItem(LS_BACKUPS_KEY);
      if (!raw) return [];
      var parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch (_e) {
      return [];
    }
  }

  function saveLocalBackupSnapshot(state, label) {
    var list = loadLocalBackupSnapshots();
    var snap = {
      id: 'bkp-' + Date.now(),
      label: label || 'پشتیبان دستی ' + new Date().toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' }),
      createdAt: new Date().toISOString(),
      state: JSON.parse(JSON.stringify(state)),
    };
    var next = [snap].concat(list).slice(0, 12);
    try {
      localStorage.setItem(LS_BACKUPS_KEY, JSON.stringify(next));
    } catch (_e) {}
    return next;
  }

  function validateImportedJson(rawText) {
    try {
      var parsed = JSON.parse(rawText);
      if (!parsed || typeof parsed !== 'object') {
        return { ok: false, error: 'ساختار فایل JSON معتبر نیست.' };
      }
      if (!Array.isArray(parsed.products) || !Array.isArray(parsed.components) || !Array.isArray(parsed.planItems)) {
        return { ok: false, error: 'فایل پشتیبان فاقد جداول اصلی محصولات، اجزا یا برنامه تولید است.' };
      }
      var prodIds = new Set();
      for (var p = 0; p < parsed.products.length; p++) {
        var prod = parsed.products[p];
        if (!prod || !prod.id) return { ok: false, error: 'ردیف محصول فاقد شناسه معتبر (id) است.' };
        if (prodIds.has(prod.id)) return { ok: false, error: 'شناسه تکراری محصول یافت شد: ' + prod.id };
        prodIds.add(prod.id);
      }
      var compIds = new Set();
      for (var c = 0; c < parsed.components.length; c++) {
        var comp = parsed.components[c];
        if (!comp || !comp.id || !comp.productId) return { ok: false, error: 'جزء محصول فاقد شناسه یا ارتباط محصول است.' };
        if (compIds.has(comp.id)) return { ok: false, error: 'شناسه تکراری جزء محصول یافت شد: ' + comp.id };
        if (!prodIds.has(comp.productId)) return { ok: false, error: 'ارجاع نامعتبر جزء محصول به محصول ناموجود: ' + comp.productId };
        compIds.add(comp.id);
      }
      for (var k = 0; k < parsed.planItems.length; k++) {
        var pi = parsed.planItems[k];
        if (!pi || !pi.productId || !pi.componentId) {
          return { ok: false, error: 'ردیف برنامه تولید فاقد productId یا componentId است.' };
        }
        if (!prodIds.has(pi.productId) || !compIds.has(pi.componentId)) {
          return { ok: false, error: 'ارجاع شکسته در برنامه تولید: ' + pi.productId + ' / ' + pi.componentId };
        }
      }

      if (Array.isArray(parsed.routings)) {
        for (var r = 0; r < parsed.routings.length; r++) {
          var rt = parsed.routings[r];
          if (rt && rt.productId && !prodIds.has(rt.productId)) {
            return { ok: false, error: 'ارجاع نامعتبر مسیر OPC به محصول: ' + rt.productId };
          }
          if (rt && rt.componentId && !compIds.has(rt.componentId)) {
            return { ok: false, error: 'ارجاع نامعتبر مسیر OPC به جزء محصول: ' + rt.componentId };
          }
        }
      }

      if (Array.isArray(parsed.bomItems)) {
        for (var b = 0; b < parsed.bomItems.length; b++) {
          var bi = parsed.bomItems[b];
          if (bi && bi.componentId && !compIds.has(bi.componentId)) {
            return { ok: false, error: 'ارجاع نامعتبر BOM به جزء ناموجود: ' + bi.componentId };
          }
        }
      }

      var ordIds = new Set();
      if (Array.isArray(parsed.productionOrders)) {
        for (var o = 0; o < parsed.productionOrders.length; o++) {
          var ord = parsed.productionOrders[o];
          if (!ord || !ord.id) return { ok: false, error: 'سفارش تولید فاقد شناسه id است.' };
          if (ord.productId && !prodIds.has(ord.productId)) {
            return { ok: false, error: 'سفارش تولید به محصول ناموجود ارجاع می‌دهد: ' + ord.productId };
          }
          ordIds.add(ord.id);
        }
      }

      if (Array.isArray(parsed.executions)) {
        for (var ex = 0; ex < parsed.executions.length; ex++) {
          var exe = parsed.executions[ex];
          if (exe && exe.orderId && ordIds.size > 0 && !ordIds.has(exe.orderId)) {
            return { ok: false, error: 'گزارش تولید به سفارش ناموجود ارجاع می‌دهد: ' + exe.orderId };
          }
        }
      }

      return { ok: true, state: hydrateWithDefaults(parsed) };
    } catch (_err) {
      return { ok: false, error: 'خطا در خواندن یا پارس فایل JSON.' };
    }
  }

  var api = {
    loadAppState: loadAppState,
    saveAppState: saveAppState,
    loadLocalBackupSnapshots: loadLocalBackupSnapshots,
    saveLocalBackupSnapshot: saveLocalBackupSnapshot,
    validateImportedJson: validateImportedJson,
  };

  root.MP = root.MP || {};
  Object.assign(root.MP, api);
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
