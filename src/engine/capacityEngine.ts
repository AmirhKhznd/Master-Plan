import type {
  Resource,
  RoutingOperation,
  CalculationTraceStep,
} from '../types/manufacturing';

export interface CapacityCalculationInput {
  achievablePieces: number; // Col AJ
  routings: RoutingOperation[];
  resources: Resource[];
}

export interface CapacityCalculationOutput {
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
  sewingTrace: CalculationTraceStep;
}

/**
 * Pure Capacity Requirements (CR) Engine
 * Preserves Excel formulas:
 *   Cutting: CM = AJ / CL
 *   Internal Sewing: ER = EQ * 60, ES = EQ / EP, ET = ES * 60, EU = AJ / ET
 *   Ironing: FO = AJ / FN
 */
export function calculateCapacityRequirements(
  input: CapacityCalculationInput
): CapacityCalculationOutput {
  const { achievablePieces, routings, resources } = input;
  const aj = Math.max(0, Number(achievablePieces) || 0);

  const cuttingOp = routings.find((r) => r.category === 'cutting');
  const sewingOp = routings.find((r) => r.category === 'sewing');
  const ironingOp = routings.find((r) => r.category === 'ironing');

  const cuttingRes = resources.find((r) => r.department === 'cutting' && r.active);
  const sewingInternalRes = resources.find((r) => r.department === 'sewing_internal' && r.active);
  const ironingRes = resources.find((r) => r.department === 'ironing' && r.active);

  // Cutting (Col CL, CM)
  const cuttingRateHr =
    cuttingOp?.piecesPerHour && cuttingOp.piecesPerHour > 0
      ? cuttingOp.piecesPerHour
      : cuttingRes?.totalHourlyPieceCapacity && cuttingRes.totalHourlyPieceCapacity > 0
      ? cuttingRes.totalHourlyPieceCapacity
      : null;
  const cuttingHours = cuttingRateHr && aj > 0 ? aj / cuttingRateHr : null;

  // Sewing (Cols EP..EU)
  const sewingLinesPerPiece =
    sewingOp?.stitchLinesPerPiece && sewingOp.stitchLinesPerPiece > 0
      ? sewingOp.stitchLinesPerPiece
      : null;
  const sewingLineCapPerMin =
    sewingInternalRes && sewingInternalRes.workerCount > 0 && sewingInternalRes.ratePerWorkerPerMinute
      ? sewingInternalRes.workerCount * sewingInternalRes.ratePerWorkerPerMinute
      : null;
  const sewingLineCapPerHour = sewingLineCapPerMin !== null ? sewingLineCapPerMin * 60 : null;
  const sewingPieceCapPerMin =
    sewingLineCapPerMin !== null && sewingLinesPerPiece !== null
      ? sewingLineCapPerMin / sewingLinesPerPiece
      : null;
  const sewingPieceCapPerHour = sewingPieceCapPerMin !== null ? sewingPieceCapPerMin * 60 : null;
  const sewingHours =
    sewingPieceCapPerHour !== null && sewingPieceCapPerHour > 0 && aj > 0
      ? aj / sewingPieceCapPerHour
      : null;

  // Ironing (Cols FN, FO)
  const ironingRateHr =
    ironingOp?.piecesPerHour && ironingOp.piecesPerHour > 0
      ? ironingOp.piecesPerHour
      : ironingRes?.totalHourlyPieceCapacity && ironingRes.totalHourlyPieceCapacity > 0
      ? ironingRes.totalHourlyPieceCapacity
      : null;
  const ironingHours = ironingRateHr && aj > 0 ? aj / ironingRateHr : null;

  // Costs across routing operations
  let embroidery = 0;
  let printing = 0;
  let laser = 0;
  let otherServices = 0;
  let externalSewing = 0;
  let internalSewing = 0;

  for (const op of routings) {
    const opCost = Math.max(0, Number(op.costPerPiece) || 0) * aj;
    if (op.category === 'embroidery') embroidery += opCost;
    else if (op.category === 'printing') printing += opCost;
    else if (op.category === 'laser') laser += opCost;
    else if (op.category === 'sewing') {
      if (op.executionMode === 'internal') internalSewing += opCost;
      else externalSewing += opCost;
    } else if (
      op.category === 'dyeing' ||
      op.category === 'pressing' ||
      op.category === 'buttonhole' ||
      op.category === 'piping' ||
      op.category === 'washing'
    ) {
      otherServices += opCost;
    }
  }

  const totalServices =
    embroidery + printing + laser + otherServices + externalSewing + internalSewing;

  return {
    cuttingHours,
    sewingLinesPerPiece,
    sewingLineCapPerMin,
    sewingLineCapPerHour,
    sewingPieceCapPerMin,
    sewingPieceCapPerHour,
    sewingHours,
    ironingHours,
    externalServiceCosts: {
      embroidery,
      printing,
      laser,
      otherServices,
      externalSewing,
      internalSewing,
      totalServices,
    },
    sewingTrace: {
      stepName: 'ساعت مورد نیاز خط دوخت داخل',
      excelColumn: 'EU',
      excelFormula: 'EU = AJ / ((EQ / EP) × 60)',
      explanationFa:
        'توان خط دوخت در دقیقه (تعداد چرخ‌کار × توان هر چرخ‌کار) بر تعداد خط دوخت هر قطعه تقسیم شده و با تبدیل به ساعت، ساعت کار مورد نیاز تولید را می‌سازد.',
      inputs: [
        { label: 'تیراژ واقعی (AJ)', value: aj, unit: 'قطعه' },
        { label: 'تعداد خط دوخت قطعه (EP)', value: sewingLinesPerPiece ?? 0, unit: 'خط' },
        { label: 'توان خط دوخت کل در دقیقه (EQ)', value: sewingLineCapPerMin ?? 0, unit: 'خط/دقیقه' },
        { label: 'توان قطعه در ساعت (ET)', value: sewingPieceCapPerHour ?? 0, unit: 'قطعه/ساعت' },
      ],
      outputValue: sewingHours,
      outputUnit: 'ساعت',
      compatibilityStatus: sewingHours !== null ? 'exact_match' : 'missing_input',
    },
  };
}
