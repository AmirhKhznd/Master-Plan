import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type {
  AppDatabaseState,
  BOMItem,
  CalculationTraceStep,
  ComponentCalculationResult,
  CorrectiveAction,
  GanttTask,
  OperationExecution,
  PlannedProductionItem,
  Product,
  ProductComponent,
  ProductionOrder,
  Resource,
  RoutingOperation,
  ScenarioAggregationResult,
  ThemeMode,
  WorkspaceId,
} from '../types/manufacturing';
import { createSeedDatabaseState } from '../data/seedWorkbookData';
import { calculateScenarioPlan } from '../engine/aggregationEngine';
import {
  PersistenceService,
  localOperationsRepository,
  localPlanningRepository,
  localProductRepository,
  localResourceRepository,
} from '../repositories/appRepositories';

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info' | 'warning';
  text: string;
}

export interface FormulaInspectorPayload {
  productName: string;
  componentName: string;
  trace: CalculationTraceStep;
}

interface AppContextValue {
  db: AppDatabaseState;
  isHydrated: boolean;
  activeWorkspace: WorkspaceId;
  setActiveWorkspace: (ws: WorkspaceId) => void;
  activeSubTab: Record<WorkspaceId, string>;
  setWorkspaceSubTab: (ws: WorkspaceId, tab: string) => void;
  theme: ThemeMode;
  toggleTheme: () => void;
  activeScenarioId: string;
  setActiveScenarioId: (scenarioId: string) => void;
  // Computed calculations
  calculationMap: Map<string, { componentResults: ComponentCalculationResult[]; summary: ScenarioAggregationResult }>;
  activeCalculations: { componentResults: ComponentCalculationResult[]; summary: ScenarioAggregationResult };
  // Actions
  commitState: (updater: (prev: AppDatabaseState) => AppDatabaseState, toastText?: string, pushUndo?: boolean) => void;
  undo: () => void;
  canUndo: boolean;
  // Domain actions
  upsertProductBundle: (product: Product, components: ProductComponent[], bomItems: BOMItem[]) => void;
  toggleArchiveProduct: (productId: string) => void;
  updatePlanItem: (item: PlannedProductionItem, toastText?: string) => void;
  duplicateScenario: (sourceScenarioId: string, newName: string) => void;
  renameScenario: (scenarioId: string, newName: string) => void;
  resetScenarioToSeed: (scenarioId: string) => void;
  saveScenarioSnapshot: (scenarioId: string, name: string) => void;
  toggleWasteAllowance: () => void;
  updateResource: (resource: Resource) => void;
  upsertRouting: (routing: RoutingOperation) => void;
  reorderProductRouting: (productId: string, orderedIds: string[]) => void;
  updateGanttTask: (task: GanttTask) => void;
  upsertProductionOrder: (order: ProductionOrder) => void;
  recordExecution: (execution: OperationExecution) => void;
  upsertCorrectiveAction: (action: CorrectiveAction) => void;
  resetAllToDemo: () => void;
  replaceDatabase: (nextState: AppDatabaseState, toastText?: string) => void;
  // Overlays
  formulaInspector: FormulaInspectorPayload | null;
  openFormulaInspector: (payload: FormulaInspectorPayload) => void;
  closeFormulaInspector: () => void;
  isCommandPaletteOpen: boolean;
  setCommandPaletteOpen: (open: boolean) => void;
  isDataModalOpen: boolean;
  setDataModalOpen: (open: boolean) => void;
  toasts: ToastMessage[];
  pushToast: (type: ToastMessage['type'], text: string) => void;
  dismissToast: (id: string) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [db, setDb] = useState<AppDatabaseState>(() => createSeedDatabaseState());
  const [isHydrated, setIsHydrated] = useState(false);
  const [undoStack, setUndoStack] = useState<AppDatabaseState[]>([]);
  const [activeWorkspace, setActiveWorkspace] = useState<WorkspaceId>('planning');
  const [activeSubTab, setActiveSubTab] = useState<Record<WorkspaceId, string>>({
    'master-data': 'products',
    planning: 'matrix',
    gantt: 'timeline',
    operations: 'board',
    dashboards: 'overview',
  });

  const [formulaInspector, setFormulaInspector] = useState<FormulaInspectorPayload | null>(null);
  const [isCommandPaletteOpen, setCommandPaletteOpen] = useState(false);
  const [isDataModalOpen, setDataModalOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const pushToast = useCallback((type: ToastMessage['type'], text: string) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { id, type, text }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Load from IndexedDB on mount
  useEffect(() => {
    let mounted = true;
    PersistenceService.loadAppState().then((loaded) => {
      if (!mounted) return;
      setDb(loaded);
      setIsHydrated(true);
    });
    return () => {
      mounted = false;
    };
  }, []);

  // Sync HTML .dark class with db.preferences.theme
  useEffect(() => {
    const root = document.documentElement;
    if (db.preferences.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [db.preferences.theme]);

  // Global keyboard shortcuts (Ctrl/Cmd + K for Command Palette, Escape to close)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const commitState = useCallback(
    (
      updater: (prev: AppDatabaseState) => AppDatabaseState,
      toastText?: string,
      pushUndo = true
    ) => {
      setDb((prev) => {
        if (pushUndo) {
          setUndoStack((u) => [...u.slice(-14), prev]);
        }
        const next = updater(prev);
        PersistenceService.saveAppState(next);
        return next;
      });
      if (toastText) {
        pushToast('success', toastText);
      }
    },
    [pushToast]
  );

  const undo = useCallback(() => {
    setUndoStack((prev) => {
      if (prev.length === 0) return prev;
      const last = prev[prev.length - 1];
      setDb(last);
      PersistenceService.saveAppState(last);
      pushToast('info', 'آخرین تغییر بازگردانی شد (Undo).');
      return prev.slice(0, -1);
    });
  }, [pushToast]);

  const setWorkspaceSubTab = useCallback((ws: WorkspaceId, tab: string) => {
    setActiveSubTab((prev) => ({ ...prev, [ws]: tab }));
  }, []);

  const toggleTheme = useCallback(() => {
    commitState(
      (prev) => ({
        ...prev,
        preferences: {
          ...prev.preferences,
          theme: prev.preferences.theme === 'dark' ? 'light' : 'dark',
        },
      }),
      undefined,
      false
    );
  }, [commitState]);

  const setActiveScenarioId = useCallback(
    (scenarioId: string) => {
      commitState(
        (prev) => ({
          ...prev,
          preferences: { ...prev.preferences, activeScenarioId: scenarioId },
        }),
        undefined,
        false
      );
    },
    [commitState]
  );

  const upsertProductBundle = useCallback(
    (product: Product, components: ProductComponent[], bomItems: BOMItem[]) => {
      commitState(
        (prev) => localProductRepository.upsertProduct(prev, product, components, bomItems),
        `مشخصات و BOM مدل «${product.name}» ذخیره و محاسبات به‌روزرسانی شد.`
      );
    },
    [commitState]
  );

  const toggleArchiveProduct = useCallback(
    (productId: string) => {
      commitState(
        (prev) => localProductRepository.toggleArchive(prev, productId),
        'وضعیت بایگانی محصول تغییر کرد.'
      );
    },
    [commitState]
  );

  const updatePlanItem = useCallback(
    (item: PlannedProductionItem, toastText?: string) => {
      commitState((prev) => localPlanningRepository.updatePlanItem(prev, item), toastText);
    },
    [commitState]
  );

  const duplicateScenario = useCallback(
    (sourceScenarioId: string, newName: string) => {
      commitState(
        (prev) => localPlanningRepository.duplicateScenario(prev, sourceScenarioId, newName),
        `سناریو جدید «${newName}» ایجاد شد.`
      );
    },
    [commitState]
  );

  const renameScenario = useCallback(
    (scenarioId: string, newName: string) => {
      commitState(
        (prev) => ({
          ...prev,
          scenarios: prev.scenarios.map((s) =>
            s.id === scenarioId ? { ...s, name: newName } : s
          ),
        }),
        'نام سناریو تغییر کرد.'
      );
    },
    [commitState]
  );

  const resetScenarioToSeed = useCallback(
    (scenarioId: string) => {
      const seed = createSeedDatabaseState();
      const seedItems = seed.planItems.filter((pi) => pi.scenarioId === scenarioId);
      if (seedItems.length === 0) {
        pushToast('warning', 'این سناریو سفارشی است و نسخه مبنا در فایل اکسل ندارد.');
        return;
      }
      commitState(
        (prev) => ({
          ...prev,
          planItems: [
            ...prev.planItems.filter((pi) => pi.scenarioId !== scenarioId),
            ...seedItems,
          ],
        }),
        'مقادیر سناریو به مقادیر مرجع اکسل بازنشانی شد.'
      );
    },
    [commitState, pushToast]
  );

  const saveScenarioSnapshot = useCallback(
    (scenarioId: string, name: string) => {
      const calc = calculateScenarioPlan({
        scenarioId,
        products: db.products,
        components: db.components,
        bomItems: db.bomItems,
        routings: db.routings,
        resources: db.resources,
        planItems: db.planItems,
        applyWasteAllowance: db.preferences.applyWasteAllowance,
      });
      commitState(
        (prev) =>
          localPlanningRepository.saveScenarioSnapshot(prev, scenarioId, name, {
            planned: calc.summary.totalPlannedPieces,
            achievable: calc.summary.totalAchievablePieces,
            cost: calc.summary.grandTotalMaterialsCost,
          }),
        `اسنپ‌شات «${name}» ثبت شد.`
      );
    },
    [commitState, db]
  );

  const toggleWasteAllowance = useCallback(() => {
    commitState(
      (prev) => ({
        ...prev,
        preferences: {
          ...prev.preferences,
          applyWasteAllowance: !prev.preferences.applyWasteAllowance,
        },
      }),
      'حالت اعمال ضریب پرت اختیاری تغییر کرد.'
    );
  }, [commitState]);

  const updateResource = useCallback(
    (resource: Resource) => {
      commitState(
        (prev) => localResourceRepository.updateResource(prev, resource),
        `ظرفیت منبع «${resource.name}» به‌روزرسانی شد.`
      );
    },
    [commitState]
  );

  const upsertRouting = useCallback(
    (routing: RoutingOperation) => {
      commitState(
        (prev) => localResourceRepository.upsertRouting(prev, routing),
        `عملیات «${routing.operationName}» در مسیر تولید ذخیره شد.`
      );
    },
    [commitState]
  );

  const reorderProductRouting = useCallback(
    (productId: string, orderedIds: string[]) => {
      commitState(
        (prev) => localResourceRepository.reorderProductRouting(prev, productId, orderedIds),
        'ترتیب عملیات OPC به‌روزرسانی شد.'
      );
    },
    [commitState]
  );

  const updateGanttTask = useCallback(
    (task: GanttTask) => {
      commitState((prev) => localOperationsRepository.updateGanttTask(prev, task));
    },
    [commitState]
  );

  const upsertProductionOrder = useCallback(
    (order: ProductionOrder) => {
      commitState(
        (prev) => localOperationsRepository.upsertProductionOrder(prev, order),
        `سفارش تولید ${order.orderNumber} ذخیره شد.`
      );
    },
    [commitState]
  );

  const recordExecution = useCallback(
    (execution: OperationExecution) => {
      commitState(
        (prev) => localOperationsRepository.recordExecution(prev, execution),
        'گزارش تولید واقعی ثبت و مانده سفارش به‌روزرسانی شد.'
      );
    },
    [commitState]
  );

  const upsertCorrectiveAction = useCallback(
    (action: CorrectiveAction) => {
      commitState(
        (prev) => localOperationsRepository.upsertCorrectiveAction(prev, action),
        `اقدام اصلاحی «${action.title}» ثبت شد.`
      );
    },
    [commitState]
  );

  const resetAllToDemo = useCallback(() => {
    const seed = createSeedDatabaseState();
    setDb((prev) => {
      const next = { ...seed, preferences: { ...seed.preferences, theme: prev.preferences.theme } };
      PersistenceService.saveAppState(next);
      return next;
    });
    setUndoStack([]);
    pushToast('info', 'تمام داده‌ها به وضعیت اولیه کاربرگ مرجع MP 5-6-7 بازنشانی شد.');
  }, [pushToast]);

  const replaceDatabase = useCallback(
    (nextState: AppDatabaseState, toastText = 'داده‌ها با موفقیت بازیابی و جایگزین شدند.') => {
      setDb(nextState);
      PersistenceService.saveAppState(nextState);
      pushToast('success', toastText);
    },
    [pushToast]
  );

  const calculationMap = useMemo(() => {
    const map = new Map<
      string,
      { componentResults: ComponentCalculationResult[]; summary: ScenarioAggregationResult }
    >();
    for (const sc of db.scenarios) {
      map.set(
        sc.id,
        calculateScenarioPlan({
          scenarioId: sc.id,
          products: db.products,
          components: db.components,
          bomItems: db.bomItems,
          routings: db.routings,
          resources: db.resources,
          planItems: db.planItems,
          applyWasteAllowance: db.preferences.applyWasteAllowance,
        })
      );
    }
    return map;
  }, [
    db.scenarios,
    db.products,
    db.components,
    db.bomItems,
    db.routings,
    db.resources,
    db.planItems,
    db.preferences.applyWasteAllowance,
  ]);

  const activeScenarioId = db.preferences.activeScenarioId;
  const activeCalculations = useMemo(() => {
    return (
      calculationMap.get(activeScenarioId) ||
      calculationMap.values().next().value ||
      calculateScenarioPlan({
        scenarioId: activeScenarioId,
        products: db.products,
        components: db.components,
        bomItems: db.bomItems,
        routings: db.routings,
        resources: db.resources,
        planItems: db.planItems,
        applyWasteAllowance: db.preferences.applyWasteAllowance,
      })
    );
  }, [calculationMap, activeScenarioId, db]);

  const value: AppContextValue = {
    db,
    isHydrated,
    activeWorkspace,
    setActiveWorkspace,
    activeSubTab,
    setWorkspaceSubTab,
    theme: db.preferences.theme,
    toggleTheme,
    activeScenarioId,
    setActiveScenarioId,
    calculationMap,
    activeCalculations,
    commitState,
    undo,
    canUndo: undoStack.length > 0,
    upsertProductBundle,
    toggleArchiveProduct,
    updatePlanItem,
    duplicateScenario,
    renameScenario,
    resetScenarioToSeed,
    saveScenarioSnapshot,
    toggleWasteAllowance,
    updateResource,
    upsertRouting,
    reorderProductRouting,
    updateGanttTask,
    upsertProductionOrder,
    recordExecution,
    upsertCorrectiveAction,
    resetAllToDemo,
    replaceDatabase,
    formulaInspector,
    openFormulaInspector: (p) => setFormulaInspector(p),
    closeFormulaInspector: () => setFormulaInspector(null),
    isCommandPaletteOpen,
    setCommandPaletteOpen,
    isDataModalOpen,
    setDataModalOpen,
    toasts,
    pushToast,
    dismissToast,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
