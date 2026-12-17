import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { createSeedDatabaseState } = require('../data/seedWorkbookData.js');
const { SOURCE_FIELD_REGISTRY } = require('../data/sourceFieldRegistry.js');
const { calculateScenarioPlan, evaluateWeeklyStatus, allocateMonthlyToWeeks } = require('./aggregationEngine.js');
const { calculateComponentBomRequirements } = require('./accessoryRequirementsEngine.js');
const { computeResourceCapacities } = require('./capacityEngine.js');
const { validateExcelParity } = require('./calculationValidation.js');
const { generateOptimizationModel } = require('./optimizationModel.js');
const { validateImportedJson } = require('../repositories/indexedDbStorage.js');
const { exportScenarioCsv } = require('../repositories/appRepositories.js');

test('1. Scenario 1 seed state preserves all 37 active products and 43 component rows + Data!D10:BC47', () => {
  const db = createSeedDatabaseState();
  assert.equal(db.products.length, 37);
  assert.equal(db.components.length, 43);
  assert.equal(db.workshops.length, 20);
  assert.equal(db.seasonalityCalendar.length, 12);
  const res = calculateScenarioPlan(db, 'scenario-1');
  assert.equal(res.summary.totalActiveModels, 37);
  assert.equal(res.summary.totalPlannedPieces, 77920);
  assert.equal(res.componentResults.length, 43);
});

test('2. Scenario 1 exact INT(AH)+1 parity (Row 33 AH=48.0 -> AI=49) & manual AG models', () => {
  const db = createSeedDatabaseState();
  const res = calculateScenarioPlan(db, 'scenario-1');
  const row33 = res.componentResults.find((r) => r.productId === 'prod-33');
  assert.ok(row33);
  assert.equal(Math.round(row33.requiredRollsExact), 48);
  assert.equal(row33.requiredRollsRounded, 49);

  const mostafa = res.componentResults.find((r) => r.productId === 'prod-14');
  assert.ok(mostafa);
  assert.equal(mostafa.piecesPerRoll, 75);
  assert.ok(Number.isFinite(mostafa.requiredRollsRounded));
});

test('3. Split-set standard half multiplier vs legacyFullSetTargetMultiplier & independent component OPC', () => {
  const db = createSeedDatabaseState();
  const res = calculateScenarioPlan(db, 'scenario-1');

  const set7Upper = res.componentResults.find((r) => r.componentId === 'comp-123');
  const set7Lower = res.componentResults.find((r) => r.componentId === 'comp-124');
  assert.equal(set7Upper.plannedProductPieces, 2560);
  assert.equal(set7Upper.componentTargetPieces, 1280);
  assert.equal(set7Lower.componentTargetPieces, 1280);

  const legacyUpper = res.componentResults.find((r) => r.componentId === 'comp-144');
  const legacyLower = res.componentResults.find((r) => r.componentId === 'comp-145');
  assert.equal(legacyUpper.componentTargetPieces, 2560);
  assert.equal(legacyLower.componentTargetPieces, 2560);

  // Verify independent OPC routings exist for both upper & lower components of split-set prod-7
  const upperRoutes = db.routings.filter((r) => r.productId === 'prod-7' && r.componentId === 'comp-123');
  const lowerRoutes = db.routings.filter((r) => r.productId === 'prod-7' && r.componentId === 'comp-124');
  assert.ok(upperRoutes.length >= 3);
  assert.ok(lowerRoutes.length >= 2);
  assert.notEqual(upperRoutes[0].id, lowerRoutes[0].id);
});

test('4. Exact Excel MP 5-6-7 AM183-AM193 financial parity (49,912,350,000 Toman) & Scenario 2 O=N+5', () => {
  const db = createSeedDatabaseState();
  const res1 = calculateScenarioPlan(db, 'scenario-1');
  const res2 = calculateScenarioPlan(db, 'scenario-2');

  assert.equal(res1.summary.totalPrimaryFabricCost, 40418400000);
  assert.equal(res1.summary.fabricBreakdown.wovenCottonCost, 4813950000);
  assert.equal(res1.summary.fabricBreakdown.singleJerseyCost, 698250000);
  assert.equal(res1.summary.fabricBreakdown.dedicatedRibbingCost, 1796450000);
  assert.equal(res1.summary.fabricBreakdown.fleeceAndSelanikCost, 33109750000);
  assert.equal(res1.summary.fabricBreakdown.linenCost, 472500000);
  assert.equal(res1.summary.fabricBreakdown.generalRibbing20PercentCost, 6621950000);
  assert.equal(res1.summary.fabricBreakdown.totalFabricWithRibbing, 47040350000);
  assert.equal(res1.summary.accessoriesAndPackagingBudget.totalAccessoriesAndPackagingCost, 2872000000);
  assert.equal(res1.summary.grandTotalMaterialsCost, 49912350000);

  const checks = validateExcelParity(res1.summary, res1.componentResults, res2.summary, res2.componentResults);
  assert.equal(checks.length, 15);
  assert.ok(checks.every((c) => c.passed));
});

test('5. Thread BOM row 1 calculation (AQ184=600,000), no double-counting, and dynamic extra BOM cost', () => {
  const db = createSeedDatabaseState();
  const bomRow1 = db.bomItems.filter((b) => b.componentId === 'comp-117');
  bomRow1[0].wasteAllowancePercent = 10;
  const noWaste = calculateComponentBomRequirements(bomRow1, 1200, false, db.materials);
  const withWaste = calculateComponentBomRequirements(bomRow1, 1200, true, db.materials);
  assert.equal(noWaste.threadTotalUnits, 600000);
  assert.equal(withWaste.threadTotalUnits, 660000);
  assert.equal(noWaste.extraBomCost, 0);

  const extraBom = [
    ...bomRow1,
    { id: 'bom-custom-zip', componentId: 'comp-117', materialId: 'mat-zip', materialName: 'زیپ', unit: 'عدد', consumptionPerPiece: 2, wasteAllowancePercent: 0 },
  ];
  const withCustom = calculateComponentBomRequirements(extraBom, 100, false, db.materials);
  assert.equal(withCustom.extraBomCost, 100 * 2 * 12000);
});

test('6. Provenance-aware CR Capacity: verified Excel vs missing empty rows vs assumed mode + Nominal/Effective capacity', () => {
  const db = createSeedDatabaseState();
  const resDefault = calculateScenarioPlan(db, 'scenario-1');
  const row1 = resDefault.componentResults.find((r) => r.productId === 'prod-1');
  const row2 = resDefault.componentResults.find((r) => r.productId === 'prod-2');

  // Row 117 has verified Excel rates (CM117 & EU117 = 5.16548...)
  assert.ok(row1);
  assert.equal(row1.cuttingProvenance, 'excel_source');
  assert.equal(row1.sewingProvenance, 'excel_source');
  assert.ok(Math.abs(row1.cuttingHours - row1.achievablePieces / 300) < 0.001);
  const expectedPiecePerHr = (30 * 3.2 * 60) / 23;
  assert.ok(Math.abs(row1.sewingHours - row1.achievablePieces / expectedPiecePerHr) < 0.001);
  assert.ok(Math.abs(resDefault.summary.capacitySummary.verifiedSewingHoursRequired - 5.16548463356974) < 0.01);

  // Row 118 has empty cutting/sewing rates in Excel -> missing by default, calculated when includeSuggestedCrAssumptions=true
  assert.ok(row2);
  assert.equal(row2.cuttingHours, null);
  assert.equal(row2.cuttingProvenance, 'missing');

  db.preferences.includeSuggestedCrAssumptions = true;
  const resAssumed = calculateScenarioPlan(db, 'scenario-1');
  const row2Assumed = resAssumed.componentResults.find((r) => r.productId === 'prod-2');
  assert.ok(row2Assumed.cuttingHours > 0);
  assert.equal(row2Assumed.cuttingProvenance, 'assumption');

  // Nominal vs effective capacity reduction when availability < 100%
  const sewRes = db.resources.find((r) => r.id === 'res-sewing-internal');
  const fullCap = computeResourceCapacities(sewRes, db.periods[0]);
  const reducedCap = computeResourceCapacities({ ...sewRes, availabilityPercent: 90, setupTimeMinutesPerBatch: 30 }, db.periods[0]);
  assert.ok(reducedCap.effectiveMonthlyHours < fullCap.nominalMonthlyHours);
});

test('7. Shahrivar 31-day calendar, priority-capacity weekly allocator, and LP model output', () => {
  const db = createSeedDatabaseState();
  assert.equal(db.periods[0].totalCalendarDays, 31);
  assert.deepEqual(db.periods[0].holidayDays, [7, 14, 21, 28, 30, 31]);

  const status = evaluateWeeklyStatus({ week1: 500, week2: 500, week3: 300, week4: 100 }, 1200);
  assert.equal(status.status, 'over_allocated');
  assert.equal(status.delta, 200);

  const alloc = allocateMonthlyToWeeks(db, 'scenario-1', 'priority_capacity_balanced');
  assert.equal(alloc.allocationsByPlanId.size, 43);
  for (const w of alloc.allocationsByPlanId.values()) {
    assert.ok(w.week1 >= 0 && w.week2 >= 0 && w.week3 >= 0 && w.week4 >= 0);
  }

  const res = calculateScenarioPlan(db, 'scenario-1');
  const opt = generateOptimizationModel(db, 'scenario-1', res);
  assert.equal(opt.variablesCount, 43);
  assert.equal(opt.constraints.cuttingCapacityHours, 200);
});

test('8. Procurement breakdown, CSV export, CJ demo exclusion, Registry coverage & JSON validation', () => {
  const db = createSeedDatabaseState();
  const resWithDemo = calculateScenarioPlan(db, 'scenario-1');
  assert.ok(resWithDemo.summary.fabricProcurementTotals.totalRolls > 500);
  assert.ok(resWithDemo.summary.fabricProcurementTotals.buyReadyRolls > 0);
  assert.ok(resWithDemo.summary.fabricProcurementTotals.orderRolls > 0);
  assert.ok(resWithDemo.summary.cjTotalProduced > 0);

  // Turning off demo operational data zeroes demo execution contribution in CJ
  db.preferences.showDemoOperationalData = false;
  const resNoDemo = calculateScenarioPlan(db, 'scenario-1');
  assert.equal(resNoDemo.summary.cjTotalProduced, 0);

  // CSV contains CJ and CR provenance columns
  const csv = exportScenarioCsv(resWithDemo.componentResults, 'سناریو ۱');
  assert.ok(csv.includes('تولید واقعی ثبت‌شده (CJ)'));
  assert.ok(csv.includes('داده ناکافی'));

  // Registry covers both MP 5-6-7 and Data worksheets
  const sheets = new Set(SOURCE_FIELD_REGISTRY.map((f) => f.sheet));
  assert.ok(sheets.has('MP 5-6-7') && sheets.has('Data'));

  const validCheck = validateImportedJson(JSON.stringify(db));
  assert.equal(validCheck.ok, true);

  const brokenRef = JSON.stringify({
    products: [{ id: 'p1', name: 'A' }],
    components: [{ id: 'c1', productId: 'missing-p' }],
    planItems: [],
  });
  const badCheck = validateImportedJson(brokenRef);
  assert.equal(badCheck.ok, false);
});

test('9. Store single source of truth: split-set pack coupling, O=N+5 sync/detach, executions->CJ/Gantt & PDCA audit trail', async () => {
  require('./productionQuantityEngine.js');
  require('./fabricRequirementsEngine.js');
  require('./accessoryRequirementsEngine.js');
  require('./capacityEngine.js');
  require('./costingEngine.js');
  require('./procurementEngine.js');
  require('./aggregationEngine.js');
  require('./calculationValidation.js');
  require('./optimizationModel.js');
  require('../data/sourceFieldRegistry.js');
  require('../data/seedWorkbookData.js');
  require('../repositories/indexedDbStorage.js');
  require('../state/store.js');

  const store = globalThis.MP.store;
  await store.initStore();

  // Split-set product prod-7 has comp-123 and comp-124; updating plannedPacks on one couples the sibling
  const s1Upper = store.state.db.planItems.find((pi) => pi.scenarioId === 'scenario-1' && pi.componentId === 'comp-123');
  const s2UpperBefore = store.state.db.planItems.find((pi) => pi.scenarioId === 'scenario-2' && pi.componentId === 'comp-123');
  assert.equal(s2UpperBefore.plannedPacks, s1Upper.plannedPacks + 5);

  store.updatePlanItem({ ...s1Upper, plannedPacks: 90 });
  const s1LowerAfter = store.state.db.planItems.find((pi) => pi.scenarioId === 'scenario-1' && pi.componentId === 'comp-124');
  const s2UpperSynced = store.state.db.planItems.find((pi) => pi.scenarioId === 'scenario-2' && pi.componentId === 'comp-123');
  assert.equal(s1LowerAfter.plannedPacks, 90);
  assert.equal(s2UpperSynced.plannedPacks, 95);

  // Manual edit to Scenario 2 detaches derived_plus_5 -> independent
  store.updatePlanItem({ ...s2UpperSynced, plannedPacks: 111 });
  const sc2 = store.state.db.scenarios.find((s) => s.id === 'scenario-2');
  assert.equal(sc2.scenarioMode, 'independent');

  // Recording execution updates order completedQuantity, Gantt actualQuantity, and CJ calculation
  const targetOrder = store.state.db.productionOrders[0];
  assert.ok(targetOrder);
  const beforeDone = targetOrder.completedQuantity;
  store.recordProductionExecution({
    orderId: targetOrder.id,
    weekIndex: 2,
    executionDate: '1404/06/16',
    producedQty: 150,
    rejectedQty: 5,
    reworkQty: 2,
    operatorName: 'اپراتور تست',
  });
  const afterOrder = store.state.db.productionOrders.find((o) => o.id === targetOrder.id);
  assert.equal(afterOrder.completedQuantity, beforeDone + 150);

  // Add a real user order (isDemo: false) then clear demo records
  store.addProductionOrder({
    productId: 'prod-1',
    componentId: 'comp-117',
    operationId: 'op-cutting',
    operationName: 'برش',
    operationCategory: 'cutting',
    resourceId: 'res-cutting',
    resourceOrWorkshopName: 'واحد برش داخلی (یل کیدز)',
    plannedQuantity: 500,
    plannedStartDate: '1404/06/02',
    plannedFinishDate: '1404/06/08',
    priority: 1,
  });
  store.clearDemoOperationalData();
  const remainingOrders = store.state.db.productionOrders;
  assert.equal(remainingOrders.some((o) => o.isDemo), false);
  assert.equal(remainingOrders.length, 1);

  // PDCA history audit log increments on save
  store.saveCorrectiveAction({
    id: 'pdca-test-1',
    title: 'تست چرخه بهبود',
    pdcaStage: 'plan',
    status: 'open',
    owner: 'مهندس تست',
    dueDate: '1404/06/25',
    description: 'ثبت آزمایشی',
  });
  const savedPdca = store.state.db.correctiveActions.find((c) => c.id === 'pdca-test-1');
  assert.equal(savedPdca.history.length, 1);
});

