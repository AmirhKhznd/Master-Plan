import type {
  AppDatabaseState,
  OptimizationInputModel,
} from '../types/manufacturing';
import { calculateScenarioPlan } from './aggregationEngine';

/**
 * Prepares a clean, solver-agnostic Optimization Input Model
 * for future mathematical optimization / MILP / CP-SAT solvers.
 * Does NOT run an optimization solver in this release.
 */
export function buildOptimizationInputModel(
  state: AppDatabaseState,
  scenarioId: string
): OptimizationInputModel {
  const { componentResults } = calculateScenarioPlan({
    scenarioId,
    products: state.products,
    components: state.components,
    bomItems: state.bomItems,
    routings: state.routings,
    resources: state.resources,
    planItems: state.planItems,
    applyWasteAllowance: state.preferences.applyWasteAllowance,
  });

  const activePeriod =
    state.periods.find((p) => p.id === state.preferences.activePeriodId) ||
    state.periods[0];

  const planById = new Map(state.planItems.map((p) => [p.id, p]));

  return {
    schemaVersion: '1.0.0-opt-ready',
    generatedAt: new Date().toISOString(),
    periodId: activePeriod?.id ?? 'period-shahrivar',
    scenarioId,
    note: 'مدل ورودی استاندارد جهت اتصال به حل‌گرهای بهینه‌سازی آتی (MILP / CP-SAT). در این نسخه حل‌گر خودکار فعال نیست.',
    demands: componentResults
      .filter((r) => r.componentTargetPieces > 0)
      .map((r) => ({
        productId: r.productId,
        componentId: r.componentId,
        targetPieces: r.componentTargetPieces,
        priority: planById.get(r.planItemId)?.priority ?? 2,
      })),
    resources: state.resources
      .filter((r) => r.active)
      .map((r) => ({
        id: r.id,
        name: r.name,
        monthlyCapacityHours: r.shiftHours * r.workingDaysPerMonth,
      })),
    workshops: state.workshops
      .filter((w) => w.active)
      .map((w) => ({
        id: w.id,
        name: w.name,
        capabilities: w.capabilities,
        leadTimeDays: w.leadTimeDays,
      })),
    routings: state.routings.map((r) => ({
      productId: r.productId,
      operationName: r.operationName,
      category: r.category,
      unitCost: r.costPerPiece,
    })),
    weeklyBounds: {
      weekCount: activePeriod?.weeks.length ?? 4,
      perWeekWorkDays: activePeriod?.weeks.map((w) => w.workingDays) ?? [6, 6, 6, 7],
    },
  };
}
