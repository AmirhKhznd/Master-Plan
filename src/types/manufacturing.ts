/**
 * Enterprise Manufacturing Planning & Control System (Master Plan - MP)
 * Normalized Domain Model & Type Definitions
 */

export type ThemeMode = 'dark' | 'light';

export type WorkspaceId =
  | 'master-data'
  | 'planning'
  | 'gantt'
  | 'operations'
  | 'dashboards';

export type ProductType = 'تک' | 'ست';
export type ProductGroup = 'پسرانه' | 'دخترانه' | 'اسپورت' | 'آزاد';
export type ProductSubGroup =
  | 'خانگی'
  | 'دورس بیرونی'
  | 'کتانی یا لی'
  | 'محصول تک'
  | 'بیرونی'
  | '';

export type FabricPurchaseUnit = 'کیلو' | 'متری';
export type LayerMode = 1 | 2; // 1 = تک لا, 2 = دو لا
export type DifficultyLevel = 'آسان' | 'متوسط' | 'سخت';
export type SewingCategory = 'کتان' | 'دورس' | 'سلانیک' | 'کشبافت' | 'پنبه یکرو';
export type FieldSemanticClass =
  | 'user_input'
  | 'derived_output'
  | 'source_constant'
  | 'conditional_input'
  | 'reference_data'
  | 'aggregated_output';

export interface Product {
  id: string;
  rowIndex: number; // Original workbook row reference (1..81 or custom)
  group: ProductGroup;
  subGroup: ProductSubGroup;
  name: string;
  productType: ProductType;
  piecesPerProduct: number; // Col H: 1 for تک, 2 for ست
  modelCount: number; // Col I
  sizeCount: number; // Col J
  sizeNames: string[]; // Col K
  colorCount: number; // Col L
  colorNames: string[]; // Col M
  hasSplitPattern: boolean; // True when ست has separate upper/lower components (Col G)
  archived: boolean;
  notes?: string;
  sourceWorksheet?: string;
  sourceRow?: number;
}

export interface ProductComponent {
  id: string;
  productId: string;
  name: string; // e.g., 'بلوز دورس (بالا)', 'شلوار کتان (پایین)', or 'قطعه اصلی'
  position: 'upper' | 'lower' | 'single';
  // Fabric & marker specs (Cols W..AL)
  fabricType: string; // Col W
  purchaseUnit: FabricPurchaseUnit; // Col X
  fabricWidthM: number | null; // Col Y
  rollWeightKg: number | null; // Col Z
  rollLengthM: number | null; // Col AA
  patternLengthM: number | null; // Col AB
  piecesPerMarker: number | null; // Col AD (پلات)
  layerMode: LayerMode; // Col AE (1=تک لا, 2=دو لا)
  manualPiecesPerRoll: number | null; // Col AG override when AB/AD missing (e.g. کت مصطفی=75, پولوشرت=120/80)
  fabricUnitPrice: number; // Col AL (تومان per کیلو or متر)
  procurementMode: 'buy_ready' | 'order' | 'unset'; // Col CD / CE
  // Excel anomaly preservation: in rows 144-145 (کراب دامن بلند کتان), Excel did not divide set target by 2
  legacyFullSetTargetMultiplier?: boolean;
  sourceRow?: number;
}

export type MaterialCategory = 'fabric' | 'accessory' | 'trim' | 'packaging';

export interface Material {
  id: string;
  code: string;
  name: string;
  category: MaterialCategory;
  unit: string;
  unitCost: number;
  suppliers: string[];
  sourceColumnGroup?: string;
}

export interface BOMItem {
  id: string;
  productId: string;
  componentId: string;
  materialId: string;
  materialName: string;
  category: MaterialCategory;
  unit: string;
  consumptionPerPiece: number;
  // Thread-specific sub-inputs (Cols AN, AO -> AP = AN * AO)
  stitchLineCount?: number; // Col AN
  threadPerLine?: number; // Col AO
  // New application feature: optional waste allowance (defaults to 0, never alters legacy math unless explicitly applied)
  wasteAllowancePercent: number;
  sourceColumn?: string;
}

export type OperationCategory =
  | 'cutting'
  | 'embroidery'
  | 'printing'
  | 'laser'
  | 'dyeing'
  | 'pressing'
  | 'buttonhole'
  | 'piping'
  | 'washing'
  | 'sewing'
  | 'ironing';

export interface OperationDefinition {
  id: string;
  code: string;
  name: string;
  category: OperationCategory;
  defaultUnit: string;
  isInternalCapable: boolean;
  isExternalCapable: boolean;
  sourceColumnGroup: string;
}

export interface RoutingOperation {
  id: string;
  productId: string;
  componentId?: string;
  sequence: number;
  operationId: string;
  operationName: string;
  category: OperationCategory;
  executionMode: 'internal' | 'external';
  resourceId?: string;
  preferredWorkshopIds: string[];
  difficulty: DifficultyLevel;
  // Cutting/Ironing/Sewing rate attributes
  piecesPerHour?: number; // Cutting CL, Ironing FN
  stitchLinesPerPiece?: number; // Sewing EP (تعداد خط دوخت هر قطعه)
  // Service attributes
  bodyPart?: 'بالاتنه' | 'پایین‌تنه' | 'کامل';
  laserDetails?: { zipperPull: boolean; cordSocket: boolean; button: boolean };
  leadTimeDays: number;
  costPerPiece: number;
  allocatedInternalFlag?: 0 | 1; // Col EV
}

export interface Resource {
  id: string;
  name: string;
  department: 'cutting' | 'sewing_internal' | 'ironing';
  workerCount: number;
  helperCount?: number;
  tableCount?: number;
  machineCount?: number;
  ratePerWorkerPerMinute?: number; // e.g. 3.2 خط/دقیقه
  ratePerWorkerPerHour?: number; // e.g. 125 برش/ساعت, 100/75 اتو/ساعت
  totalHourlyLineCapacity?: number; // e.g. 5760 خط/ساعت
  totalHourlyPieceCapacity?: number; // e.g. 300 or 375 برش, 450 اتو
  shiftHours: number; // 8
  workingDaysPerMonth: number; // 25
  active: boolean;
  notes?: string;
}

export interface Workshop {
  id: string;
  name: string;
  location: string;
  capabilities: OperationCategory[];
  sewingSpecialty?: 'کتان' | 'دورس' | 'هر دو';
  monthlyCapacityPieces?: number;
  leadTimeDays: number;
  active: boolean;
}

export interface PlanningPeriod {
  id: string;
  code: string; // e.g. 'MP-1404-06'
  name: string; // e.g. 'شهریور (ماه ۶) - برنامه ۵-۶-۷'
  monthNumber: number; // 5, 6, 7
  target3MonthPieces: number; // 300,000
  targetMonthlySalesPieces: number; // 100,000
  internalSewingWorkers: number; // 30 in Shahrivar
  internalSewingMonthlyCapacity: number; // 30,000
  weeks: WeeklyBucketMeta[];
}

export interface WeeklyBucketMeta {
  weekIndex: 1 | 2 | 3 | 4;
  label: string;
  startDateLabel?: string;
  endDateLabel?: string;
  workingDays: number;
}

export interface Scenario {
  id: string;
  key: 'scenario_1' | 'scenario_2' | string;
  name: string; // e.g. 'سناریو ۱ — پلن A (واقع‌بینانه)'
  description: string;
  isBaseline: boolean;
  createdAt: string;
  snapshots?: ScenarioSnapshot[];
}

export interface ScenarioSnapshot {
  id: string;
  scenarioId: string;
  name: string;
  createdAt: string;
  totalPlannedPieces: number;
  totalAchievablePieces: number;
  totalMaterialCost: number;
}

export interface WeeklyAllocation {
  week1: number; // Pieces or priority weight (source cols CF..CI)
  week2: number;
  week3: number;
  week4: number;
}

export interface PlannedProductionItem {
  id: string;
  periodId: string;
  scenarioId: string;
  productId: string;
  componentId: string;
  plannedPacks: number; // Col N (Scenario 1) or Col O (Scenario 2)
  priority: number; // 1 = بالا, 2 = متوسط, 3 = پایین
  weeklyAllocation: WeeklyAllocation;
  isActive: boolean;
  approvedBaselinePieces?: number;
  lastMasterDataSyncedAt?: string;
}

export interface CalculationTraceStep {
  stepName: string;
  excelColumn: string;
  excelFormula: string;
  explanationFa: string;
  inputs: Array<{ label: string; value: string | number; unit: string }>;
  outputValue: number | string | null;
  outputUnit: string;
  compatibilityStatus: 'exact_match' | 'reconstructed' | 'warning' | 'missing_input';
  assumptions?: string[];
}

export interface ComponentCalculationResult {
  planItemId: string;
  productId: string;
  componentId: string;
  productName: string;
  componentName: string;
  productGroup: ProductGroup;
  productType: ProductType;
  plannedPacks: number;
  // Quantity Engine
  plannedProductPieces: number; // Col P/Q
  componentTargetPieces: number; // Target pieces for this component row
  // Fabric Engine
  stripsPerRoll: number | null; // Col AC = AA / AB
  piecesPerStrip: number | null; // Col AF = AD * AE
  piecesPerRoll: number | null; // Col AG = AC * AF (or manual override)
  requiredRollsExact: number | null; // Col AH = componentTargetPieces / AG
  requiredRollsRounded: number; // Col AI = INT(AH) + 1 (when AH > 0)
  achievablePieces: number; // Col AJ = AI * AG
  achievablePacks: number; // Col AK = AJ / (H*I*J*L)
  fabricCost: number; // Col AM
  // Accessories & Packaging
  threadPerPiece: number; // Col AP = AN * AO
  threadTotal: number; // Col AQ = AP * plannedProductPieces
  accessoryTotals: Array<{
    materialId: string;
    materialName: string;
    category: MaterialCategory;
    unit: string;
    legacyQty: number;
    withWasteQty: number;
    wastePercent: number;
  }>;
  // Capacity Engine (CR)
  cuttingHours: number | null; // Col CM = AJ / CL
  sewingLinesPerPiece: number | null; // Col EP
  sewingLineCapPerMin: number | null; // Col EQ
  sewingLineCapPerHour: number | null; // Col ER = EQ * 60
  sewingPieceCapPerMin: number | null; // Col ES = EQ / EP
  sewingPieceCapPerHour: number | null; // Col ET = ES * 60
  sewingHours: number | null; // Col EU = AJ / ET
  ironingHours: number | null; // Col FO = AJ / FN
  externalServiceCosts: {
    embroidery: number;
    printing: number;
    laser: number;
    otherServices: number;
    externalSewing: number;
    internalSewing: number;
    totalServices: number;
  };
  // Weekly consistency
  weeklyTotalAllocated: number;
  weeklyDelta: number; // weeklyTotalAllocated - componentTargetPieces
  weeklyStatus: 'unallocated' | 'partial' | 'balanced' | 'over_allocated';
  // Warnings & Traces
  warnings: string[];
  traces: Record<string, CalculationTraceStep>;
}

export interface ScenarioAggregationResult {
  scenarioId: string;
  totalActiveModels: number;
  totalSingleModels: number;
  totalSetModels: number;
  totalPlannedPieces: number; // Sum of Col P
  totalSinglePieces: number;
  totalSetPieces: number;
  totalAchievablePieces: number; // Sum of Col AJ
  totalPrimaryFabricCost: number; // Sum of Col AM (40,418,400,000)
  fabricBreakdown: {
    wovenCottonLinenCost: number; // کتان + لینن = 4,813,950,000
    singleJerseyCost: number; // پنبه یکرو = 698,250,000
    dedicatedRibbingCost: number; // کشبافت اختصاصی = 1,796,450,000
    fleeceAndSelanikCost: number; // دورس + سلانیک = 33,109,750,000
    generalRibbing20PercentCost: number; // کشبافت عمومی 0.2 * دورس = 6,621,950,000
    totalFabricWithRibbing: number; // 47,040,350,000
  };
  accessoriesAndPackagingBudget: {
    threadZipButtonBudget: number; // 1,000,000,000
    elasticBudget: number; // 1,250,000,000
    sizeLabelBudget: number; // 90,000,000
    cellophaneBudget: number; // 400,000,000
    labelBudget: number; // 60,000,000
    hangTagBudget: number; // 62,000,000
    safetyPinBudget: number; // 10,000,000
    totalAccessoriesAndPackaging: number; // 2,872,000,000
    calculatedThreadMeters: number; // 600,000 from rows
  };
  grandTotalMaterialsCost: number; // 49,912,350,000
  totalServicesCost: number;
  fabricProcurementSummary: Array<{
    fabricType: string;
    totalRolls: number;
    procurementMode: 'buy_ready' | 'order' | 'mixed';
    totalCost: number;
  }>;
  groupTotals: Record<string, number>;
  capacitySummary: {
    cuttingHoursRequired: number;
    cuttingHoursAvailable: number;
    internalSewingHoursRequired: number;
    internalSewingHoursAvailable: number;
    ironingHoursRequired: number;
    ironingHoursAvailable: number;
    overloadedResources: string[];
  };
  weeklyTotals: {
    week1: number;
    week2: number;
    week3: number;
    week4: number;
  };
}

export interface GanttTask {
  id: string;
  planItemId: string;
  productId: string;
  componentId: string;
  operationId: string;
  title: string;
  resourceId: string;
  resourceName: string;
  department: 'cutting' | 'sewing_internal' | 'sewing_external' | 'services' | 'ironing';
  startDay: number; // 1..28 (4 weeks x 7 days)
  durationDays: number; // >= 1
  plannedQuantity: number;
  actualQuantity: number;
  priority: number;
  status: 'planned' | 'ready' | 'in_progress' | 'waiting' | 'blocked' | 'completed';
  dependsOnTaskId?: string;
}

export type ProductionOrderStatus =
  | 'planned'
  | 'ready'
  | 'in_progress'
  | 'waiting'
  | 'blocked'
  | 'completed';

export interface ProductionOrder {
  id: string;
  orderNumber: string;
  periodId: string;
  scenarioId: string;
  productId: string;
  componentId: string;
  operationName: string;
  operationCategory: OperationCategory;
  resourceOrWorkshopName: string;
  plannedQuantity: number;
  completedQuantity: number;
  rejectedQuantity: number;
  plannedStartDate: string;
  plannedFinishDate: string;
  actualStartDate?: string;
  actualFinishDate?: string;
  priority: number;
  status: ProductionOrderStatus;
  delayReason?: string;
  notes?: string;
}

export interface OperationExecution {
  id: string;
  productionOrderId: string;
  reportingDate: string;
  completedQuantity: number;
  rejectedQuantity: number;
  delayReason?: string;
  notes?: string;
  recordedAt: string;
}

export type PdcaStage = 'plan' | 'do' | 'check' | 'act';
export type CorrectiveActionStatus = 'open' | 'in_progress' | 'verified' | 'closed';

export interface CorrectiveAction {
  id: string;
  title: string;
  description: string;
  pdcaStage: PdcaStage;
  relatedProductId?: string;
  relatedOperationName?: string;
  relatedProductionOrderId?: string;
  detectedIssue: string;
  rootCause: string;
  owner: string;
  dueDate: string;
  status: CorrectiveActionStatus;
  outcome?: string;
  createdAt: string;
}

export interface SourceFieldDefinition {
  id: string;
  excelColumn: string;
  parentGroup: string;
  subGroup: string;
  persianLabel: string;
  englishLabel: string;
  dataType: 'string' | 'number' | 'boolean' | 'enum' | 'currency';
  unit: string;
  semanticClass: FieldSemanticClass;
  required: boolean;
  conditionalRule?: string;
  excelFormula?: string;
  entity: string;
}

export interface OptimizationInputModel {
  schemaVersion: string;
  generatedAt: string;
  periodId: string;
  scenarioId: string;
  note: string;
  demands: Array<{
    productId: string;
    componentId: string;
    targetPieces: number;
    priority: number;
  }>;
  resources: Array<{
    id: string;
    name: string;
    monthlyCapacityHours: number;
  }>;
  workshops: Array<{
    id: string;
    name: string;
    capabilities: OperationCategory[];
    leadTimeDays: number;
  }>;
  routings: Array<{
    productId: string;
    operationName: string;
    category: OperationCategory;
    unitCost: number;
  }>;
  weeklyBounds: {
    weekCount: number;
    perWeekWorkDays: number[];
  };
}

export interface AppDatabaseState {
  schemaVersion: number;
  lastSavedAt: string;
  products: Product[];
  components: ProductComponent[];
  materials: Material[];
  bomItems: BOMItem[];
  operations: OperationDefinition[];
  routings: RoutingOperation[];
  resources: Resource[];
  workshops: Workshop[];
  periods: PlanningPeriod[];
  scenarios: Scenario[];
  planItems: PlannedProductionItem[];
  ganttTasks: GanttTask[];
  productionOrders: ProductionOrder[];
  executions: OperationExecution[];
  correctiveActions: CorrectiveAction[];
  preferences: {
    theme: ThemeMode;
    activePeriodId: string;
    activeScenarioId: string;
    applyWasteAllowance: boolean;
  };
}
