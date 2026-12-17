import test from 'node:test';
import assert from 'node:assert/strict';
import { createSeedDatabaseState } from '../data/seedWorkbookData';
import { calculateScenarioPlan, evaluateWeeklyAllocation } from './aggregationEngine';
import { validateExcelParity } from './calculationValidation';
import { calculateFabricRequirements } from './fabricRequirementsEngine';
import { calculateProductionQuantity } from './productionQuantityEngine';
import { calculateAccessoryRequirements } from './accessoryRequirementsEngine';
import { buildOptimizationInputModel } from './optimizationModel';

test('Excel MP 5-6-7 Scenario 1 full parity suite', () => {
  const db = createSeedDatabaseState();
  const { componentResults, summary } = calculateScenarioPlan({
    scenarioId: 'scenario-1',
    products: db.products,
    components: db.components,
    bomItems: db.bomItems,
    routings: db.routings,
    resources: db.resources,
    planItems: db.planItems,
    applyWasteAllowance: false,
  });

  const parityChecks = validateExcelParity(summary, componentResults);
  for (const check of parityChecks) {
    assert.equal(
      check.passed,
      true,
      `Parity failed for ${check.label}: expected ${check.excelValue}, got ${check.calculatedValue}`
    );
  }

  assert.equal(summary.totalActiveModels, 37);
  assert.equal(summary.totalSingleModels, 17);
  assert.equal(summary.totalSetModels, 20);
  assert.equal(summary.totalPlannedPieces, 77920);
  assert.ok(Math.abs(summary.totalAchievablePieces - 83076.08499762726) < 1e-6);
  assert.equal(summary.totalPrimaryFabricCost, 40418400000);
  assert.equal(summary.fabricBreakdown.totalFabricWithRibbing, 47040350000);
  assert.equal(summary.grandTotalMaterialsCost, 49912350000);
});

test('Excel INT(AH)+1 rule vs CEILING on exact integer roll requirements', () => {
  const db = createSeedDatabaseState();
  const comp162 = db.components.find((c) => c.sourceRow === 162)!;
  const res = calculateFabricRequirements({
    component: comp162,
    componentTargetPieces: 2880,
    piecesPerPack: 36,
  });

  // AH = 2880 / 60 = 48.0 exact integer -> Excel INT(48)+1 = 49
  assert.equal(res.requiredRollsExact, 48);
  assert.equal(res.requiredRollsRounded, 49);
  assert.equal(res.achievablePieces, 2940);
});

test('Zero and missing inputs do not propagate NaN', () => {
  const db = createSeedDatabaseState();
  const prod = db.products[0];
  const comp = { ...db.components[0], patternLengthM: 0, manualPiecesPerRoll: null };
  const qty = calculateProductionQuantity({ product: prod, component: comp, plannedPacks: 0 });
  assert.equal(qty.plannedProductPieces, 0);

  const fab = calculateFabricRequirements({
    component: comp,
    componentTargetPieces: 0,
    piecesPerPack: qty.piecesPerPack,
  });
  assert.equal(fab.requiredRollsExact, 0);
  assert.equal(fab.requiredRollsRounded, 0);
  assert.equal(fab.achievablePieces, 0);
  assert.equal(Number.isNaN(fab.fabricCost), false);

  const fabMissing = calculateFabricRequirements({
    component: comp,
    componentTargetPieces: 1000,
    piecesPerPack: 24,
  });
  assert.equal(fabMissing.piecesPerRoll, null);
  assert.equal(fabMissing.requiredRollsExact, null);
  assert.equal(fabMissing.requiredRollsRounded, 0);
  assert.ok(fabMissing.warnings.length > 0);
});

test('Accessory waste allowance defaults to off and separates legacy consumption', () => {
  const bom = [
    {
      id: 'b1',
      productId: 'p1',
      componentId: 'c1',
      materialId: 'mat-thread',
      materialName: 'نخ دوخت',
      category: 'accessory' as const,
      unit: 'متر',
      consumptionPerPiece: 500,
      stitchLineCount: 50,
      threadPerLine: 10,
      wasteAllowancePercent: 10,
    },
  ];
  const off = calculateAccessoryRequirements({
    bomItems: bom,
    plannedProductPieces: 1200,
    applyWasteAllowance: false,
  });
  assert.equal(off.threadPerPiece, 500);
  assert.equal(off.threadTotal, 600000);
  assert.equal(off.accessoryTotals[0].legacyQty, 600000);
  assert.equal(off.accessoryTotals[0].withWasteQty, 600000);

  const on = calculateAccessoryRequirements({
    bomItems: bom,
    plannedProductPieces: 1200,
    applyWasteAllowance: true,
  });
  assert.equal(on.threadTotal, 660000);
  assert.equal(on.accessoryTotals[0].legacyQty, 600000);
  assert.equal(on.accessoryTotals[0].withWasteQty, 660000);
});

test('Weekly allocation validation prevents silent clamping and reports exact excess/partial', () => {
  const over = evaluateWeeklyAllocation(
    { week1: 400, week2: 400, week3: 400, week4: 200 },
    1200
  );
  assert.equal(over.weeklyStatus, 'over_allocated');
  assert.equal(over.weeklyDelta, 200);
  assert.equal(over.weeklyTotalAllocated, 1400);

  const partial = evaluateWeeklyAllocation(
    { week1: 300, week2: 300, week3: 0, week4: 0 },
    1200
  );
  assert.equal(partial.weeklyStatus, 'partial');
  assert.equal(partial.weeklyDelta, -600);

  const balanced = evaluateWeeklyAllocation(
    { week1: 300, week2: 300, week3: 300, week4: 300 },
    1200
  );
  assert.equal(balanced.weeklyStatus, 'balanced');
  assert.equal(balanced.weeklyDelta, 0);
});

test('Scenario 2 produces independent higher planned production without mutating Scenario 1', () => {
  const db = createSeedDatabaseState();
  const s1 = calculateScenarioPlan({
    scenarioId: 'scenario-1',
    products: db.products,
    components: db.components,
    bomItems: db.bomItems,
    routings: db.routings,
    resources: db.resources,
    planItems: db.planItems,
    applyWasteAllowance: false,
  });
  const s2 = calculateScenarioPlan({
    scenarioId: 'scenario-2',
    products: db.products,
    components: db.components,
    bomItems: db.bomItems,
    routings: db.routings,
    resources: db.resources,
    planItems: db.planItems,
    applyWasteAllowance: false,
  });

  assert.equal(s1.summary.totalPlannedPieces, 77920);
  assert.equal(s2.summary.totalPlannedPieces, 83330);
  assert.ok(s2.summary.totalPrimaryFabricCost > s1.summary.totalPrimaryFabricCost);
});

test('Optimization Input Model exports valid solver-ready structure', () => {
  const db = createSeedDatabaseState();
  const opt = buildOptimizationInputModel(db, 'scenario-1');
  assert.equal(opt.demands.length, 43); // 37 products, 6 split sets with 2 components each = 43 component rows
  assert.equal(opt.resources.length, 3);
  assert.equal(opt.workshops.length, 19);
  assert.deepEqual(opt.weeklyBounds.perWeekWorkDays, [6, 6, 6, 7]);
});
