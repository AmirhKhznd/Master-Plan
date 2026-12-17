import type {
  BOMItem,
  ComponentCalculationResult,
  PlannedProductionItem,
  Product,
  ProductComponent,
  Resource,
  RoutingOperation,
  ScenarioAggregationResult,
} from '../types/manufacturing';
import { calculateProductionQuantity } from './productionQuantityEngine';
import { calculateFabricRequirements } from './fabricRequirementsEngine';
import { calculateAccessoryRequirements } from './accessoryRequirementsEngine';
import { calculateCapacityRequirements } from './capacityEngine';
import {
  calculateAccessoriesBudgetSummary,
  calculateFabricCostBreakdown,
} from './costingEngine';

export interface ScenarioCalculationContext {
  scenarioId: string;
  products: Product[];
  components: ProductComponent[];
  bomItems: BOMItem[];
  routings: RoutingOperation[];
  resources: Resource[];
  planItems: PlannedProductionItem[];
  applyWasteAllowance: boolean;
}

export function evaluateWeeklyAllocation(
  weekly: PlannedProductionItem['weeklyAllocation'],
  componentTargetPieces: number
): {
  weeklyTotalAllocated: number;
  weeklyDelta: number;
  weeklyStatus: ComponentCalculationResult['weeklyStatus'];
} {
  const w1 = Math.max(0, Number(weekly.week1) || 0);
  const w2 = Math.max(0, Number(weekly.week2) || 0);
  const w3 = Math.max(0, Number(weekly.week3) || 0);
  const w4 = Math.max(0, Number(weekly.week4) || 0);
  const weeklyTotalAllocated = w1 + w2 + w3 + w4;
  const weeklyDelta = weeklyTotalAllocated - componentTargetPieces;

  let weeklyStatus: ComponentCalculationResult['weeklyStatus'] = 'balanced';
  if (componentTargetPieces === 0 && weeklyTotalAllocated === 0) {
    weeklyStatus = 'balanced';
  } else if (weeklyTotalAllocated === 0) {
    weeklyStatus = 'unallocated';
  } else if (weeklyDelta > 0.01) {
    weeklyStatus = 'over_allocated';
  } else if (weeklyDelta < -0.01) {
    weeklyStatus = 'partial';
  }

  return { weeklyTotalAllocated, weeklyDelta, weeklyStatus };
}

export function calculateScenarioPlan(ctx: ScenarioCalculationContext): {
  componentResults: ComponentCalculationResult[];
  summary: ScenarioAggregationResult;
} {
  const productById = new Map(ctx.products.map((p) => [p.id, p]));
  const componentById = new Map(ctx.components.map((c) => [c.id, c]));

  const scenarioPlanItems = ctx.planItems.filter(
    (item) => item.scenarioId === ctx.scenarioId && item.isActive
  );

  const componentResults: ComponentCalculationResult[] = [];
  const countedProducts = new Set<string>();
  let totalSingleModels = 0;
  let totalSetModels = 0;
  let totalPlannedPieces = 0;
  let totalSinglePieces = 0;
  let totalSetPieces = 0;
  const groupTotals: Record<string, number> = {};

  for (const planItem of scenarioPlanItems) {
    const product = productById.get(planItem.productId);
    const component = componentById.get(planItem.componentId);
    if (!product || !component || product.archived) continue;

    const prodQty = calculateProductionQuantity({
      product,
      component,
      plannedPacks: planItem.plannedPacks,
    });

    const fabricRes = calculateFabricRequirements({
      component,
      componentTargetPieces: prodQty.componentTargetPieces,
      piecesPerPack: prodQty.piecesPerPack,
    });

    const compBom = ctx.bomItems.filter(
      (b) => b.productId === product.id && b.componentId === component.id
    );
    const accRes = calculateAccessoryRequirements({
      bomItems: compBom,
      plannedProductPieces: prodQty.plannedProductPieces,
      applyWasteAllowance: ctx.applyWasteAllowance,
    });

    const compRoutings = ctx.routings.filter(
      (r) =>
        r.productId === product.id &&
        (!r.componentId || r.componentId === component.id)
    );
    const capRes = calculateCapacityRequirements({
      achievablePieces: fabricRes.achievablePieces,
      routings: compRoutings,
      resources: ctx.resources,
    });

    const weeklyEval = evaluateWeeklyAllocation(
      planItem.weeklyAllocation,
      prodQty.componentTargetPieces
    );

    const warnings = [...fabricRes.warnings];
    if (weeklyEval.weeklyStatus === 'over_allocated') {
      warnings.push(
        `تخصیص هفتگی به میزان ${Math.round(weeklyEval.weeklyDelta).toLocaleString('fa-IR')} قطعه از هدف ماهانه بیشتر است.`
      );
    }

    // Aggregate product-level planned counts once per product (or per primary row)
    // In Excel, for split sets, Col P is only non-zero on the lower/primary row (the row with product.rowIndex > 0)
    const isPrimaryProductRow =
      !product.hasSplitPattern || component.position !== 'upper';

    if (isPrimaryProductRow && !countedProducts.has(product.id) && prodQty.plannedProductPieces > 0) {
      countedProducts.add(product.id);
      if (product.productType === 'تک') totalSingleModels += 1;
      else totalSetModels += 1;

      totalPlannedPieces += prodQty.plannedProductPieces;
      if (product.productType === 'تک') totalSinglePieces += prodQty.plannedProductPieces;
      else totalSetPieces += prodQty.plannedProductPieces;

      groupTotals[product.group] =
        (groupTotals[product.group] || 0) + prodQty.plannedProductPieces;
    }

    componentResults.push({
      planItemId: planItem.id,
      productId: product.id,
      componentId: component.id,
      productName: product.name,
      componentName: component.name,
      productGroup: product.group,
      productType: product.productType,
      plannedPacks: planItem.plannedPacks,
      plannedProductPieces: isPrimaryProductRow ? prodQty.plannedProductPieces : 0,
      componentTargetPieces: prodQty.componentTargetPieces,
      stripsPerRoll: fabricRes.stripsPerRoll,
      piecesPerStrip: fabricRes.piecesPerStrip,
      piecesPerRoll: fabricRes.piecesPerRoll,
      requiredRollsExact: fabricRes.requiredRollsExact,
      requiredRollsRounded: fabricRes.requiredRollsRounded,
      achievablePieces: fabricRes.achievablePieces,
      achievablePacks: fabricRes.achievablePacks,
      fabricCost: fabricRes.fabricCost,
      threadPerPiece: accRes.threadPerPiece,
      threadTotal: accRes.threadTotal,
      accessoryTotals: accRes.accessoryTotals,
      cuttingHours: capRes.cuttingHours,
      sewingLinesPerPiece: capRes.sewingLinesPerPiece,
      sewingLineCapPerMin: capRes.sewingLineCapPerMin,
      sewingLineCapPerHour: capRes.sewingLineCapPerHour,
      sewingPieceCapPerMin: capRes.sewingPieceCapPerMin,
      sewingPieceCapPerHour: capRes.sewingPieceCapPerHour,
      sewingHours: capRes.sewingHours,
      ironingHours: capRes.ironingHours,
      externalServiceCosts: capRes.externalServiceCosts,
      weeklyTotalAllocated: weeklyEval.weeklyTotalAllocated,
      weeklyDelta: weeklyEval.weeklyDelta,
      weeklyStatus: weeklyEval.weeklyStatus,
      warnings,
      traces: {
        quantity: prodQty.trace,
        piecesPerRoll: fabricRes.traces.piecesPerRoll,
        rollsRounded: fabricRes.traces.rollsRounded,
        achievablePieces: fabricRes.traces.achievablePieces,
        fabricCost: fabricRes.traces.fabricCost,
        accessories: accRes.trace,
        sewing: capRes.sewingTrace,
      },
    });
  }

  const totalAchievablePieces = componentResults.reduce(
    (sum, r) => sum + r.achievablePieces,
    0
  );

  const fabricBreakdown = calculateFabricCostBreakdown(componentResults, componentById);

  // Baseline scenario 1 has 77,920 planned pieces. Scale lump-sum budget if planned pieces differ significantly,
  // preserving exact 2,872,000,000 when plannedPieces === 77920.
  const baselinePieces = 77920;
  const scaleFactor =
    totalPlannedPieces === baselinePieces
      ? 1
      : totalPlannedPieces > 0
      ? totalPlannedPieces / baselinePieces
      : 0;
  const accessoriesBudget = calculateAccessoriesBudgetSummary(
    componentResults,
    scaleFactor
  );

  const grandTotalMaterialsCost =
    fabricBreakdown.totalFabricWithRibbing +
    accessoriesBudget.totalAccessoriesAndPackaging;

  const totalServicesCost = componentResults.reduce(
    (sum, r) => sum + r.externalServiceCosts.totalServices,
    0
  );

  // Fabric Procurement Summary grouped by fabricType
  const fabricMap = new Map<
    string,
    { totalRolls: number; modes: Set<string>; totalCost: number }
  >();
  for (const res of componentResults) {
    const comp = componentById.get(res.componentId);
    if (!comp || res.requiredRollsRounded <= 0) continue;
    const entry = fabricMap.get(comp.fabricType) || {
      totalRolls: 0,
      modes: new Set<string>(),
      totalCost: 0,
    };
    entry.totalRolls += res.requiredRollsRounded;
    entry.modes.add(comp.procurementMode);
    entry.totalCost += res.fabricCost;
    fabricMap.set(comp.fabricType, entry);
  }

  const fabricProcurementSummary = Array.from(fabricMap.entries()).map(
    ([fabricType, data]) => ({
      fabricType,
      totalRolls: data.totalRolls,
      procurementMode:
        data.modes.size > 1
          ? ('mixed' as const)
          : data.modes.has('order')
          ? ('order' as const)
          : ('buy_ready' as const),
      totalCost: data.totalCost,
    })
  );

  // Capacity Summary
  const cuttingRes = ctx.resources.find((r) => r.department === 'cutting' && r.active);
  const sewingRes = ctx.resources.find(
    (r) => r.department === 'sewing_internal' && r.active
  );
  const ironingRes = ctx.resources.find((r) => r.department === 'ironing' && r.active);

  const monthlyShiftHours = (res?: Resource) =>
    res ? res.shiftHours * res.workingDaysPerMonth : 200; // 8 * 25 = 200 hours/month

  const cuttingHoursRequired = componentResults.reduce(
    (s, r) => s + (r.cuttingHours || 0),
    0
  );
  const internalSewingHoursRequired = componentResults.reduce(
    (s, r) => s + (r.sewingHours || 0),
    0
  );
  const ironingHoursRequired = componentResults.reduce(
    (s, r) => s + (r.ironingHours || 0),
    0
  );

  const cuttingHoursAvailable = monthlyShiftHours(cuttingRes);
  const internalSewingHoursAvailable = monthlyShiftHours(sewingRes);
  const ironingHoursAvailable = monthlyShiftHours(ironingRes);

  const overloadedResources: string[] = [];
  if (cuttingHoursRequired > cuttingHoursAvailable) overloadedResources.push('واحد برش');
  if (internalSewingHoursRequired > internalSewingHoursAvailable)
    overloadedResources.push('واحد دوخت داخل');
  if (ironingHoursRequired > ironingHoursAvailable) overloadedResources.push('واحد اتو');

  const weeklyTotals = scenarioPlanItems.reduce(
    (acc, item) => ({
      week1: acc.week1 + (Number(item.weeklyAllocation.week1) || 0),
      week2: acc.week2 + (Number(item.weeklyAllocation.week2) || 0),
      week3: acc.week3 + (Number(item.weeklyAllocation.week3) || 0),
      week4: acc.week4 + (Number(item.weeklyAllocation.week4) || 0),
    }),
    { week1: 0, week2: 0, week3: 0, week4: 0 }
  );

  return {
    componentResults,
    summary: {
      scenarioId: ctx.scenarioId,
      totalActiveModels: totalSingleModels + totalSetModels,
      totalSingleModels,
      totalSetModels,
      totalPlannedPieces,
      totalSinglePieces,
      totalSetPieces,
      totalAchievablePieces,
      totalPrimaryFabricCost: fabricBreakdown.totalPrimaryFabricCost,
      fabricBreakdown: {
        wovenCottonLinenCost: fabricBreakdown.wovenCottonLinenCost,
        singleJerseyCost: fabricBreakdown.singleJerseyCost,
        dedicatedRibbingCost: fabricBreakdown.dedicatedRibbingCost,
        fleeceAndSelanikCost: fabricBreakdown.fleeceAndSelanikCost,
        generalRibbing20PercentCost: fabricBreakdown.generalRibbing20PercentCost,
        totalFabricWithRibbing: fabricBreakdown.totalFabricWithRibbing,
      },
      accessoriesAndPackagingBudget: accessoriesBudget,
      grandTotalMaterialsCost,
      totalServicesCost,
      fabricProcurementSummary,
      groupTotals,
      capacitySummary: {
        cuttingHoursRequired,
        cuttingHoursAvailable,
        internalSewingHoursRequired,
        internalSewingHoursAvailable,
        ironingHoursRequired,
        ironingHoursAvailable,
        overloadedResources,
      },
      weeklyTotals,
    },
  };
}
