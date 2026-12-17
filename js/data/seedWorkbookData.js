(function (root) {
  'use strict';

  var RAW_MP_5_6_7_ROWS = [
    { excelRow: 117, rowNum: 1, group: 'پسرانه', name: 'سلانیک یقه گرد کوچک', productType: 'تک', piecesPerProduct: 1, modelCount: 1, sizeCount: 4, colorCount: 6, packsS1: 50, packsS2: 55, fabricType: 'سلانیک', purchaseUnit: 'کیلو', width: 1.5, weight: 19, length: 38, patternLen: 1.41, piecesPerMarker: 4, layerMode: 1, manualPiecesPerRoll: null, unitPrice: 1800000, procurementMode: 'order', threadLines: 50, threadPerLine: 10, cuttingRateHr: 300, sewingLinesPerPiece: 23, allocatedInternal: 1, hasExcelCutting: true, hasExcelSewing: true },
    { excelRow: 118, rowNum: 2, group: 'پسرانه', name: 'سلانیک یقه گرد بزرگ', productType: 'تک', piecesPerProduct: 1, modelCount: 1, sizeCount: 4, colorCount: 6, packsS1: 80, packsS2: 85, fabricType: 'سلانیک', purchaseUnit: 'کیلو', width: 1.5, weight: 19, length: 38, patternLen: 2.57, piecesPerMarker: 4, layerMode: 1, manualPiecesPerRoll: null, unitPrice: 1800000, procurementMode: 'order' },
    { excelRow: 119, rowNum: 3, group: 'پسرانه', name: 'ست بلوز شلوار دورس مدل 1 کوچک', productType: 'ست', piecesPerProduct: 2, modelCount: 1, sizeCount: 3, colorCount: 4, packsS1: 50, packsS2: 55, fabricType: 'دورس دونخ', purchaseUnit: 'کیلو', width: 1.1, weight: 19, length: 36, patternLen: 3.92, piecesPerMarker: 6, layerMode: 2, manualPiecesPerRoll: null, unitPrice: 1750000, procurementMode: 'order' },
    { excelRow: 120, rowNum: 4, group: 'پسرانه', name: 'ست بلوز شلوار دورس مدل 1 بزرگ', productType: 'ست', piecesPerProduct: 2, modelCount: 1, sizeCount: 3, colorCount: 4, packsS1: 80, packsS2: 85, fabricType: 'دورس دونخ', purchaseUnit: 'کیلو', width: 1.1, weight: 19, length: 36, patternLen: 3.92, piecesPerMarker: 6, layerMode: 2, manualPiecesPerRoll: null, unitPrice: 1750000, procurementMode: 'order' },
    { excelRow: 121, rowNum: 5, group: 'پسرانه', name: 'ست بلوز شلوار دورس مدل 2 کوچک', productType: 'ست', piecesPerProduct: 2, modelCount: 1, sizeCount: 3, colorCount: 4, packsS1: 50, packsS2: 55, fabricType: 'دورس دونخ', purchaseUnit: 'کیلو', width: 1.1, weight: 19, length: 36, patternLen: 3.92, piecesPerMarker: 6, layerMode: 2, manualPiecesPerRoll: null, unitPrice: 1750000, procurementMode: 'order' },
    { excelRow: 122, rowNum: 6, group: 'پسرانه', name: 'ست بلوز شلوار دورس مدل 2 بزرگ', productType: 'ست', piecesPerProduct: 2, modelCount: 1, sizeCount: 3, colorCount: 4, packsS1: 80, packsS2: 85, fabricType: 'دورس دونخ', purchaseUnit: 'کیلو', width: 1.1, weight: 19, length: 36, patternLen: 3.92, piecesPerMarker: 6, layerMode: 2, manualPiecesPerRoll: null, unitPrice: 1750000, procurementMode: 'order' },
    { excelRow: 123, rowNum: 7, group: 'پسرانه', name: 'ست بلوز شلوار کتان', productType: 'ست', splitPartName: 'بلوز دورس (بالا)', piecesPerProduct: 2, modelCount: 1, sizeCount: 4, colorCount: 4, packsS1: 80, packsS2: 85, fabricType: 'دورس دونخ', purchaseUnit: 'کیلو', width: 1.1, weight: 19, length: 36, patternLen: 3.55, piecesPerMarker: 3, layerMode: 2, manualPiecesPerRoll: null, unitPrice: 1750000, procurementMode: 'buy_ready' },
    { excelRow: 124, rowNum: 7, group: 'پسرانه', name: 'ست بلوز شلوار کتان', productType: 'ست', splitPartName: 'شلوار کتان (پایین)', piecesPerProduct: 2, modelCount: 1, sizeCount: 4, colorCount: 4, packsS1: 80, packsS2: 85, fabricType: 'کتان', purchaseUnit: 'متری', width: 1.5, weight: null, length: 150, patternLen: 4.1, piecesPerMarker: 4, layerMode: 1, manualPiecesPerRoll: null, unitPrice: 479000, procurementMode: 'buy_ready' },
    { excelRow: 125, rowNum: 8, group: 'پسرانه', name: 'ست نیم زیب کوچک', productType: 'ست', piecesPerProduct: 2, modelCount: 1, sizeCount: 3, colorCount: 4, packsS1: 50, packsS2: 55, fabricType: 'دورس خارخورده', purchaseUnit: 'کیلو', width: 1.1, weight: 19, length: 32, patternLen: 3.92, piecesPerMarker: 6, layerMode: 2, manualPiecesPerRoll: null, unitPrice: 1850000, procurementMode: 'buy_ready' },
    { excelRow: 126, rowNum: 9, group: 'پسرانه', name: 'ست نیم زیب بزرگ', productType: 'ست', piecesPerProduct: 2, modelCount: 1, sizeCount: 3, colorCount: 4, packsS1: 80, packsS2: 85, fabricType: 'دورس خارخورده', purchaseUnit: 'کیلو', width: 1.1, weight: 19, length: 32, patternLen: 3.92, piecesPerMarker: 6, layerMode: 2, manualPiecesPerRoll: null, unitPrice: 1850000, procurementMode: 'buy_ready' },
    { excelRow: 127, rowNum: 10, group: 'پسرانه', name: 'بلوز تک کوچک', productType: 'تک', piecesPerProduct: 1, modelCount: 1, sizeCount: 4, colorCount: 8, packsS1: 50, packsS2: 55, fabricType: 'دورس دونخ', purchaseUnit: 'کیلو', width: 1.1, weight: 19, length: 36, patternLen: 1.75, piecesPerMarker: 3, layerMode: 2, manualPiecesPerRoll: null, unitPrice: 1750000, procurementMode: 'buy_ready' },
    { excelRow: 128, rowNum: 11, group: 'پسرانه', name: 'بلوز تک بزرگ', productType: 'تک', piecesPerProduct: 1, modelCount: 1, sizeCount: 4, colorCount: 8, packsS1: 80, packsS2: 85, fabricType: 'دورس دونخ', purchaseUnit: 'کیلو', width: 1.1, weight: 19, length: 36, patternLen: 1.75, piecesPerMarker: 3, layerMode: 2, manualPiecesPerRoll: null, unitPrice: 1750000, procurementMode: 'buy_ready' },
    { excelRow: 129, rowNum: 12, group: 'پسرانه', name: 'نیم زیب نوار مغزی کوچک', productType: 'ست', piecesPerProduct: 2, modelCount: 1, sizeCount: 4, colorCount: 4, packsS1: 50, packsS2: 55, fabricType: 'دورس خارخورده', purchaseUnit: 'کیلو', width: 1.1, weight: 19, length: 32, patternLen: 3.92, piecesPerMarker: 6, layerMode: 2, manualPiecesPerRoll: null, unitPrice: 1850000, procurementMode: 'order' },
    { excelRow: 130, rowNum: 13, group: 'پسرانه', name: 'نیم زیب نوار مغزی بزرگ', productType: 'ست', piecesPerProduct: 2, modelCount: 1, sizeCount: 4, colorCount: 4, packsS1: 80, packsS2: 85, fabricType: 'دورس خارخورده', purchaseUnit: 'کیلو', width: 1.1, weight: 19, length: 32, patternLen: 3.92, piecesPerMarker: 6, layerMode: 2, manualPiecesPerRoll: null, unitPrice: 1850000, procurementMode: 'order' },
    { excelRow: 131, rowNum: 14, group: 'پسرانه', name: 'ست کت مصطفی', productType: 'ست', piecesPerProduct: 2, modelCount: 1, sizeCount: 4, colorCount: 4, packsS1: 50, packsS2: 55, fabricType: 'کتان', purchaseUnit: 'متری', width: 1.5, weight: null, length: 150, patternLen: null, piecesPerMarker: null, layerMode: 1, manualPiecesPerRoll: 75, unitPrice: 479000, procurementMode: 'buy_ready' },
    { excelRow: 132, rowNum: 15, group: 'پسرانه', name: 'سویشرت شلوار مدل جدید کوچک', productType: 'ست', piecesPerProduct: 2, modelCount: 1, sizeCount: 4, colorCount: 4, packsS1: 50, packsS2: 55, fabricType: 'دورس خارخورده', purchaseUnit: 'کیلو', width: 1.1, weight: 19, length: 32, patternLen: 5.47, piecesPerMarker: 4, layerMode: 2, manualPiecesPerRoll: null, unitPrice: 1850000, procurementMode: 'order' },
    { excelRow: 133, rowNum: 16, group: 'پسرانه', name: 'سویشرت شلوار مدل جدید بزرگ', productType: 'ست', piecesPerProduct: 2, modelCount: 1, sizeCount: 4, colorCount: 4, packsS1: 80, packsS2: 85, fabricType: 'دورس خارخورده', purchaseUnit: 'کیلو', width: 1.1, weight: 19, length: 32, patternLen: 10.22, piecesPerMarker: 4, layerMode: 2, manualPiecesPerRoll: null, unitPrice: 1850000, procurementMode: 'order' },
    { excelRow: 134, rowNum: 17, group: 'پسرانه', name: 'بلوز یقه دار پولوشرت کوچک', productType: 'تک', piecesPerProduct: 1, modelCount: 1, sizeCount: 4, colorCount: 4, packsS1: 50, packsS2: 55, fabricType: 'دورس دونخ', purchaseUnit: 'کیلو', width: 1.1, weight: 19, length: null, patternLen: null, piecesPerMarker: null, layerMode: 1, manualPiecesPerRoll: 120, unitPrice: 1750000, procurementMode: 'buy_ready' },
    { excelRow: 135, rowNum: 18, group: 'پسرانه', name: 'بلوز یقه دار پولوشرت بزرگ', productType: 'تک', piecesPerProduct: 1, modelCount: 1, sizeCount: 4, colorCount: 4, packsS1: 80, packsS2: 85, fabricType: 'دورس دونخ', purchaseUnit: 'کیلو', width: 1.1, weight: 19, length: null, patternLen: null, piecesPerMarker: null, layerMode: 1, manualPiecesPerRoll: 80, unitPrice: 1750000, procurementMode: 'buy_ready' },
    { excelRow: 139, rowNum: 19, group: 'دخترانه', name: 'کراپ', productType: 'تک', piecesPerProduct: 1, modelCount: 1, sizeCount: 4, colorCount: 4, packsS1: 80, packsS2: 85, fabricType: 'دورس دونخ', purchaseUnit: 'کیلو', width: null, weight: 19, length: 36, patternLen: 4.29, piecesPerMarker: 8, layerMode: 2, manualPiecesPerRoll: null, unitPrice: 1750000, procurementMode: 'buy_ready' },
    { excelRow: 140, rowNum: 20, group: 'دخترانه', name: 'کراب دامن کوتاه کتان مدل 1', productType: 'ست', splitPartName: 'کراب دورس (بالا)', piecesPerProduct: 2, modelCount: 1, sizeCount: 4, colorCount: 4, packsS1: 80, packsS2: 85, fabricType: 'دورس دونخ', purchaseUnit: 'کیلو', width: null, weight: 19, length: 36, patternLen: 4.29, piecesPerMarker: 8, layerMode: 2, manualPiecesPerRoll: null, unitPrice: 1750000, procurementMode: 'buy_ready' },
    { excelRow: 141, rowNum: 20, group: 'دخترانه', name: 'کراب دامن کوتاه کتان مدل 1', productType: 'ست', splitPartName: 'دامن کتان (پایین)', piecesPerProduct: 2, modelCount: 1, sizeCount: 4, colorCount: 4, packsS1: 80, packsS2: 85, fabricType: 'کتان', purchaseUnit: 'متری', width: null, weight: null, length: 150, patternLen: 1.97, piecesPerMarker: 4, layerMode: 1, manualPiecesPerRoll: null, unitPrice: 479000, procurementMode: 'buy_ready' },
    { excelRow: 142, rowNum: 21, group: 'دخترانه', name: 'کراب دامن کوتاه کتان مدل 2', productType: 'ست', splitPartName: 'کراب دورس (بالا)', piecesPerProduct: 2, modelCount: 1, sizeCount: 4, colorCount: 4, packsS1: 80, packsS2: 85, fabricType: 'دورس دونخ', purchaseUnit: 'کیلو', width: null, weight: 19, length: 36, patternLen: 4.29, piecesPerMarker: 8, layerMode: 2, manualPiecesPerRoll: null, unitPrice: 1750000, procurementMode: 'buy_ready' },
    { excelRow: 143, rowNum: 21, group: 'دخترانه', name: 'کراب دامن کوتاه کتان مدل 2', productType: 'ست', splitPartName: 'دامن کتان (پایین)', piecesPerProduct: 2, modelCount: 1, sizeCount: 4, colorCount: 4, packsS1: 80, packsS2: 85, fabricType: 'کتان', purchaseUnit: 'متری', width: null, weight: null, length: 150, patternLen: 1.97, piecesPerMarker: 4, layerMode: 1, manualPiecesPerRoll: null, unitPrice: 479000, procurementMode: 'buy_ready' },
    { excelRow: 144, rowNum: 22, group: 'دخترانه', name: 'کراب دامن بلند کتان', productType: 'ست', splitPartName: 'کراب دورس (بالا)', piecesPerProduct: 2, modelCount: 1, sizeCount: 4, colorCount: 4, packsS1: 80, packsS2: 85, fabricType: 'دورس دونخ', purchaseUnit: 'کیلو', width: null, weight: 19, length: 36, patternLen: 4.29, piecesPerMarker: 8, layerMode: 2, manualPiecesPerRoll: null, unitPrice: 1750000, procurementMode: 'buy_ready', legacyFullSetTargetMultiplier: true },
    { excelRow: 145, rowNum: 22, group: 'دخترانه', name: 'کراب دامن بلند کتان', productType: 'ست', splitPartName: 'دامن کتان (پایین)', piecesPerProduct: 2, modelCount: 1, sizeCount: 4, colorCount: 4, packsS1: 80, packsS2: 85, fabricType: 'کتان', purchaseUnit: 'متری', width: null, weight: null, length: 150, patternLen: 3.87, piecesPerMarker: 4, layerMode: 1, manualPiecesPerRoll: null, unitPrice: 479000, procurementMode: 'buy_ready', legacyFullSetTargetMultiplier: true },
    { excelRow: 146, rowNum: 23, group: 'دخترانه', name: 'کراب دامن کوتاه دورس', productType: 'ست', piecesPerProduct: 2, modelCount: 1, sizeCount: 4, colorCount: 4, packsS1: 80, packsS2: 85, fabricType: 'دورس دونخ', purchaseUnit: 'کیلو', width: null, weight: 19, length: 36, patternLen: 3.96, piecesPerMarker: 4, layerMode: 2, manualPiecesPerRoll: null, unitPrice: 1750000, procurementMode: 'buy_ready' },
    { excelRow: 147, rowNum: 24, group: 'دخترانه', name: 'کراب شلوار کتان', productType: 'ست', splitPartName: 'کراب دورس (بالا)', piecesPerProduct: 2, modelCount: 1, sizeCount: 4, colorCount: 4, packsS1: 80, packsS2: 85, fabricType: 'دورس دونخ', purchaseUnit: 'کیلو', width: null, weight: 19, length: 36, patternLen: 4.29, piecesPerMarker: 8, layerMode: 2, manualPiecesPerRoll: null, unitPrice: 1750000, procurementMode: 'buy_ready' },
    { excelRow: 148, rowNum: 24, group: 'دخترانه', name: 'کراب شلوار کتان', productType: 'ست', splitPartName: 'شلوار کتان (پایین)', piecesPerProduct: 2, modelCount: 1, sizeCount: 4, colorCount: 4, packsS1: 80, packsS2: 85, fabricType: 'کتان', purchaseUnit: 'متری', width: 1.5, weight: null, length: 150, patternLen: 4.1, piecesPerMarker: 4, layerMode: 1, manualPiecesPerRoll: null, unitPrice: 479000, procurementMode: 'buy_ready' },
    { excelRow: 149, rowNum: 25, group: 'دخترانه', name: 'کراب شلوار دخترانه دورس مدل 1', productType: 'ست', piecesPerProduct: 2, modelCount: 1, sizeCount: 4, colorCount: 4, packsS1: 80, packsS2: 85, fabricType: 'دورس دونخ', purchaseUnit: 'کیلو', width: null, weight: 19, length: 36, patternLen: 8.84, piecesPerMarker: 4, layerMode: 2, manualPiecesPerRoll: null, unitPrice: 1750000, procurementMode: 'order' },
    { excelRow: 150, rowNum: 26, group: 'دخترانه', name: 'کراب شلوار دخترانه دورس مدل 2', productType: 'ست', piecesPerProduct: 2, modelCount: 1, sizeCount: 4, colorCount: 4, packsS1: 80, packsS2: 85, fabricType: 'دورس دونخ', purchaseUnit: 'کیلو', width: null, weight: 19, length: 36, patternLen: 8.84, piecesPerMarker: 4, layerMode: 2, manualPiecesPerRoll: null, unitPrice: 1750000, procurementMode: 'order' },
    { excelRow: 151, rowNum: 27, group: 'دخترانه', name: 'لگ کبریتی', productType: 'تک', piecesPerProduct: 1, modelCount: 1, sizeCount: 9, colorCount: 6, packsS1: 80, packsS2: 85, fabricType: 'کشبافت', purchaseUnit: 'کیلو', width: null, weight: 19, length: 53, patternLen: 6.63, piecesPerMarker: 9, layerMode: 1, manualPiecesPerRoll: null, unitPrice: 1550000, procurementMode: 'buy_ready' },
    { excelRow: 152, rowNum: 28, group: 'دخترانه', name: 'ست خونگی', productType: 'ست', splitPartName: 'بالا تنه ساده', piecesPerProduct: 2, modelCount: 1, sizeCount: 4, colorCount: 4, packsS1: 80, packsS2: 85, fabricType: 'پنبه یکرو ساده', purchaseUnit: 'کیلو', width: null, weight: 19, length: 57, patternLen: 3.05, piecesPerMarker: 4, layerMode: 2, manualPiecesPerRoll: null, unitPrice: 1750000, procurementMode: 'buy_ready' },
    { excelRow: 153, rowNum: 28, group: 'دخترانه', name: 'ست خونگی', productType: 'ست', splitPartName: 'شلوار طرح دار', piecesPerProduct: 2, modelCount: 1, sizeCount: 4, colorCount: 4, packsS1: 80, packsS2: 85, fabricType: 'پنبه یکرو طرح دار', purchaseUnit: 'کیلو', width: null, weight: 19, length: 57, patternLen: 4, piecesPerMarker: 4, layerMode: 2, manualPiecesPerRoll: null, unitPrice: 1750000, procurementMode: 'buy_ready' },
    { excelRow: 154, rowNum: 29, group: 'دخترانه', name: 'بلوز دخترانه مدل 1', productType: 'تک', piecesPerProduct: 1, modelCount: 1, sizeCount: 4, colorCount: 4, packsS1: 80, packsS2: 85, fabricType: 'دورس دونخ', purchaseUnit: 'کیلو', width: null, weight: 19, length: 36, patternLen: 3.27, piecesPerMarker: 4, layerMode: 2, manualPiecesPerRoll: null, unitPrice: 1750000, procurementMode: 'buy_ready' },
    { excelRow: 155, rowNum: 30, group: 'دخترانه', name: 'بلوز دخترانه مدل 2', productType: 'تک', piecesPerProduct: 1, modelCount: 1, sizeCount: 4, colorCount: 4, packsS1: 80, packsS2: 85, fabricType: 'دورس دونخ', purchaseUnit: 'کیلو', width: null, weight: 19, length: 36, patternLen: 3.27, piecesPerMarker: 4, layerMode: 2, manualPiecesPerRoll: null, unitPrice: 1750000, procurementMode: 'buy_ready' },
    { excelRow: 156, rowNum: 31, group: 'دخترانه', name: 'سارافون', productType: 'تک', piecesPerProduct: 1, modelCount: 1, sizeCount: 4, colorCount: 4, packsS1: 80, packsS2: 85, fabricType: 'لینن', purchaseUnit: 'متری', width: null, weight: null, length: 150, patternLen: 3.85, piecesPerMarker: 4, layerMode: 1, manualPiecesPerRoll: null, unitPrice: 350000, procurementMode: 'buy_ready' },
    { excelRow: 161, rowNum: 32, group: 'اسپورت', name: 'شلوار مدل جدید 1 سایز 60  65  70', productType: 'تک', piecesPerProduct: 1, modelCount: 1, sizeCount: 9, colorCount: 4, packsS1: 80, packsS2: 85, fabricType: 'دورس دونخ', purchaseUnit: 'کیلو', width: null, weight: 19, length: 36, patternLen: 2.31, piecesPerMarker: 3, layerMode: 2, manualPiecesPerRoll: null, unitPrice: 1750000, procurementMode: 'order' },
    { excelRow: 162, rowNum: 33, group: 'اسپورت', name: 'شلوار مدل جدید 2 سایز 75  80  85', productType: 'تک', piecesPerProduct: 1, modelCount: 1, sizeCount: 9, colorCount: 4, packsS1: 80, packsS2: 85, fabricType: 'دورس دونخ', purchaseUnit: 'کیلو', width: null, weight: 19, length: 36, patternLen: 3.6, piecesPerMarker: 3, layerMode: 2, manualPiecesPerRoll: null, unitPrice: 1750000, procurementMode: 'order' },
    { excelRow: 163, rowNum: 34, group: 'اسپورت', name: 'شلوارمدل جدید 3 سایز 90  95  100', productType: 'تک', piecesPerProduct: 1, modelCount: 1, sizeCount: 9, colorCount: 4, packsS1: 80, packsS2: 85, fabricType: 'دورس دونخ', purchaseUnit: 'کیلو', width: null, weight: 19, length: 36, patternLen: 3.99, piecesPerMarker: 3, layerMode: 2, manualPiecesPerRoll: null, unitPrice: 1750000, procurementMode: 'order' },
    { excelRow: 164, rowNum: 35, group: 'اسپورت', name: 'هودی تک کوچک', productType: 'تک', piecesPerProduct: 1, modelCount: 1, sizeCount: 8, colorCount: 6, packsS1: 50, packsS2: 55, fabricType: 'دورس سه نخ', purchaseUnit: 'کیلو', width: null, weight: 19, length: 28, patternLen: 2.83, piecesPerMarker: 4, layerMode: 2, manualPiecesPerRoll: null, unitPrice: 1750000, procurementMode: 'order' },
    { excelRow: 165, rowNum: 36, group: 'اسپورت', name: 'هودی تک بزرگ', productType: 'تک', piecesPerProduct: 1, modelCount: 1, sizeCount: 8, colorCount: 6, packsS1: 80, packsS2: 85, fabricType: 'دورس سه نخ', purchaseUnit: 'کیلو', width: null, weight: 19, length: 28, patternLen: 5.1, piecesPerMarker: 4, layerMode: 2, manualPiecesPerRoll: null, unitPrice: 1750000, procurementMode: 'order' },
    { excelRow: 166, rowNum: 37, group: 'اسپورت', name: 'سویشرت تک', productType: 'تک', piecesPerProduct: 1, modelCount: 1, sizeCount: 4, colorCount: 6, packsS1: 80, packsS2: 85, fabricType: 'دورس خارخورده', purchaseUnit: 'کیلو', width: null, weight: 19, length: 36, patternLen: 4.93, piecesPerMarker: 4, layerMode: 2, manualPiecesPerRoll: null, unitPrice: 1750000, procurementMode: 'order' },
  ];

  function createSeedDatabaseState() {
    var products = [];
    var components = [];
    var bomItems = [];
    var routings = [];
    var planItems = [];
    var productMap = new Map();

    for (var idx = 0; idx < RAW_MP_5_6_7_ROWS.length; idx++) {
      var row = RAW_MP_5_6_7_ROWS[idx];
      var prodKey = row.rowNum + '-' + row.name;
      var product = productMap.get(prodKey);
      if (!product) {
        var productId = 'prod-' + row.rowNum;
        product = {
          id: productId,
          rowIndex: row.rowNum,
          group: row.group,
          subGroup: '',
          name: row.name,
          productType: row.productType,
          piecesPerProduct: row.piecesPerProduct,
          modelCount: row.modelCount,
          sizeCount: row.sizeCount,
          sizeNames: Array.from({ length: row.sizeCount }, function (_, i) { return 'سایز ' + (i + 1); }),
          colorCount: row.colorCount,
          colorNames: Array.from({ length: row.colorCount }, function (_, i) { return 'رنگ ' + (i + 1); }),
          hasSplitPattern: Boolean(row.splitPartName),
          archived: false,
          sourceWorksheet: 'MP 5-6-7',
          sourceRow: row.excelRow,
        };
        productMap.set(prodKey, product);
        products.push(product);
      }

      var position = row.splitPartName
        ? (row.splitPartName.indexOf('بالا') !== -1 ? 'upper' : 'lower')
        : 'single';

      var compId = 'comp-' + row.excelRow;
      var component = {
        id: compId,
        productId: product.id,
        name: row.splitPartName || 'قطعه اصلی',
        position: position,
        componentRatio: row.splitPartName && !row.legacyFullSetTargetMultiplier ? 0.5 : 1,
        fabricType: row.fabricType,
        purchaseUnit: row.purchaseUnit,
        fabricWidthM: row.width,
        rollWeightKg: row.weight,
        rollLengthM: row.length,
        patternLengthM: row.patternLen,
        piecesPerMarker: row.piecesPerMarker,
        layerMode: row.layerMode,
        manualPiecesPerRoll: row.manualPiecesPerRoll,
        fabricUnitPrice: row.unitPrice,
        procurementMode: row.procurementMode,
        legacyFullSetTargetMultiplier: row.legacyFullSetTargetMultiplier,
        sourceRow: row.excelRow,
      };
      components.push(component);

      if (row.threadLines && row.threadPerLine) {
        bomItems.push({
          id: 'bom-' + row.excelRow + '-thread',
          productId: product.id,
          componentId: compId,
          materialId: 'mat-thread',
          materialName: 'نخ دوخت',
          category: 'accessory',
          unit: 'متر',
          consumptionPerPiece: row.threadLines * row.threadPerLine,
          stitchLineCount: row.threadLines,
          threadPerLine: row.threadPerLine,
          wasteAllowancePercent: 0,
          sourceColumn: 'AN:AQ',
          dataSource: 'excel_source',
        });
      }

      // Independent component-level OPC routing (covers ALL components including both upper & lower in split sets)
      var isCotton = row.fabricType === 'کتان' || row.fabricType === 'لینن';
      var isInternalSew = row.allocatedInternal === 1;
      var sewingMode = isInternalSew ? 'internal' : 'external';
      var cutRate = row.hasExcelCutting ? row.cuttingRateHr : null;
      var sewLines = row.hasExcelSewing ? row.sewingLinesPerPiece : null;

      routings.push(
        {
          id: 'rte-' + row.excelRow + '-cut',
          productId: product.id,
          componentId: compId,
          sequence: 1,
          operationId: 'op-cutting',
          operationName: 'برش',
          category: 'cutting',
          executionMode: 'internal',
          resourceId: 'res-cutting',
          preferredWorkshopIds: [],
          fallbackWorkshopId: '',
          difficulty: 'متوسط',
          piecesPerHour: cutRate,
          suggestedPiecesPerHour: 300,
          standardUnit: 'قطعه/ساعت',
          leadTimeDays: 2,
          costPerPiece: 0,
          costDataSource: 'missing',
          dataSource: row.hasExcelCutting ? 'excel_source' : 'missing',
          excelRef: row.hasExcelCutting ? 'MP 5-6-7!CL' + row.excelRow : 'MP 5-6-7!CL' + row.excelRow + ' (خالی)',
          approved: Boolean(row.hasExcelCutting),
        },
        {
          id: 'rte-' + row.excelRow + '-sew',
          productId: product.id,
          componentId: compId,
          sequence: 2,
          operationId: 'op-sewing',
          operationName: 'دوخت' + (row.splitPartName ? ' (' + (position === 'upper' ? 'بالا' : 'پایین') + ')' : ''),
          category: 'sewing',
          executionMode: sewingMode,
          resourceId: isInternalSew ? 'res-sewing-internal' : undefined,
          preferredWorkshopIds: isInternalSew
            ? []
            : isCotton
            ? ['ws-madadi', 'ws-ahmadi']
            : ['ws-pedar-hosseinzadeh', 'ws-taherpour'],
          fallbackWorkshopId: isInternalSew ? 'ws-pedar-hosseinzadeh' : (isCotton ? 'ws-ahmadi' : 'ws-mohammadi-karaj'),
          sewingMaterialType: isCotton ? 'کتان' : 'دورس',
          difficulty: 'متوسط',
          stitchLinesPerPiece: sewLines,
          suggestedStitchLinesPerPiece: row.splitPartName ? 19 : (row.productType === 'ست' ? 38 : 23),
          standardUnit: 'خط دوخت/قطعه',
          leadTimeDays: isInternalSew ? 4 : 7,
          costPerPiece: 0,
          suggestedCostPerPiece: isInternalSew ? 45000 : (isCotton ? 85000 : 65000),
          costDataSource: 'missing',
          allocatedInternalFlag: isInternalSew ? 1 : 0,
          dataSource: row.hasExcelSewing ? 'excel_source' : 'missing',
          excelRef: row.hasExcelSewing ? 'MP 5-6-7!EP' + row.excelRow + ':EV' + row.excelRow : 'MP 5-6-7!EP' + row.excelRow + ':FM' + row.excelRow + ' (خالی)',
          approved: Boolean(row.hasExcelSewing),
        },
        {
          id: 'rte-' + row.excelRow + '-iron',
          productId: product.id,
          componentId: compId,
          sequence: 3,
          operationId: 'op-ironing',
          operationName: 'اتو و بسته‌بندی',
          category: 'ironing',
          executionMode: 'internal',
          resourceId: 'res-ironing',
          preferredWorkshopIds: [],
          fallbackWorkshopId: '',
          difficulty: 'آسان',
          piecesPerHour: null,
          suggestedPiecesPerHour: 450,
          standardUnit: 'قطعه/ساعت',
          leadTimeDays: 2,
          costPerPiece: 0,
          costDataSource: 'missing',
          dataSource: 'missing',
          excelRef: 'MP 5-6-7!FN' + row.excelRow + ' (خالی · مرجع پایه Data!AZ16=450)',
          approved: false,
        }
      );

      var piecesS1 = row.piecesPerProduct * row.modelCount * row.sizeCount * row.colorCount * row.packsS1;
      var compTargetS1 = row.splitPartName && !row.legacyFullSetTargetMultiplier ? piecesS1 / 2 : piecesS1;
      var w1 = row.rowNum <= 4 ? Math.round(compTargetS1 * 0.25) : 0;
      var w2 = row.rowNum <= 4 ? Math.round(compTargetS1 * 0.25) : 0;
      var w3 = row.rowNum <= 4 ? Math.round(compTargetS1 * 0.25) : 0;
      var w4 = row.rowNum <= 4 ? compTargetS1 - (w1 + w2 + w3) : 0;

      planItems.push({
        id: 'plan-s1-' + row.excelRow,
        periodId: 'period-shahrivar',
        scenarioId: 'scenario-1',
        productId: product.id,
        componentId: compId,
        plannedPacks: row.packsS1,
        priority: row.rowNum <= 10 ? 1 : row.rowNum <= 25 ? 2 : 3,
        weeklyAllocation: { week1: w1, week2: w2, week3: w3, week4: w4 },
        allocationMethod: row.rowNum <= 4 ? 'equal_split_seed' : 'unallocated',
        isActive: true,
      });

      var piecesS2 = row.piecesPerProduct * row.modelCount * row.sizeCount * row.colorCount * row.packsS2;
      var compTargetS2 = row.splitPartName && !row.legacyFullSetTargetMultiplier ? piecesS2 / 2 : piecesS2;
      var w2_1 = row.rowNum <= 4 ? Math.round(compTargetS2 * 0.25) : 0;
      var w2_2 = row.rowNum <= 4 ? Math.round(compTargetS2 * 0.25) : 0;
      var w2_3 = row.rowNum <= 4 ? Math.round(compTargetS2 * 0.25) : 0;
      var w2_4 = row.rowNum <= 4 ? compTargetS2 - (w2_1 + w2_2 + w2_3) : 0;

      planItems.push({
        id: 'plan-s2-' + row.excelRow,
        periodId: 'period-shahrivar',
        scenarioId: 'scenario-2',
        productId: product.id,
        componentId: compId,
        plannedPacks: row.packsS2,
        priority: row.rowNum <= 10 ? 1 : row.rowNum <= 25 ? 2 : 3,
        weeklyAllocation: { week1: w2_1, week2: w2_2, week3: w2_3, week4: w2_4 },
        allocationMethod: row.rowNum <= 4 ? 'equal_split_seed' : 'unallocated',
        isActive: true,
      });
    }

    var materials = [
      { id: 'mat-selanik', code: 'FAB-SEL', name: 'سلانیک', category: 'fabric', unit: 'کیلو', unitCost: 1800000, suppliers: ['قدرتی', 'امید تریکو'] },
      { id: 'mat-dors-2', code: 'FAB-DR2', name: 'دورس دونخ', category: 'fabric', unit: 'کیلو', unitCost: 1750000, suppliers: ['قدرتی', 'امید تریکو', 'تارابافت', 'یسنا', 'پرسپولیس', 'درفشیران'] },
      { id: 'mat-dors-brushed', code: 'FAB-DRB', name: 'دورس خارخورده', category: 'fabric', unit: 'کیلو', unitCost: 1850000, suppliers: ['تارابافت', 'یسنا', 'درفشیران', 'قدرتی'] },
      { id: 'mat-dors-3', code: 'FAB-DR3', name: 'دورس سه نخ', category: 'fabric', unit: 'کیلو', unitCost: 1750000, suppliers: ['پرسپولیس', 'قدرتی', 'درفشیران'] },
      { id: 'mat-cotton', code: 'FAB-CTN', name: 'کتان', category: 'fabric', unit: 'متری', unitCost: 479000, suppliers: ['عبدالهی', 'نوابی'] },
      { id: 'mat-linen', code: 'FAB-LIN', name: 'لینن', category: 'fabric', unit: 'متری', unitCost: 350000, suppliers: ['عبدالهی', 'نوابی'] },
      { id: 'mat-ribbing', code: 'FAB-RIB', name: 'کشبافت', category: 'fabric', unit: 'کیلو', unitCost: 1550000, suppliers: ['قدرتی', 'امید تریکو'] },
      { id: 'mat-jersey-plain', code: 'FAB-JRP', name: 'پنبه یکرو ساده', category: 'fabric', unit: 'کیلو', unitCost: 1750000, suppliers: ['یسنا', 'پرسپولیس'] },
      { id: 'mat-jersey-print', code: 'FAB-JRT', name: 'پنبه یکرو طرح دار', category: 'fabric', unit: 'کیلو', unitCost: 1750000, suppliers: ['یسنا', 'پرسپولیس'] },
      { id: 'mat-thread', code: 'ACC-THR', name: 'نخ دوخت', category: 'accessory', unit: 'متر', unitCost: 12, suppliers: ['تأمین‌کننده عمومی'] },
      { id: 'mat-button', code: 'ACC-BTN', name: 'دکمه', category: 'accessory', unit: 'عدد', unitCost: 1500, suppliers: ['جعفری'] },
      { id: 'mat-zip', code: 'ACC-ZIP', name: 'زیپ', category: 'accessory', unit: 'عدد', unitCost: 12000, suppliers: ['منصوری', 'شیرخدا'] },
      { id: 'mat-elastic', code: 'ACC-ELS', name: 'کش', category: 'accessory', unit: 'کیلو', unitCost: 350000, suppliers: ['جاوید', 'شیرخدا'] },
      { id: 'mat-size-label', code: 'ACC-SZL', name: 'مارک سایز / انگیزشی / شست', category: 'accessory', unit: 'عدد', unitCost: 800, suppliers: ['نادری', 'شیر خدا'] },
      { id: 'mat-cord', code: 'ACC-CRD', name: 'بند', category: 'accessory', unit: 'عدد', unitCost: 2500, suppliers: ['شیر خدا', 'جاوید'] },
      { id: 'mat-trim-ribbon', code: 'TRM-RBN', name: 'نوار قلاب‌بافی / پاپیون / روبان', category: 'trim', unit: 'متر', unitCost: 6500, suppliers: ['قنبری'] },
      { id: 'mat-flower', code: 'TRM-FLW', name: 'گل تزئینی', category: 'trim', unit: 'عدد', unitCost: 8000, suppliers: ['قنبری', 'عبدالهی'] },
      { id: 'mat-collar', code: 'TRM-CLR', name: 'یقه آماده', category: 'trim', unit: 'عدد', unitCost: 22000, suppliers: ['کارخونه یقه آماده'] },
      { id: 'mat-cellophane', code: 'PKG-CEL', name: 'سلفون بسته‌بندی', category: 'packaging', unit: 'عدد', unitCost: 4200, suppliers: ['مقیمی', 'منفی'] },
      { id: 'mat-label', code: 'PKG-LBL', name: 'لیبل', category: 'packaging', unit: 'عدد', unitCost: 750, suppliers: ['خسروی', 'نادری'] },
      { id: 'mat-hangtag', code: 'PKG-TAG', name: 'کارت آویز', category: 'packaging', unit: 'عدد', unitCost: 900, suppliers: ['حسینی', 'خسروی'] },
      { id: 'mat-pin', code: 'PKG-PIN', name: 'سنجاق گلابی', category: 'packaging', unit: 'عدد', unitCost: 150, suppliers: ['شیر خدا', 'پسر حسینی'] },
    ];

    var operations = [
      { id: 'op-cutting', code: 'OP-CUT', name: 'برش', category: 'cutting', defaultUnit: 'قطعه/ساعت', isInternalCapable: true, isExternalCapable: false, sourceColumnGroup: 'CL:CM' },
      { id: 'op-embroidery', code: 'OP-EMB', name: 'گلدوزی', category: 'embroidery', defaultUnit: 'قطعه', isInternalCapable: false, isExternalCapable: true, sourceColumnGroup: 'CN:CV' },
      { id: 'op-printing', code: 'OP-PRT', name: 'چاپ', category: 'printing', defaultUnit: 'قطعه', isInternalCapable: false, isExternalCapable: true, sourceColumnGroup: 'CW:DE' },
      { id: 'op-laser', code: 'OP-LSR', name: 'لیزر (سرزیپ / سوکت / دکمه)', category: 'laser', defaultUnit: 'قطعه', isInternalCapable: false, isExternalCapable: true, sourceColumnGroup: 'DF:DO' },
      { id: 'op-dyeing', code: 'OP-DYE', name: 'رنگرزی نوار', category: 'dyeing', defaultUnit: 'قطعه', isInternalCapable: false, isExternalCapable: true, sourceColumnGroup: 'DP:DT' },
      { id: 'op-pressing', code: 'OP-PRS', name: 'پرس نگین و خرجکار', category: 'pressing', defaultUnit: 'قطعه', isInternalCapable: true, isExternalCapable: true, sourceColumnGroup: 'DU:DY' },
      { id: 'op-buttonhole', code: 'OP-BTN', name: 'دکمه و مادگی', category: 'buttonhole', defaultUnit: 'قطعه', isInternalCapable: false, isExternalCapable: true, sourceColumnGroup: 'DZ:ED' },
      { id: 'op-piping', code: 'OP-PIP', name: 'تولید گان', category: 'piping', defaultUnit: 'قطعه', isInternalCapable: true, isExternalCapable: true, sourceColumnGroup: 'EE:EH' },
      { id: 'op-washing', code: 'OP-WSH', name: 'شستشو', category: 'washing', defaultUnit: 'قطعه', isInternalCapable: false, isExternalCapable: true, sourceColumnGroup: 'EI:EM' },
      { id: 'op-sewing', code: 'OP-SEW', name: 'دوخت', category: 'sewing', defaultUnit: 'خط/دقیقه', isInternalCapable: true, isExternalCapable: true, sourceColumnGroup: 'EN:FM' },
      { id: 'op-ironing', code: 'OP-IRN', name: 'اتو و بسته‌بندی', category: 'ironing', defaultUnit: 'قطعه/ساعت', isInternalCapable: true, isExternalCapable: false, sourceColumnGroup: 'FN:FO' },
    ];

    var resources = [
      {
        id: 'res-cutting',
        name: 'واحد برش داخلی (یل کیدز)',
        department: 'cutting',
        workerCount: 3,
        helperCount: 6,
        tableCount: 5,
        machineCount: 6,
        machineLabel: 'قیچی برش',
        ratePerWorkerPerHour: 100,
        totalHourlyPieceCapacity: 300,
        shiftCount: 1,
        shiftHours: 8,
        workingDaysPerMonth: 25,
        availabilityPercent: 100,
        efficiencyPercent: 100,
        utilizationPercent: 100,
        setupTimeMinutesPerBatch: 0,
        standardUnit: 'قطعه/ساعت',
        dataSource: 'excel_source',
        excelRef: 'Data!Z11:AH11 (375/ساعت فروردین) · MP 5-6-7!CL117 (300/ساعت شهریور)',
        active: true,
        notes: 'ظرفیت اسمی فروردین ۳۷۵ قطعه/ساعت (۳ برشکار×۱۲۵) و برنامه شهریور ۳۰۰ قطعه/ساعت (۳×۱۰۰). ۶ کمک‌برشکار، ۵ میز، ۶ قیچی.',
      },
      {
        id: 'res-sewing-internal',
        name: 'خط دوخت داخلی (یل کیدز)',
        department: 'sewing_internal',
        workerCount: 30,
        helperCount: 0,
        tableCount: 0,
        machineCount: 30,
        machineLabel: 'چرخ دوخت صنعتی',
        ratePerWorkerPerMinute: 3.2,
        totalHourlyLineCapacity: 5760,
        shiftCount: 1,
        shiftHours: 8,
        workingDaysPerMonth: 25,
        availabilityPercent: 100,
        efficiencyPercent: 100,
        utilizationPercent: 100,
        setupTimeMinutesPerBatch: 0,
        standardUnit: 'خط دوخت/دقیقه',
        dataSource: 'excel_source',
        excelRef: 'Data!AJ14:AO14 · MP 5-6-7!EQ117=96, ER117=5760',
        active: true,
        notes: 'ظرفیت شهریور: ۳۰ چرخکار × ۳.۲ خط/دقیقه = ۹۶ خط/دقیقه = ۵٬۷۶۰ خط/ساعت = ۱٬۱۵۲٬۰۰۰ خط/ماه (در فروردین ۳۱ چرخکار = ۹۹.۲ خط/دقیقه).',
      },
      {
        id: 'res-ironing',
        name: 'واحد اتو و کنترل نهایی (یل کیدز)',
        department: 'ironing',
        workerCount: 6,
        helperCount: 0,
        tableCount: 5,
        machineCount: 6,
        machineLabel: 'میز و اتو بخار',
        ratePerWorkerPerHour: 75,
        totalHourlyPieceCapacity: 450,
        shiftCount: 1,
        shiftHours: 8,
        workingDaysPerMonth: 25,
        availabilityPercent: 100,
        efficiencyPercent: 100,
        utilizationPercent: 100,
        setupTimeMinutesPerBatch: 0,
        standardUnit: 'قطعه/ساعت',
        dataSource: 'excel_source',
        excelRef: 'Data!AV16:BC16 (شهریور ۴۵۰/ساعت · فروردین ۶۰۰/ساعت)',
        active: true,
        notes: '۶ اتوکار، ۵ میز، ۶ اتو. توان شهریور: ۶ × ۷۵ = ۴۵۰ قطعه/ساعت (۳٬۶۰۰/روز · ۹۰٬۰۰۰/ماه). ستون FN در MP 5-6-7 خالی است.',
      },
    ];

    var workshops = [
      { id: 'ws-hashemi', name: 'کارگاه چاپ هاشمی', location: 'تهران', capabilities: ['printing'], leadTimeDays: 4, monthlyCapacityPieces: 15000, status: 'available', dataSource: 'excel_source', excelRef: 'Data!M12:N12', active: true },
      { id: 'ws-davood', name: 'کارگاه چاپ داود', location: 'تهران', capabilities: ['printing'], leadTimeDays: 5, monthlyCapacityPieces: 14000, status: 'available', dataSource: 'excel_source', excelRef: 'Data!N13', active: true },
      { id: 'ws-soleimani', name: 'کارگاه چاپ سلیمانی', location: 'تهران', capabilities: ['printing'], leadTimeDays: 4, monthlyCapacityPieces: 12000, status: 'available', dataSource: 'excel_source', excelRef: 'Data!N14', active: true },
      { id: 'ws-tehran-print', name: 'کارگاه چاپ تهران', location: 'تهران', capabilities: ['printing'], leadTimeDays: 5, monthlyCapacityPieces: 16000, status: 'available', dataSource: 'excel_source', excelRef: 'Data!N15', active: true },
      { id: 'ws-mehrani', name: 'کارگاه گلدوزی مهرانی', location: 'تهران', capabilities: ['embroidery'], leadTimeDays: 5, monthlyCapacityPieces: 12000, status: 'available', dataSource: 'excel_source', excelRef: 'Data!M16:N16', active: true },
      { id: 'ws-shenaei', name: 'کارگاه گلدوزی شنایی', location: 'تهران', capabilities: ['embroidery'], leadTimeDays: 4, monthlyCapacityPieces: 11000, status: 'available', dataSource: 'excel_source', excelRef: 'Data!N17', active: true },
      { id: 'ws-mohammadi-emb', name: 'کارگاه گلدوزی محمدی', location: 'تهران', capabilities: ['embroidery'], leadTimeDays: 5, monthlyCapacityPieces: 12000, status: 'available', dataSource: 'excel_source', excelRef: 'Data!N18', active: true },
      { id: 'ws-madani', name: 'کارگاه گلدوزی مدنی', location: 'تهران', capabilities: ['embroidery'], leadTimeDays: 6, monthlyCapacityPieces: 10000, status: 'available', dataSource: 'excel_source', excelRef: 'Data!N19', active: true },
      { id: 'ws-madadi', name: 'کارگاه دوخت کتان مددی', location: 'اسلامشهر', capabilities: ['sewing'], sewingSpecialty: 'کتان', monthlyCapacityPieces: 18000, leadTimeDays: 8, status: 'available', dataSource: 'excel_source', excelRef: 'Data!M20:O21', active: true },
      { id: 'ws-ahmadi', name: 'کارگاه دوخت کتان احمدی', location: 'تهران', capabilities: ['sewing'], sewingSpecialty: 'کتان', monthlyCapacityPieces: 12000, leadTimeDays: 9, status: 'available', dataSource: 'excel_source', excelRef: 'Data!N22', active: true },
      { id: 'ws-pedar-hosseinzadeh', name: 'کارگاه دوخت دورس پدر حسین‌زاده', location: 'اسلامشهر', capabilities: ['sewing'], sewingSpecialty: 'دورس', monthlyCapacityPieces: 16000, leadTimeDays: 7, status: 'available', dataSource: 'excel_source', excelRef: 'Data!M24:O25', active: true },
      { id: 'ws-taherpour', name: 'کارگاه دوخت دورس طاهرپور', location: 'اسلامشهر', capabilities: ['sewing'], sewingSpecialty: 'دورس', monthlyCapacityPieces: 14000, leadTimeDays: 7, status: 'available', dataSource: 'excel_source', excelRef: 'Data!N26:O26', active: true },
      { id: 'ws-mohammadi-karaj', name: 'کارگاه دوخت دورس محمدی', location: 'کرج', capabilities: ['sewing'], sewingSpecialty: 'دورس', monthlyCapacityPieces: 15000, leadTimeDays: 8, status: 'available', dataSource: 'excel_source', excelRef: 'Data!N27:O27', active: true },
      { id: 'ws-mehdizadeh', name: 'کارگاه دوخت دورس مهدی‌زاده', location: 'ری', capabilities: ['sewing'], sewingSpecialty: 'دورس', monthlyCapacityPieces: 12000, leadTimeDays: 8, status: 'available', dataSource: 'excel_source', excelRef: 'Data!N28:O28', active: true },
      { id: 'ws-biglari', name: 'کارگاه دوخت دورس بیگلری', location: 'بوئین زهرا', capabilities: ['sewing'], sewingSpecialty: 'دورس', monthlyCapacityPieces: 15000, leadTimeDays: 10, status: 'available', dataSource: 'excel_source', excelRef: 'Data!N29:O29', active: true },
      { id: 'ws-mohammadnejad', name: 'کارگاه دوخت دورس محمدنژاد', location: 'اسلامشهر', capabilities: ['sewing'], sewingSpecialty: 'دورس', monthlyCapacityPieces: 13000, leadTimeDays: 7, status: 'available', dataSource: 'excel_source', excelRef: 'Data!N30:O30', active: true },
      { id: 'ws-gorgan', name: 'کارگاه دوخت دورس گرگان', location: 'گرگان', capabilities: ['sewing'], sewingSpecialty: 'دورس', monthlyCapacityPieces: 20000, leadTimeDays: 11, status: 'available', dataSource: 'excel_source', excelRef: 'Data!O31', active: true },
      { id: 'ws-buttonhole', name: 'کارگاه خدمات دکمه و مادگی', location: 'تهران', capabilities: ['buttonhole'], leadTimeDays: 2, monthlyCapacityPieces: 25000, status: 'available', dataSource: 'excel_source', excelRef: 'Data!M32', active: true },
      { id: 'ws-collar-ready', name: 'کارخانه یقه آماده', location: 'تهران', capabilities: ['piping', 'pressing'], leadTimeDays: 3, monthlyCapacityPieces: 20000, status: 'available', dataSource: 'excel_source', excelRef: 'Data!M33', active: true },
      { id: 'ws-wash', name: 'کارگاه شستشو', location: 'اسلامشهر', capabilities: ['washing', 'dyeing'], leadTimeDays: 3, monthlyCapacityPieces: 18000, status: 'available', dataSource: 'excel_source', excelRef: 'Data!M34', active: true },
    ];

    var seasonalityCalendar = [
      { monthNumber: 1, monthName: 'فروردین', sleeveType: 'آستین کوتاه', productCategory: 'تیشرت' },
      { monthNumber: 2, monthName: 'اردیبهشت', sleeveType: 'آستین کوتاه', productCategory: 'تیشرت' },
      { monthNumber: 3, monthName: 'خرداد', sleeveType: 'آستین کوتاه', productCategory: 'تیشرت' },
      { monthNumber: 4, monthName: 'تیر', sleeveType: 'آستین بلند', productCategory: 'سویشرت' },
      { monthNumber: 5, monthName: 'مرداد', sleeveType: 'آستین بلند', productCategory: 'تولید پاییز' },
      { monthNumber: 6, monthName: 'شهریور', sleeveType: 'آستین بلند', productCategory: 'تولید پاییز' },
      { monthNumber: 7, monthName: 'مهر', sleeveType: 'آستین بلند', productCategory: 'سویشرت/هودی' },
      { monthNumber: 8, monthName: 'آبان', sleeveType: 'آستین بلند', productCategory: 'سویشرت/هودی' },
      { monthNumber: 9, monthName: 'آذر', sleeveType: 'آستین بلند', productCategory: 'سویشرت/هودی' },
      { monthNumber: 10, monthName: 'دی', sleeveType: 'آستین کوتاه', productCategory: 'آماده‌سازی بهار' },
      { monthNumber: 11, monthName: 'بهمن', sleeveType: 'آستین کوتاه', productCategory: 'آماده‌سازی بهار' },
      { monthNumber: 12, monthName: 'اسفند', sleeveType: 'آستین کوتاه', productCategory: 'آماده‌سازی بهار' },
    ];

    var periods = [
      {
        id: 'period-shahrivar',
        code: 'MP-5-6-7-M6',
        name: 'تولید شهریور ۶ (برنامه فروش مهر ۷)',
        monthNumber: 6,
        totalCalendarDays: 31,
        holidayDays: [7, 14, 21, 28, 30, 31],
        shiftHours: 8,
        target3MonthPieces: 300000,
        targetMonthlySalesPieces: 100000,
        internalSewingWorkers: 30,
        internalSewingMonthlyCapacity: 30000,
        weeks: [
          { weekIndex: 1, label: 'هفته ۱ شهریور', startDateLabel: '۱ شهریور', endDateLabel: '۷ شهریور', startDay: 1, endDay: 7, workingDays: 6 },
          { weekIndex: 2, label: 'هفته ۲ شهریور', startDateLabel: '۸ شهریور', endDateLabel: '۱۴ شهریور', startDay: 8, endDay: 14, workingDays: 6 },
          { weekIndex: 3, label: 'هفته ۳ شهریور', startDateLabel: '۱۵ شهریور', endDateLabel: '۲۱ شهریور', startDay: 15, endDay: 21, workingDays: 6 },
          { weekIndex: 4, label: 'هفته ۴ شهریور', startDateLabel: '۲۲ شهریور', endDateLabel: '۳۱ شهریور', startDay: 22, endDay: 31, workingDays: 7 },
        ],
      },
    ];

    var scenarios = [
      {
        id: 'scenario-1',
        key: 'scenario_1',
        name: 'سناریو ۱ — پلن A (واقع‌بینانه)',
        description: 'برنامه مبنای استخراج‌شده از ستون N کاربرگ MP 5-6-7 (۷۷٬۹۲۰ قطعه هدف / ۸۳٬۰۷۶ قطعه واقعی)',
        scenarioMode: 'independent',
        baseScenarioId: null,
        packDeltaOffset: 0,
        isBaseline: true,
        createdAt: '2026-12-06T00:00:00.000Z',
        snapshots: [],
      },
      {
        id: 'scenario-2',
        key: 'scenario_2',
        name: 'سناریو ۲ — پلن B (مشتق‌شده O = N + 5)',
        description: 'برنامه جایگزین مبتنی بر ستون O کاربرگ MP 5-6-7 (به‌صورت خودکار برابر N + 5 یا مستقل قابل تغییر)',
        scenarioMode: 'derived_plus_5',
        baseScenarioId: 'scenario-1',
        packDeltaOffset: 5,
        isBaseline: false,
        createdAt: '2026-12-06T00:00:00.000Z',
        snapshots: [],
      },
    ];

    var ganttTasks = [
      { id: 'gt-1-cut', isDemo: true, orderId: 'po-101', planItemId: 'plan-s1-117', productId: 'prod-1', componentId: 'comp-117', operationId: 'op-cutting', title: 'برش · سلانیک یقه گرد کوچک', resourceId: 'res-cutting', resourceName: 'واحد برش داخلی (یل کیدز)', department: 'cutting', startDay: 1, durationDays: 3, plannedQuantity: 1294, actualQuantity: 1294, priority: 1, status: 'completed' },
      { id: 'gt-1-sew', isDemo: true, orderId: 'po-102', planItemId: 'plan-s1-117', productId: 'prod-1', componentId: 'comp-117', operationId: 'op-sewing', title: 'دوخت · سلانیک یقه گرد کوچک', resourceId: 'res-sewing-internal', resourceName: 'خط دوخت داخلی (یل کیدز)', department: 'sewing_internal', startDay: 4, durationDays: 5, plannedQuantity: 1294, actualQuantity: 820, priority: 1, status: 'in_progress', dependsOnTaskId: 'gt-1-cut' },
      { id: 'gt-1-irn', isDemo: true, orderId: '', planItemId: 'plan-s1-117', productId: 'prod-1', componentId: 'comp-117', operationId: 'op-ironing', title: 'اتو · سلانیک یقه گرد کوچک', resourceId: 'res-ironing', resourceName: 'واحد اتو و کنترل نهایی (یل کیدز)', department: 'ironing', startDay: 9, durationDays: 2, plannedQuantity: 1294, actualQuantity: 0, priority: 1, status: 'ready', dependsOnTaskId: 'gt-1-sew' },
      { id: 'gt-2-cut', isDemo: true, orderId: '', planItemId: 'plan-s1-118', productId: 'prod-2', componentId: 'comp-118', operationId: 'op-cutting', title: 'برش · سلانیک یقه گرد بزرگ', resourceId: 'res-cutting', resourceName: 'واحد برش داخلی (یل کیدز)', department: 'cutting', startDay: 3, durationDays: 4, plannedQuantity: 1952, actualQuantity: 0, priority: 1, status: 'ready' },
      { id: 'gt-2-sew', isDemo: true, orderId: 'po-103', planItemId: 'plan-s1-118', productId: 'prod-2', componentId: 'comp-118', operationId: 'op-sewing', title: 'دوخت · سلانیک یقه گرد بزرگ', resourceId: 'res-sewing-internal', resourceName: 'خط دوخت داخلی (یل کیدز)', department: 'sewing_internal', startDay: 7, durationDays: 6, plannedQuantity: 1952, actualQuantity: 450, priority: 1, status: 'in_progress', dependsOnTaskId: 'gt-2-cut' },
      { id: 'gt-7-cut', isDemo: true, orderId: '', planItemId: 'plan-s1-124', productId: 'prod-7', componentId: 'comp-124', operationId: 'op-cutting', title: 'برش · شلوار کتان (پایین)', resourceId: 'res-cutting', resourceName: 'واحد برش داخلی (یل کیدز)', department: 'cutting', startDay: 6, durationDays: 4, plannedQuantity: 1317, actualQuantity: 0, priority: 1, status: 'ready' },
      { id: 'gt-7-sew', isDemo: true, orderId: 'po-104', planItemId: 'plan-s1-124', productId: 'prod-7', componentId: 'comp-124', operationId: 'op-sewing', title: 'دوخت بیرون · شلوار کتان (مددی)', resourceId: 'ws-madadi', resourceName: 'کارگاه دوخت کتان مددی', department: 'sewing_external', startDay: 10, durationDays: 8, plannedQuantity: 1317, actualQuantity: 0, priority: 1, status: 'planned', dependsOnTaskId: 'gt-7-cut' },
      { id: 'gt-33-cut', isDemo: true, orderId: '', planItemId: 'plan-s1-162', productId: 'prod-33', componentId: 'comp-162', operationId: 'op-cutting', title: 'برش · شلوار مدل جدید ۲', resourceId: 'res-cutting', resourceName: 'واحد برش داخلی (یل کیدز)', department: 'cutting', startDay: 11, durationDays: 4, plannedQuantity: 2940, actualQuantity: 0, priority: 2, status: 'ready' },
      { id: 'gt-33-sew', isDemo: true, orderId: '', planItemId: 'plan-s1-162', productId: 'prod-33', componentId: 'comp-162', operationId: 'op-sewing', title: 'دوخت بیرون · شلوار مدل جدید ۲ (پدر حسین‌زاده)', resourceId: 'ws-pedar-hosseinzadeh', resourceName: 'کارگاه دوخت دورس پدر حسین‌زاده', department: 'sewing_external', startDay: 15, durationDays: 7, plannedQuantity: 2940, actualQuantity: 0, priority: 2, status: 'planned', dependsOnTaskId: 'gt-33-cut' },
    ];

    var productionOrders = [
      { id: 'po-101', isDemo: true, orderNumber: 'PO-1404-0601', periodId: 'period-shahrivar', scenarioId: 'scenario-1', productId: 'prod-1', componentId: 'comp-117', operationId: 'op-cutting', operationName: 'برش', operationCategory: 'cutting', resourceId: 'res-cutting', resourceOrWorkshopName: 'واحد برش داخلی (یل کیدز)', plannedQuantity: 1294, completedQuantity: 1294, rejectedQuantity: 0, plannedStartDate: '1404/06/01', plannedFinishDate: '1404/06/03', actualStartDate: '1404/06/01', actualFinishDate: '1404/06/03', priority: 1, status: 'completed', notes: 'تکمیل کامل برش ۱۲ طاقه سلانیک بدون کسری (داده نمونه).' },
      { id: 'po-102', isDemo: true, orderNumber: 'PO-1404-0602', periodId: 'period-shahrivar', scenarioId: 'scenario-1', productId: 'prod-1', componentId: 'comp-117', operationId: 'op-sewing', operationName: 'دوخت', operationCategory: 'sewing', resourceId: 'res-sewing-internal', resourceOrWorkshopName: 'خط دوخت داخلی (یل کیدز)', plannedQuantity: 1294, completedQuantity: 820, rejectedQuantity: 14, plannedStartDate: '1404/06/04', plannedFinishDate: '1404/06/09', actualStartDate: '1404/06/04', priority: 1, status: 'in_progress', notes: 'در حال دوخت در خط داخل با ۳۰ چرخ‌کار (داده نمونه).' },
      { id: 'po-103', isDemo: true, orderNumber: 'PO-1404-0603', periodId: 'period-shahrivar', scenarioId: 'scenario-1', productId: 'prod-2', componentId: 'comp-118', operationId: 'op-sewing', operationName: 'دوخت', operationCategory: 'sewing', resourceId: 'res-sewing-internal', resourceOrWorkshopName: 'خط دوخت داخلی (یل کیدز)', plannedQuantity: 1952, completedQuantity: 450, rejectedQuantity: 8, plannedStartDate: '1404/06/07', plannedFinishDate: '1404/06/13', actualStartDate: '1404/06/07', priority: 1, status: 'in_progress', notes: 'سفارش نمونه دوخت مدل بزرگ' },
      { id: 'po-104', isDemo: true, orderNumber: 'PO-1404-0604', periodId: 'period-shahrivar', scenarioId: 'scenario-1', productId: 'prod-7', componentId: 'comp-124', operationId: 'op-sewing', operationName: 'دوخت (پایین)', operationCategory: 'sewing', resourceId: 'ws-madadi', resourceOrWorkshopName: 'کارگاه دوخت کتان مددی', plannedQuantity: 1317, completedQuantity: 0, rejectedQuantity: 0, plannedStartDate: '1404/06/10', plannedFinishDate: '1404/06/18', priority: 1, status: 'waiting', delayReason: 'انتظار تکمیل برش شلوار کتان و ارسال به اسلامشهر' },
      { id: 'po-105', isDemo: true, orderNumber: 'PO-1404-0605', periodId: 'period-shahrivar', scenarioId: 'scenario-1', productId: 'prod-27', componentId: 'comp-151', operationId: 'op-cutting', operationName: 'برش', operationCategory: 'cutting', resourceId: 'res-cutting', resourceOrWorkshopName: 'واحد برش داخلی (یل کیدز)', plannedQuantity: 4389, completedQuantity: 0, rejectedQuantity: 0, plannedStartDate: '1404/06/12', plannedFinishDate: '1404/06/16', priority: 2, status: 'ready' },
      { id: 'po-106', isDemo: true, orderNumber: 'PO-1404-0606', periodId: 'period-shahrivar', scenarioId: 'scenario-1', productId: 'prod-14', componentId: 'comp-131', operationId: 'op-sewing', operationName: 'دوخت', operationCategory: 'sewing', resourceId: 'ws-ahmadi', resourceOrWorkshopName: 'کارگاه دوخت کتان احمدی', plannedQuantity: 1650, completedQuantity: 0, rejectedQuantity: 0, plannedStartDate: '1404/06/14', plannedFinishDate: '1404/06/23', priority: 2, status: 'blocked', delayReason: 'نیاز به ثبت قد الگو و تایید نهایی پلات ست کت مصطفی' },
    ];

    // Demo executions strictly backing the demo completedQuantity values so CJ & Order actuals always originate from executions!
    var executions = [
      {
        id: 'exec-demo-101',
        isDemo: true,
        orderId: 'po-101',
        orderNumber: 'PO-1404-0601',
        periodId: 'period-shahrivar',
        weekIndex: 1,
        productId: 'prod-1',
        componentId: 'comp-117',
        operationId: 'op-cutting',
        operationName: 'برش',
        resourceId: 'res-cutting',
        workshopId: null,
        producedQty: 1294,
        rejectedQty: 0,
        reworkQty: 0,
        downtimeMinutes: 0,
        actualDurationHours: 4.3,
        operatorName: 'تیم برش یل کیدز (نمونه)',
        executionDate: '1404/06/03',
        verificationStatus: 'verified',
        notes: 'تکمیل کل برش ۱۲ طاقه سلانیک یقه گرد کوچک',
        timestamp: '2026-12-06T10:00:00.000Z',
      },
      {
        id: 'exec-demo-102',
        isDemo: true,
        orderId: 'po-102',
        orderNumber: 'PO-1404-0602',
        periodId: 'period-shahrivar',
        weekIndex: 1,
        productId: 'prod-1',
        componentId: 'comp-117',
        operationId: 'op-sewing',
        operationName: 'دوخت',
        resourceId: 'res-sewing-internal',
        workshopId: null,
        producedQty: 820,
        rejectedQty: 14,
        reworkQty: 6,
        downtimeMinutes: 25,
        actualDurationHours: 3.5,
        operatorName: 'خط ۱ دوخت داخل (نمونه)',
        executionDate: '1404/06/06',
        verificationStatus: 'verified',
        notes: 'گزارش شیفت اول دوخت سلانیک کوچک',
        timestamp: '2026-12-06T12:00:00.000Z',
      },
      {
        id: 'exec-demo-103',
        isDemo: true,
        orderId: 'po-103',
        orderNumber: 'PO-1404-0603',
        periodId: 'period-shahrivar',
        weekIndex: 2,
        productId: 'prod-2',
        componentId: 'comp-118',
        operationId: 'op-sewing',
        operationName: 'دوخت',
        resourceId: 'res-sewing-internal',
        workshopId: null,
        producedQty: 450,
        rejectedQty: 8,
        reworkQty: 0,
        downtimeMinutes: 15,
        actualDurationHours: 2.0,
        operatorName: 'خط ۱ دوخت داخل (نمونه)',
        executionDate: '1404/06/09',
        verificationStatus: 'verified',
        notes: 'گزارش اولیه دوخت سلانیک بزرگ',
        timestamp: '2026-12-06T14:00:00.000Z',
      },
    ];

    var correctiveActions = [
      {
        id: 'pdca-1',
        isDemo: true,
        title: 'بازبینی مصرف طاقه و قد الگو در ست کراب دامن بلند کتان',
        description: 'در کاربرگ مرجع (ردیف ۱۴۴-۱۴۵)، تیراژ هدف هر دو بخش بالا و پایین معادل کل ست (۲٬۵۶۰) محاسبه شده که موجب افزایش دو برابری سفارش پارچه می‌شود.',
        pdcaStage: 'check',
        relatedProductId: 'prod-22',
        relatedOperationName: 'برش',
        detectedIssue: 'اختلاف منطق تقسیم ۲ جز ست در محاسبه تعداد طاقه مورد نیاز',
        deviationMagnitude: '۲٬۵۶۰ قطعه اضافه در برآورد کل ست',
        rootCause: 'عدم تقسیم ستون P بر ۲ در فرمول ردیف ۱۴۴ کاربرگ اکسل',
        targetGoal: 'همسان‌سازی مصرف طاقه بالا/پایین در دوره بعدی',
        actionPlan: 'بررسی با طراح الگو و اصلاح ضریب تقسیم جزء ست',
        owner: 'سرپرست برنامه‌ریزی تولید',
        startDate: '1404/06/02',
        dueDate: '1404/06/10',
        actualResult: 'خطای فرمولی شناسایی و به‌عنوان استثنای مرجع مستند شد',
        effectivenessVerdict: 'needs_followup',
        standardizationAction: 'افزودن کنترل نسبت اجزای ست قبل از صدور سفارش پارچه',
        status: 'in_progress',
        history: [{ at: '2026-12-06T00:00:00.000Z', stage: 'check', note: 'ثبت اولیه مغایرت ردیف ۱۴۴-۱۴۵' }],
        createdAt: '2026-12-06T00:00:00.000Z',
      },
      {
        id: 'pdca-2',
        isDemo: true,
        title: 'تکمیل مشخصات پلات و قد الگوی مدل‌های بدون الگو (کت مصطفی و پولوشرت)',
        description: 'برای سه مدل کد ۱۴، ۱۷ و ۱۸ قد الگو در فایل پایه ثبت نشده و ظرفیت طاقه به صورت دستی (AG) وارد گردیده است.',
        pdcaStage: 'plan',
        relatedProductId: 'prod-14',
        relatedOperationName: 'برش',
        relatedProductionOrderId: 'po-106',
        detectedIssue: 'نبود قد الگو (AB) و تعداد قطعه در پلات (AD)',
        deviationMagnitude: '۳ مدل وابسته به ورود دستی ستون AG',
        rootCause: 'نهایی نشدن الگوی دیجیتال پیش از شروع برنامه شهریور',
        targetGoal: 'ثبت قد الگو و پلات قطعی پیش از برش سری بعدی',
        actionPlan: 'چیدمان دیجیتال پلات و ثبت در اطلاعات پایه محصولات',
        owner: 'واحد طراحی و الگوسازی',
        startDate: '1404/06/03',
        dueDate: '1404/06/12',
        status: 'open',
        history: [{ at: '2026-12-06T00:00:00.000Z', stage: 'plan', note: 'تعریف برنامه اصلاح الگو' }],
        createdAt: '2026-12-06T00:00:00.000Z',
      },
      {
        id: 'pdca-3',
        isDemo: true,
        title: 'کاهش ضایعات دوخت یقه در مدل سلانیک یقه گرد کوچک',
        description: 'ثبت ۱۴ عدد ضایعات در سفارش PO-1404-0602 به دلیل تنظیم کشش نخ سردوز.',
        pdcaStage: 'act',
        relatedProductId: 'prod-1',
        relatedOperationName: 'دوخت',
        relatedProductionOrderId: 'po-102',
        detectedIssue: 'نرخ ضایعات ۱.۷٪ در مرحله دوخت یقه',
        deviationMagnitude: '۱۴ قطعه ضایعات از ۸۲۰ قطعه دوخته‌شده',
        rootCause: 'نیاز به کالیبراسیون کشش نخ در چرخ‌های سردوز خط ۱',
        targetGoal: 'کاهش نرخ ضایعات به کمتر از ۰.۵٪',
        actionPlan: 'کالیبراسیون کشش نخ ۳ چرخ سردوز خط ۱',
        owner: 'سرپرست سالن دوخت داخل',
        startDate: '1404/06/05',
        dueDate: '1404/06/08',
        completedDate: '1404/06/07',
        actualResult: 'نرخ ضایعات در شیفت بعد به ۰.۳٪ کاهش یافت',
        effectivenessVerdict: 'effective',
        standardizationAction: 'چک‌لیست شروع شیفت کشش نخ به دستورالعمل خط ۱ اضافه شد',
        outcome: 'تنظیم مجدد ۳ چرخ سردوز انجام شد و کنترل کیفی نمونه‌گیری تایید گردید.',
        status: 'verified',
        history: [
          { at: '2026-12-06T08:00:00.000Z', stage: 'do', note: 'اجرای تنظیم کشش نخ' },
          { at: '2026-12-06T16:00:00.000Z', stage: 'act', note: 'تایید کنترل کیفیت و استانداردسازی چک‌لیست' },
        ],
        createdAt: '2026-12-06T00:00:00.000Z',
      },
    ];

    return {
      schemaVersion: 2,
      revision: 1,
      lastSavedAt: new Date().toISOString(),
      products: products,
      components: components,
      materials: materials,
      bomItems: bomItems,
      operations: operations,
      routings: routings,
      resources: resources,
      workshops: workshops,
      seasonalityCalendar: seasonalityCalendar,
      periods: periods,
      scenarios: scenarios,
      planItems: planItems,
      ganttTasks: ganttTasks,
      productionOrders: productionOrders,
      executions: executions,
      correctiveActions: correctiveActions,
      preferences: {
        theme: 'dark',
        activePeriodId: 'period-shahrivar',
        activeScenarioId: 'scenario-1',
        applyWasteAllowance: false,
        includeSuggestedCrAssumptions: false,
        showDemoOperationalData: true,
        weeklyAllocationMethod: 'priority_capacity_balanced',
      },
    };
  }

  var api = {
    createSeedDatabaseState: createSeedDatabaseState,
  };

  root.MP = root.MP || {};
  Object.assign(root.MP, api);
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
