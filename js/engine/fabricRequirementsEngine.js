(function (root) {
  'use strict';

  function calculateFabricRequirements(component, targetPieces, piecesPerPack) {
    var rollLen = component.rollLengthM;
    var patLen = component.patternLengthM;
    var pcsPerMarker = component.piecesPerMarker;
    var layerMode = component.layerMode || 1;
    var manualPcs = component.manualPiecesPerRoll;

    var laysPerRoll = null;
    var piecesPerLay = null;
    var piecesPerRoll = 0;
    var usedManualPieces = false;

    if (manualPcs !== null && manualPcs !== undefined && manualPcs > 0 && (!patLen || patLen <= 0)) {
      piecesPerRoll = Number(manualPcs);
      usedManualPieces = true;
    } else if (rollLen && patLen && patLen > 0 && pcsPerMarker && pcsPerMarker > 0) {
      laysPerRoll = rollLen / patLen;
      piecesPerLay = pcsPerMarker * layerMode;
      piecesPerRoll = laysPerRoll * piecesPerLay;
    } else if (manualPcs !== null && manualPcs !== undefined && manualPcs > 0) {
      piecesPerRoll = Number(manualPcs);
      usedManualPieces = true;
    }

    var requiredRollsExact =
      piecesPerRoll > 0 && targetPieces > 0 ? targetPieces / piecesPerRoll : 0;

    // Preserve exact Excel INT(AH)+1 parity
    var requiredRollsRounded =
      requiredRollsExact > 0 ? Math.floor(requiredRollsExact) + 1 : 0;

    var achievablePieces = requiredRollsRounded * piecesPerRoll;
    var achievablePacks = piecesPerPack > 0 ? achievablePieces / piecesPerPack : 0;

    var rollUnitMultiplier =
      component.purchaseUnit === 'کیلو'
        ? (component.rollWeightKg || 0)
        : (component.rollLengthM || 0);
    var fabricCost = requiredRollsRounded * rollUnitMultiplier * (component.fabricUnitPrice || 0);

    var rowRef = component.sourceRow || '';
    var piecesPerRollTrace = {
      title: 'تعداد قطعات هر طاقه (AG)',
      excelFormula: usedManualPieces ? 'ورود دستی AG (نبود قد الگو AB)' : '(AA / AB) * (AD * AE)',
      excelReference: rowRef ? 'MP 5-6-7!AG' + rowRef : 'MP 5-6-7!AG',
      inputs: usedManualPieces
        ? [{ label: 'قطعات دستی هر طاقه (AG)', value: piecesPerRoll }]
        : [
            { label: 'متراژ طاقه (AA)', value: rollLen || 0 },
            { label: 'قد الگو (AB)', value: patLen || 0 },
            { label: 'قطعه در پلات (AD)', value: pcsPerMarker || 0 },
            { label: 'لایه برش (AE)', value: layerMode },
          ],
      steps: usedManualPieces
        ? ['در نبود قد الگو، مقدار مستقیم ستون AG خوانده شد: ' + piecesPerRoll + ' قطعه/طاقه']
        : [
            'تعداد لت در طاقه (AC) = ' + rollLen + ' ÷ ' + patLen + ' = ' + (laysPerRoll ? laysPerRoll.toFixed(4) : 0),
            'قطعه در هر لت (AF) = ' + pcsPerMarker + ' × ' + layerMode + ' = ' + piecesPerLay,
            'قطعه در هر طاقه (AG) = ' + (laysPerRoll ? laysPerRoll.toFixed(4) : 0) + ' × ' + piecesPerLay + ' = ' + piecesPerRoll.toFixed(4),
          ],
      result: piecesPerRoll,
      unit: 'قطعه/طاقه',
      notes: usedManualPieces ? 'ورود مستقیم به دلیل نبود قد الگو (بدون خطای #DIV/0!).' : undefined,
    };

    var rollsRoundedTrace = {
      title: 'تعداد طاقه گردشده (AI)',
      excelFormula: 'IF(AH>0, INT(AH)+1, 0)',
      excelReference: rowRef ? 'MP 5-6-7!AI' + rowRef : 'MP 5-6-7!AI',
      inputs: [
        { label: 'تیراژ هدف قطعه', value: targetPieces },
        { label: 'قطعات هر طاقه (AG)', value: Number(piecesPerRoll.toFixed(4)) },
        { label: 'طاقه دقیق (AH)', value: Number(requiredRollsExact.toFixed(4)) },
      ],
      steps: [
        'طاقه دقیق (AH) = ' + targetPieces + ' ÷ ' + piecesPerRoll.toFixed(4) + ' = ' + requiredRollsExact.toFixed(4),
        'منطق اکسل: INT(' + requiredRollsExact.toFixed(4) + ') + 1 = ' + Math.floor(requiredRollsExact) + ' + 1 = ' + requiredRollsRounded,
      ],
      result: requiredRollsRounded,
      unit: 'طاقه',
      notes: 'طبق کاربرگ مرجع، حتی اگر AH عدد صحیح باشد با INT(AH)+1 یک طاقه احتیاطی اضافه می‌شود.',
    };

    var achievablePiecesTrace = {
      title: 'تیراژ واقعی متناسب با طاقه (AJ)',
      excelFormula: 'AI * AG',
      excelReference: rowRef ? 'MP 5-6-7!AJ' + rowRef : 'MP 5-6-7!AJ',
      inputs: [
        { label: 'طاقه گردشده (AI)', value: requiredRollsRounded },
        { label: 'قطعات هر طاقه (AG)', value: Number(piecesPerRoll.toFixed(4)) },
      ],
      steps: [
        'تیراژ واقعی (AJ) = ' + requiredRollsRounded + ' × ' + piecesPerRoll.toFixed(4) + ' = ' + achievablePieces.toFixed(2),
      ],
      result: achievablePieces,
      unit: 'قطعه',
    };

    var fabricCostTrace = {
      title: 'هزینه کل پارچه مورد نیاز (AM)',
      excelFormula: component.purchaseUnit === 'کیلو' ? 'AI * Z * AL' : 'AI * AA * AL',
      excelReference: rowRef ? 'MP 5-6-7!AM' + rowRef : 'MP 5-6-7!AM',
      inputs: [
        { label: 'نوع خرید (X)', value: component.purchaseUnit },
        { label: 'طاقه گردشده (AI)', value: requiredRollsRounded },
        { label: component.purchaseUnit === 'کیلو' ? 'وزن هر طاقه (Z)' : 'متراژ هر طاقه (AA)', value: rollUnitMultiplier },
        { label: 'قیمت واحد (AL)', value: component.fabricUnitPrice },
      ],
      steps: [
        'مبلغ کل = ' + requiredRollsRounded + ' × ' + rollUnitMultiplier + ' × ' + component.fabricUnitPrice + ' = ' + fabricCost,
      ],
      result: fabricCost,
      unit: 'تومان',
    };

    return {
      laysPerRoll: laysPerRoll,
      piecesPerLay: piecesPerLay,
      piecesPerRoll: piecesPerRoll,
      usedManualPieces: usedManualPieces,
      requiredRollsExact: requiredRollsExact,
      requiredRollsRounded: requiredRollsRounded,
      achievablePieces: achievablePieces,
      achievablePacks: achievablePacks,
      fabricCost: fabricCost,
      traces: {
        piecesPerRoll: piecesPerRollTrace,
        rollsRounded: rollsRoundedTrace,
        achievablePieces: achievablePiecesTrace,
        fabricCost: fabricCostTrace,
      },
    };
  }

  var api = { calculateFabricRequirements: calculateFabricRequirements };
  root.MP = root.MP || {};
  Object.assign(root.MP, api);
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
