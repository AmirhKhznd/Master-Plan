(function (root) {
  'use strict';

  var SERVICE_CATEGORIES = [
    'embroidery',
    'printing',
    'laser',
    'dyeing',
    'pressing',
    'buttonhole',
    'piping',
    'washing',
  ];

  function getEffectiveRateFactor(resource) {
    if (!resource) return 1;
    var avail = Number(resource.availabilityPercent != null ? resource.availabilityPercent : 100) / 100;
    var eff = Number(resource.efficiencyPercent != null ? resource.efficiencyPercent : 100) / 100;
    var util = Number(resource.utilizationPercent != null ? resource.utilizationPercent : 100) / 100;
    return Math.max(0.1, Math.min(1.5, avail * eff * util));
  }

  function computeResourceCapacities(resource, period) {
    if (!resource) {
      return {
        nominalHourly: 0,
        effectiveHourly: 0,
        nominalMonthlyHours: 0,
        effectiveMonthlyHours: 0,
        nominalMonthlyUnits: 0,
        effectiveMonthlyUnits: 0,
        factor: 1,
      };
    }
    var factor = getEffectiveRateFactor(resource);
    var shifts = Math.max(1, Number(resource.shiftCount) || 1);
    var shiftHours = Math.max(1, Number(resource.shiftHours) || (period && period.shiftHours) || 8);
    var workingDays = Math.max(
      1,
      Number(resource.workingDaysPerMonth) ||
        (period && Array.isArray(period.weeks)
          ? period.weeks.reduce(function (a, w) { return a + (Number(w.workingDays) || 0); }, 0)
          : 25)
    );
    var nominalMonthlyHours = shifts * shiftHours * workingDays;
    var setupLossHours =
      (Math.max(0, Number(resource.setupTimeMinutesPerBatch) || 0) * workingDays) / 60;
    var effectiveMonthlyHours = Math.max(0, nominalMonthlyHours * factor - setupLossHours);

    var nominalHourly = 0;
    if (resource.department === 'sewing_internal') {
      nominalHourly =
        resource.totalHourlyLineCapacity != null
          ? Number(resource.totalHourlyLineCapacity)
          : (Number(resource.workerCount) || 30) * (Number(resource.ratePerWorkerPerMinute) || 3.2) * 60;
    } else {
      nominalHourly =
        resource.totalHourlyPieceCapacity != null
          ? Number(resource.totalHourlyPieceCapacity)
          : (Number(resource.workerCount) || 1) * (Number(resource.ratePerWorkerPerHour) || 0);
    }

    var effectiveHourly = nominalHourly * (nominalMonthlyHours > 0 ? effectiveMonthlyHours / nominalMonthlyHours : factor);
    return {
      nominalHourly: nominalHourly,
      effectiveHourly: effectiveHourly,
      nominalMonthlyHours: nominalMonthlyHours,
      effectiveMonthlyHours: effectiveMonthlyHours,
      nominalMonthlyUnits: nominalHourly * nominalMonthlyHours,
      effectiveMonthlyUnits: nominalHourly * effectiveMonthlyHours,
      factor: factor,
    };
  }

  function resolveRoutingRate(routing, fallbackField, valueField, includeAssumptions) {
    if (!routing) {
      return { value: null, status: 'missing', label: 'ثبت‌نشده' };
    }
    var direct = routing[valueField];
    var src = routing.dataSource || 'missing';
    var isTrustedSource = src === 'excel_source' || src === 'user_defined' || Boolean(routing.approved);

    if (direct !== null && direct !== undefined && Number(direct) > 0 && isTrustedSource) {
      return {
        value: Number(direct),
        status: src === 'excel_source' ? 'excel_source' : 'user_defined',
        label: src === 'excel_source' ? 'مرجع اکسل' : 'ثبت / تایید کاربر',
      };
    }

    if (includeAssumptions && (routing[fallbackField] || direct)) {
      return {
        value: Number(direct || routing[fallbackField]),
        status: 'assumption',
        label: 'فرض پیشنهادی (نیازمند تایید)',
      };
    }

    return {
      value: null,
      status: 'missing',
      label: 'داده ناکافی برای محاسبه قطعی',
    };
  }

  function calculateComponentCapacity(
    component,
    achievablePieces,
    componentRoutings,
    resources,
    preferences,
    period
  ) {
    var includeAssumptions = Boolean(preferences && preferences.includeSuggestedCrAssumptions);
    var cuttingRes = resources.find(function (r) { return r.department === 'cutting'; });
    var sewingRes = resources.find(function (r) { return r.department === 'sewing_internal'; });
    var ironingRes = resources.find(function (r) { return r.department === 'ironing'; });

    var cuttingCap = computeResourceCapacities(cuttingRes, period);
    var sewingCap = computeResourceCapacities(sewingRes, period);
    var ironingCap = computeResourceCapacities(ironingRes, period);

    var cuttingSteps = componentRoutings.filter(function (r) { return r.category === 'cutting'; });
    var sewingSteps = componentRoutings.filter(function (r) { return r.category === 'sewing'; });
    var ironingSteps = componentRoutings.filter(function (r) { return r.category === 'ironing'; });
    var serviceSteps = componentRoutings.filter(function (r) {
      return SERVICE_CATEGORIES.indexOf(r.category) !== -1;
    });

    var cuttingHours = null;
    var cuttingProvenance = 'missing';
    var cuttingStatusLabel = 'داده ناکافی برای محاسبه قطعی';
    if (cuttingSteps.length > 0 && achievablePieces > 0) {
      var cutRateResolved = resolveRoutingRate(
        cuttingSteps[0],
        'suggestedPiecesPerHour',
        'piecesPerHour',
        includeAssumptions
      );
      if (cutRateResolved.value && cutRateResolved.value > 0) {
        var effCutRate = cutRateResolved.value * (cuttingCap.nominalHourly > 0 ? cuttingCap.effectiveHourly / cuttingCap.nominalHourly : 1);
        cuttingHours = achievablePieces / effCutRate;
        cuttingProvenance = cutRateResolved.status;
        cuttingStatusLabel = cutRateResolved.label;
      }
    }

    var sewingHours = null;
    var sewingLinesRequired = 0;
    var internalSewingLinesPerHr = sewingCap.effectiveHourly || 5760;
    var internalSewingLinesPerMin = internalSewingLinesPerHr / 60;
    var internalPiecesPerHr = null;
    var sewingMode = 'none';
    var sewingProvenance = 'missing';
    var sewingStatusLabel = 'داده ناکافی برای محاسبه قطعی';

    var internalSewStep = sewingSteps.find(function (s) { return s.executionMode === 'internal'; });
    var externalSewStep = sewingSteps.find(function (s) { return s.executionMode === 'external'; });

    if (internalSewStep && achievablePieces > 0) {
      sewingMode = 'internal';
      var linesResolved = resolveRoutingRate(
        internalSewStep,
        'suggestedStitchLinesPerPiece',
        'stitchLinesPerPiece',
        includeAssumptions
      );
      if (linesResolved.value && linesResolved.value > 0) {
        internalPiecesPerHr = internalSewingLinesPerHr / linesResolved.value;
        sewingLinesRequired = achievablePieces * linesResolved.value;
        sewingHours = achievablePieces / internalPiecesPerHr;
        sewingProvenance = linesResolved.status;
        sewingStatusLabel = linesResolved.label;
      }
    } else if (externalSewStep) {
      sewingMode = 'external';
      sewingProvenance = externalSewStep.dataSource || (includeAssumptions ? 'assumption' : 'missing');
      sewingStatusLabel = 'برون‌سپاری کارگاهی';
    }

    var ironingHours = null;
    var ironingProvenance = 'missing';
    var ironingStatusLabel = 'داده ناکافی (ستون FN خالی)';
    if (ironingSteps.length > 0 && achievablePieces > 0) {
      var irnRateResolved = resolveRoutingRate(
        ironingSteps[0],
        'suggestedPiecesPerHour',
        'piecesPerHour',
        includeAssumptions
      );
      if (irnRateResolved.value && irnRateResolved.value > 0) {
        var effIrnRate = irnRateResolved.value * (ironingCap.nominalHourly > 0 ? ironingCap.effectiveHourly / ironingCap.nominalHourly : 1);
        ironingHours = achievablePieces / effIrnRate;
        ironingProvenance = irnRateResolved.status;
        ironingStatusLabel = irnRateResolved.label;
      }
    }

    var rowRef = component.sourceRow || '';
    var sewingTrace = {
      title: 'تحلیل ظرفیت دوخت داخل (ستون‌های EP تا EV)',
      excelFormula: 'ES=EQ/EP, ET=ES*60, EU=AJ/ET',
      excelReference: rowRef ? 'MP 5-6-7!EU' + rowRef : 'MP 5-6-7!EU',
      inputs: [
        { label: 'تیراژ واقعی (AJ)', value: Number(achievablePieces.toFixed(2)) },
        { label: 'توان خط دوخت در دقیقه (EQ)', value: Number(internalSewingLinesPerMin.toFixed(2)) },
        { label: 'توان خط دوخت در ساعت (ER)', value: Number(internalSewingLinesPerHr.toFixed(0)) },
        {
          label: 'تعداد خط دوخت هر قطعه (EP)',
          value: internalSewStep
            ? (internalSewStep.stitchLinesPerPiece || (includeAssumptions ? internalSewStep.suggestedStitchLinesPerPiece : 'ثبت‌نشده'))
            : 0,
        },
        { label: 'وضعیت منبع (Provenance)', value: sewingStatusLabel },
      ],
      steps:
        sewingHours !== null
          ? [
              'توان قطعه دوخت در ساعت (ET) = ' + internalSewingLinesPerHr.toFixed(0) + ' ÷ ' + (internalSewStep.stitchLinesPerPiece || internalSewStep.suggestedStitchLinesPerPiece) + ' = ' + internalPiecesPerHr.toFixed(2) + ' قطعه/ساعت',
              'ساعت مورد نیاز ماه (EU) = ' + achievablePieces.toFixed(2) + ' ÷ ' + internalPiecesPerHr.toFixed(2) + ' = ' + sewingHours.toFixed(4) + ' ساعت',
            ]
          : ['در کاربرگ MP 5-6-7 مقدار EP/EV این ردیف ثبت نشده است (یا برون‌سپاری است). وضعیت: ' + sewingStatusLabel],
      result: sewingHours !== null ? Number(sewingHours.toFixed(4)) : 0,
      unit: 'ساعت',
    };

    var missingStepsCount =
      (cuttingSteps.length > 0 && cuttingHours === null ? 1 : 0) +
      (internalSewStep && sewingHours === null ? 1 : 0) +
      (ironingSteps.length > 0 && ironingHours === null ? 1 : 0);

    return {
      cuttingHours: cuttingHours,
      cuttingProvenance: cuttingProvenance,
      cuttingStatusLabel: cuttingStatusLabel,
      sewingHours: sewingHours,
      sewingLinesRequired: sewingLinesRequired,
      internalPiecesPerHr: internalPiecesPerHr,
      sewingMode: sewingMode,
      sewingProvenance: sewingProvenance,
      sewingStatusLabel: sewingStatusLabel,
      ironingHours: ironingHours,
      ironingProvenance: ironingProvenance,
      ironingStatusLabel: ironingStatusLabel,
      serviceStepsCount: serviceSteps.length,
      missingStepsCount: missingStepsCount,
      hasVerifiedCapacity: cuttingProvenance === 'excel_source' || cuttingProvenance === 'user_defined' || sewingProvenance === 'excel_source' || sewingProvenance === 'user_defined' || ironingProvenance === 'excel_source' || ironingProvenance === 'user_defined',
      sewingTrace: sewingTrace,
    };
  }

  var api = {
    calculateComponentCapacity: calculateComponentCapacity,
    computeResourceCapacities: computeResourceCapacities,
    getEffectiveRateFactor: getEffectiveRateFactor,
  };
  root.MP = root.MP || {};
  Object.assign(root.MP, api);
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
