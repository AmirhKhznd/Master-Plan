import type {
  AppDatabaseState,
  BOMItem,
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
  Scenario,
  Workshop,
} from '../types/manufacturing';
import {
  loadAppState,
  saveAppState,
  saveLocalBackupSnapshot,
  loadLocalBackupSnapshot,
  validateImportedJson,
  type ImportValidationResult,
} from './indexedDbStorage';
import { createSeedDatabaseState } from '../data/seedWorkbookData';

/**
 * Repository Abstraction Layer
 * Currently backed by browser-local IndexedDB persistence.
 * Designed so future backend REST API adapters can replace storage calls
 * without rewriting UI components or calculation engines.
 */

export interface ProductRepository {
  getAll(state: AppDatabaseState): Product[];
  upsertProduct(
    state: AppDatabaseState,
    product: Product,
    components: ProductComponent[],
    bomItems: BOMItem[]
  ): AppDatabaseState;
  toggleArchive(state: AppDatabaseState, productId: string): AppDatabaseState;
}

export interface ResourceRepository {
  getResources(state: AppDatabaseState): Resource[];
  getWorkshops(state: AppDatabaseState): Workshop[];
  updateResource(state: AppDatabaseState, resource: Resource): AppDatabaseState;
  upsertRouting(state: AppDatabaseState, routing: RoutingOperation): AppDatabaseState;
  reorderProductRouting(
    state: AppDatabaseState,
    productId: string,
    orderedIds: string[]
  ): AppDatabaseState;
}

export interface PlanningRepository {
  updatePlanItem(state: AppDatabaseState, item: PlannedProductionItem): AppDatabaseState;
  duplicateScenario(
    state: AppDatabaseState,
    sourceScenarioId: string,
    newName: string
  ): AppDatabaseState;
  saveScenarioSnapshot(
    state: AppDatabaseState,
    scenarioId: string,
    snapshotName: string,
    totals: { planned: number; achievable: number; cost: number }
  ): AppDatabaseState;
}

export interface OperationsRepository {
  upsertProductionOrder(state: AppDatabaseState, order: ProductionOrder): AppDatabaseState;
  recordExecution(
    state: AppDatabaseState,
    execution: OperationExecution
  ): AppDatabaseState;
  upsertCorrectiveAction(
    state: AppDatabaseState,
    action: CorrectiveAction
  ): AppDatabaseState;
  updateGanttTask(state: AppDatabaseState, task: GanttTask): AppDatabaseState;
}

export const localProductRepository: ProductRepository = {
  getAll: (state) => state.products,
  upsertProduct: (state, product, components, bomItems) => {
    const exists = state.products.some((p) => p.id === product.id);
    const nextProducts = exists
      ? state.products.map((p) => (p.id === product.id ? product : p))
      : [...state.products, product];

    const otherComponents = state.components.filter((c) => c.productId !== product.id);
    const otherBom = state.bomItems.filter((b) => b.productId !== product.id);

    // Ensure plan items exist for new components across all scenarios
    const nextPlanItems = [...state.planItems];
    for (const comp of components) {
      for (const sc of state.scenarios) {
        const hasPlan = nextPlanItems.some(
          (pi) => pi.scenarioId === sc.id && pi.componentId === comp.id
        );
        if (!hasPlan) {
          nextPlanItems.push({
            id: `plan-${sc.id}-${comp.id}`,
            periodId: state.preferences.activePeriodId,
            scenarioId: sc.id,
            productId: product.id,
            componentId: comp.id,
            plannedPacks: 0,
            priority: 2,
            weeklyAllocation: { week1: 0, week2: 0, week3: 0, week4: 0 },
            isActive: true,
          });
        }
      }
    }

    return {
      ...state,
      products: nextProducts,
      components: [...otherComponents, ...components],
      bomItems: [...otherBom, ...bomItems],
      planItems: nextPlanItems,
    };
  },
  toggleArchive: (state, productId) => ({
    ...state,
    products: state.products.map((p) =>
      p.id === productId ? { ...p, archived: !p.archived } : p
    ),
  }),
};

export const localResourceRepository: ResourceRepository = {
  getResources: (state) => state.resources,
  getWorkshops: (state) => state.workshops,
  updateResource: (state, resource) => ({
    ...state,
    resources: state.resources.map((r) => (r.id === resource.id ? resource : r)),
  }),
  upsertRouting: (state, routing) => {
    const exists = state.routings.some((r) => r.id === routing.id);
    return {
      ...state,
      routings: exists
        ? state.routings.map((r) => (r.id === routing.id ? routing : r))
        : [...state.routings, routing],
    };
  },
  reorderProductRouting: (state, productId, orderedIds) => {
    const seqMap = new Map(orderedIds.map((id, idx) => [id, idx + 1]));
    return {
      ...state,
      routings: state.routings.map((r) =>
        r.productId === productId && seqMap.has(r.id)
          ? { ...r, sequence: seqMap.get(r.id)! }
          : r
      ),
    };
  },
};

export const localPlanningRepository: PlanningRepository = {
  updatePlanItem: (state, item) => ({
    ...state,
    planItems: state.planItems.map((pi) => (pi.id === item.id ? item : pi)),
  }),
  duplicateScenario: (state, sourceScenarioId, newName) => {
    const newId = `scenario-${Date.now()}`;
    const source = state.scenarios.find((s) => s.id === sourceScenarioId);
    const newScenario: Scenario = {
      id: newId,
      key: newId,
      name: newName,
      description: `کپی‌شده از ${source?.name ?? sourceScenarioId}`,
      isBaseline: false,
      createdAt: new Date().toISOString(),
      snapshots: [],
    };
    const clonedItems = state.planItems
      .filter((pi) => pi.scenarioId === sourceScenarioId)
      .map((pi) => ({
        ...pi,
        id: `plan-${newId}-${pi.componentId}`,
        scenarioId: newId,
      }));
    return {
      ...state,
      scenarios: [...state.scenarios, newScenario],
      planItems: [...state.planItems, ...clonedItems],
      preferences: { ...state.preferences, activeScenarioId: newId },
    };
  },
  saveScenarioSnapshot: (state, scenarioId, snapshotName, totals) => ({
    ...state,
    scenarios: state.scenarios.map((sc) =>
      sc.id === scenarioId
        ? {
            ...sc,
            snapshots: [
              ...(sc.snapshots || []),
              {
                id: `snap-${Date.now()}`,
                scenarioId,
                name: snapshotName,
                createdAt: new Date().toISOString(),
                totalPlannedPieces: totals.planned,
                totalAchievablePieces: totals.achievable,
                totalMaterialCost: totals.cost,
              },
            ],
          }
        : sc
    ),
  }),
};

export const localOperationsRepository: OperationsRepository = {
  upsertProductionOrder: (state, order) => {
    const exists = state.productionOrders.some((o) => o.id === order.id);
    return {
      ...state,
      productionOrders: exists
        ? state.productionOrders.map((o) => (o.id === order.id ? order : o))
        : [order, ...state.productionOrders],
    };
  },
  recordExecution: (state, execution) => {
    const updatedOrders = state.productionOrders.map((o) => {
      if (o.id !== execution.productionOrderId) return o;
      const nextCompleted = o.completedQuantity + execution.completedQuantity;
      const nextRejected = o.rejectedQuantity + execution.rejectedQuantity;
      const nextStatus =
        nextCompleted >= o.plannedQuantity ? ('completed' as const) : ('in_progress' as const);
      return {
        ...o,
        completedQuantity: nextCompleted,
        rejectedQuantity: nextRejected,
        status: nextStatus,
        actualStartDate: o.actualStartDate || execution.reportingDate,
        actualFinishDate:
          nextCompleted >= o.plannedQuantity ? execution.reportingDate : o.actualFinishDate,
        delayReason: execution.delayReason || o.delayReason,
      };
    });
    return {
      ...state,
      executions: [execution, ...state.executions],
      productionOrders: updatedOrders,
    };
  },
  upsertCorrectiveAction: (state, action) => {
    const exists = state.correctiveActions.some((a) => a.id === action.id);
    return {
      ...state,
      correctiveActions: exists
        ? state.correctiveActions.map((a) => (a.id === action.id ? action : a))
        : [action, ...state.correctiveActions],
    };
  },
  updateGanttTask: (state, task) => ({
    ...state,
    ganttTasks: state.ganttTasks.map((t) => (t.id === task.id ? task : t)),
  }),
};

export function exportScenarioCsv(
  results: ComponentCalculationResult[],
  scenarioName: string
): string {
  const headers = [
    'نام مدل',
    'جزء',
    'گروه',
    'نوع',
    'تعداد پک',
    'تیراژ هدف جزء',
    'قطعات هر طاقه',
    'طاقه دقیق',
    'طاقه گردشده',
    'تیراژ واقعی (AJ)',
    'هزینه پارچه (تومان)',
    'هفته ۱',
    'هفته ۲',
    'هفته ۳',
    'هفته ۴',
  ];
  const rows = results.map((r) => [
    r.productName,
    r.componentName,
    r.productGroup,
    r.productType,
    r.plannedPacks,
    r.componentTargetPieces,
    r.piecesPerRoll?.toFixed(2) ?? '',
    r.requiredRollsExact?.toFixed(2) ?? '',
    r.requiredRollsRounded,
    r.achievablePieces.toFixed(2),
    r.fabricCost,
    r.weeklyTotalAllocated,
    '',
    '',
    '',
  ]);
  const csvBody = [headers, ...rows]
    .map((line) =>
      line.map((cell) => `"${String(cell ?? '').replace(/"/g, '""')}"`).join(',')
    )
    .join('\n');
  return `\uFEFF# ${scenarioName}\n${csvBody}`;
}

export const PersistenceService = {
  loadAppState,
  saveAppState,
  saveLocalBackupSnapshot,
  loadLocalBackupSnapshot,
  validateImportedJson,
  createSeedDatabaseState,
};
