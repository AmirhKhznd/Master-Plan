(function (root) {
  'use strict';

  function f(opts) {
    return {
      id: opts.id,
      sheet: opts.sheet || 'MP 5-6-7',
      columnCode: opts.columnCode,
      range: opts.range || (opts.sheet === 'Data' ? 'Data!' + opts.columnCode : 'MP 5-6-7!' + opts.columnCode + '117:' + opts.columnCode + '181'),
      fieldName: opts.fieldName,
      persianLabel: opts.persianLabel,
      dataType: opts.dataType || 'number',
      unit: opts.unit || '—',
      semanticClass: opts.semanticClass || 'formula_output',
      formula: opts.formula || 'ورودی کاربر / ثابت',
      dependencies: opts.dependencies || [],
      validationRule: opts.validationRule || 'غیرمنفی',
      nullable: Boolean(opts.nullable),
      editable: Boolean(opts.editable),
      confidenceStatus: opts.confidenceStatus || 'verified_excel',
    };
  }

  var SOURCE_FIELD_REGISTRY = [
    // Product & Structure (A..M)
    f({ id: 'mp-e', columnCode: 'E', fieldName: 'group', persianLabel: 'گروه سنی / جنسی محصول', dataType: 'string', semanticClass: 'user_input', editable: true }),
    f({ id: 'mp-f', columnCode: 'F', fieldName: 'productType', persianLabel: 'نوع محصول (تک / ست)', dataType: 'enum(تک|ست)', semanticClass: 'user_input', editable: true }),
    f({ id: 'mp-g', columnCode: 'G', fieldName: 'name', persianLabel: 'نام مدل / ردیف محصول', dataType: 'string', semanticClass: 'user_input', editable: true }),
    f({ id: 'mp-h', columnCode: 'H', fieldName: 'piecesPerProduct', persianLabel: 'تعداد تکه در هر محصول', dataType: 'integer', unit: 'قطعه', semanticClass: 'user_input', editable: true, validationRule: '>= 1' }),
    f({ id: 'mp-i', columnCode: 'I', fieldName: 'modelCount', persianLabel: 'تعداد مدل در پک', dataType: 'integer', unit: 'مدل', semanticClass: 'user_input', editable: true, validationRule: '>= 1' }),
    f({ id: 'mp-j', columnCode: 'J', fieldName: 'sizeCount', persianLabel: 'تعداد سایز در پک', dataType: 'integer', unit: 'سایز', semanticClass: 'user_input', editable: true, validationRule: '>= 1' }),
    f({ id: 'mp-l', columnCode: 'L', fieldName: 'colorCount', persianLabel: 'تعداد رنگ در پک', dataType: 'integer', unit: 'رنگ', semanticClass: 'user_input', editable: true, validationRule: '>= 1' }),

    // Planning Inputs & Derived Scenarios (N..S)
    f({ id: 'mp-n', columnCode: 'N', fieldName: 'packsS1', persianLabel: 'تعداد پک‌های تولیدی ۱ ماهه (سناریو ۱)', dataType: 'integer', unit: 'پک', semanticClass: 'user_input', editable: true, validationRule: '>= 0' }),
    f({ id: 'mp-o', columnCode: 'O', fieldName: 'packsS2', persianLabel: 'تعداد پک‌های تولیدی ۱ ماهه (سناریو ۲)', dataType: 'integer', unit: 'پک', semanticClass: 'formula_output', formula: 'O{r} = N{r} + 5 (حالت مشتق‌شده؛ قابل تغییر به مستقل)', dependencies: ['N'], editable: true, validationRule: '>= 0' }),
    f({ id: 'mp-p', columnCode: 'P', fieldName: 'targetPiecesS1', persianLabel: 'تعداد قطعات هدف ۱ ماهه (سناریو ۱)', dataType: 'number', unit: 'قطعه', semanticClass: 'formula_output', formula: 'P{r} = H{r}*I{r}*J{r}*L{r}*N{r} (در جزءهای ست تفکیک‌شده /۲؛ به‌جز استثنای ردیف ۱۴۴-۱۴۵)', dependencies: ['H', 'I', 'J', 'L', 'N'] }),
    f({ id: 'mp-q', columnCode: 'Q', fieldName: 'targetPiecesS2', persianLabel: 'تعداد قطعات هدف ۱ ماهه (سناریو ۲)', dataType: 'number', unit: 'قطعه', semanticClass: 'formula_output', formula: 'Q{r} = H{r}*I{r}*J{r}*L{r}*O{r} (در جزءهای ست /۲)', dependencies: ['H', 'I', 'J', 'L', 'O'] }),
    f({ id: 'mp-r-s', columnCode: 'R:S', range: 'MP 5-6-7!R183:S185', fieldName: 'totalTargetSummary', persianLabel: 'جمع کل قطعات هدف در سطح گروه / دوره', dataType: 'number', unit: 'قطعه', semanticClass: 'formula_output', formula: 'S183 = SUM(P117:P181) (= 77,920 در سناریو ۱)', dependencies: ['P'] }),

    // Fabric & Roll MR Engine (W..AM)
    f({ id: 'mp-w', columnCode: 'W', fieldName: 'fabricType', persianLabel: 'نوع پارچه جزء', dataType: 'string', semanticClass: 'user_input', editable: true }),
    f({ id: 'mp-x', columnCode: 'X', fieldName: 'purchaseUnit', persianLabel: 'واحد خرید پارچه (کیلو / متری)', dataType: 'enum(کیلو|متری)', semanticClass: 'user_input', editable: true }),
    f({ id: 'mp-y', columnCode: 'Y', fieldName: 'fabricWidthM', persianLabel: 'عرض پارچه (متر)', dataType: 'number', unit: 'متر', semanticClass: 'user_input', nullable: true, editable: true }),
    f({ id: 'mp-z', columnCode: 'Z', fieldName: 'rollWeightKg', persianLabel: 'وزن هر طاقه (کیلوگرم)', dataType: 'number', unit: 'کیلوگرم', semanticClass: 'user_input', nullable: true, editable: true }),
    f({ id: 'mp-aa', columnCode: 'AA', fieldName: 'rollLengthM', persianLabel: 'متراژ / طول هر طاقه (متر)', dataType: 'number', unit: 'متر', semanticClass: 'user_input', nullable: true, editable: true }),
    f({ id: 'mp-ab', columnCode: 'AB', fieldName: 'patternLengthM', persianLabel: 'قد الگو / مارکر (متر)', dataType: 'number', unit: 'متر', semanticClass: 'user_input', nullable: true, editable: true }),
    f({ id: 'mp-ad', columnCode: 'AD', fieldName: 'piecesPerMarker', persianLabel: 'تعداد قطعه در هر پلات', dataType: 'integer', unit: 'قطعه', semanticClass: 'user_input', nullable: true, editable: true }),
    f({ id: 'mp-ac', columnCode: 'AC', fieldName: 'layersPerRoll', persianLabel: 'تعداد لای هر طاقه', dataType: 'number', unit: 'لا', semanticClass: 'formula_output', formula: 'AC{r} = ROUNDDOWN(AA{r} / AB{r}, 0) یا بر مبنای حالت لایه', dependencies: ['AA', 'AB'] }),
    f({ id: 'mp-af', columnCode: 'AF', fieldName: 'piecesPerLayer', persianLabel: 'تعداد قطعه در هر لای', dataType: 'integer', unit: 'قطعه', semanticClass: 'formula_output', formula: 'AF{r} = AD{r} * layerMode (۱ یا ۲)', dependencies: ['AD'] }),
    f({ id: 'mp-ag', columnCode: 'AG', fieldName: 'piecesPerRoll', persianLabel: 'تعداد قطعات هر طاقه', dataType: 'number', unit: 'قطعه/طاقه', semanticClass: 'formula_output', formula: 'AG{r} = (AA{r}/AB{r})*AD{r}؛ استثنای ورودی دستی در ردیف‌های ۱۳۱ (۷۵)، ۱۳۴ (۱۲۰)، ۱۳۵ (۸۰)', dependencies: ['AA', 'AB', 'AD', 'AC', 'AF'], editable: true, validationRule: '> 0' }),
    f({ id: 'mp-ah', columnCode: 'AH', fieldName: 'requiredRollsExact', persianLabel: 'تعداد طاقه دقیق مورد نیاز', dataType: 'number', unit: 'طاقه', semanticClass: 'formula_output', formula: 'AH{r} = P{r} / AG{r}', dependencies: ['P', 'AG'] }),
    f({ id: 'mp-ai', columnCode: 'AI', fieldName: 'requiredRollsRounded', persianLabel: 'تعداد طاقه خرید گردشده به بالا', dataType: 'integer', unit: 'طاقه', semanticClass: 'formula_output', formula: 'AI{r} = INT(AH{r}) + 1 (زمانی که AH > 0)', dependencies: ['AH'] }),
    f({ id: 'mp-aj', columnCode: 'AJ', fieldName: 'achievablePieces', persianLabel: 'تیراژ واقعی قابل تولید با طاقه گردشده', dataType: 'number', unit: 'قطعه', semanticClass: 'formula_output', formula: 'AJ{r} = AI{r} * AG{r}', dependencies: ['AI', 'AG'] }),
    f({ id: 'mp-ak', columnCode: 'AK', fieldName: 'achievablePacks', persianLabel: 'معادل پک قابل تولید واقعی', dataType: 'number', unit: 'پک', semanticClass: 'formula_output', formula: 'AK{r} = AJ{r} / (H{r}*I{r}*J{r}*L{r})', dependencies: ['AJ', 'H', 'I', 'J', 'L'] }),
    f({ id: 'mp-al', columnCode: 'AL', fieldName: 'fabricUnitPrice', persianLabel: 'قیمت واحد خرید پارچه (تومان)', dataType: 'currency', unit: 'تومان/واحد', semanticClass: 'user_input', editable: true }),
    f({ id: 'mp-am', columnCode: 'AM', fieldName: 'fabricCost', persianLabel: 'سرمایه مورد نیاز خرید پارچه ردیف', dataType: 'currency', unit: 'تومان', semanticClass: 'formula_output', formula: 'AM{r} = AL{r} * (X="کیلو" ? Z : AA) * AI', dependencies: ['AL', 'X', 'Z', 'AA', 'AI'] }),
    f({ id: 'mp-am-sum', columnCode: 'AM183:193', range: 'MP 5-6-7!AL183:AM193', fieldName: 'financialSummary', persianLabel: 'خلاصه مالی پارچه، کشبافت عمومی ۲۰٪ و ملزومات', dataType: 'currency', unit: 'تومان', semanticClass: 'formula_output', formula: 'AM188 = 0.2 * AM187؛ AM189 = AM183 + AM188؛ AM193 = AM189 + AM191', dependencies: ['AM', 'AM187', 'AM191'] }),

    // BOM / Accessories & Packaging (AN..BT)
    f({ id: 'mp-an-aq', columnCode: 'AN:AQ', fieldName: 'threadConsumption', persianLabel: 'مشخصات و مقدار نخ مورد نیاز', dataType: 'number', unit: 'متر', semanticClass: 'formula_output', formula: 'AQ{r} = AN{r} * AO{r} * AJ{r} (فقط در ردیف ۱۱۷ مقدار ۵۰×۱۰=۵۰۰ پر شده؛ مابقی ردیف‌ها خالی)', dependencies: ['AN', 'AO', 'AJ'], nullable: true }),
    f({ id: 'mp-ar-bm', columnCode: 'AR:BM', fieldName: 'accessoriesSpec', persianLabel: 'ملزومات و خرجکار (دکمه، زیپ، کش، مارک، پاپیون، روبان)', dataType: 'currency', unit: 'تومان', semanticClass: 'user_input', formula: 'بودجه تجمیعی اکسل: AS187=1B، AW184=1.25B، AY184=90M (جزئیات ردیفی خالی و در حال تکمیل BOM)', dependencies: ['AJ'], nullable: true, confidenceStatus: 'partial_excel' }),
    f({ id: 'mp-bn-bt', columnCode: 'BN:BT', fieldName: 'packagingSpec', persianLabel: 'اقلام بسته‌بندی (سلفون، لیبل، کارت آویز، سنجاق گلابی)', dataType: 'currency', unit: 'تومان', semanticClass: 'user_input', formula: 'BN184=400M، BP184=60M، BR184=62M، BT184=10M (جمع ۵۳۲ میلیون تومان)', dependencies: ['AJ'], confidenceStatus: 'verified_excel' }),

    // Fabric Procurement Summary (CB..CE)
    f({ id: 'mp-cb-ce', columnCode: 'CB:CE', range: 'MP 5-6-7!CB186:CE194', fieldName: 'fabricProcurement', persianLabel: 'تجمیع تدارکات خرید آماده در برابر سفارش تولید', dataType: 'integer', unit: 'طاقه', semanticClass: 'formula_output', formula: 'SUMIFS(AI, W, نوع_پارچه, CD_flag, خرید/سفارش)', dependencies: ['W', 'AI', 'CD'] }),

    // Master Scheduling & Operational Execution Link (CF..CJ)
    f({ id: 'mp-cf-ci', columnCode: 'CF:CI', fieldName: 'weeklyAllocation', persianLabel: 'برنامه اولویت تولید هفته‌های ۱ تا ۴', dataType: 'integer', unit: 'قطعه', semanticClass: 'user_input', formula: 'تخصیص هفتگی کاربر از تیراژ هدف/واقعی؛ هشدار در صورت عدم تطابق با P/AJ', dependencies: ['P', 'AJ'], editable: true, nullable: true }),
    f({ id: 'mp-cj', columnCode: 'CJ', fieldName: 'actualProducedQty', persianLabel: 'میزان تولید واقعی (ثبت‌شده از عملیات)', dataType: 'number', unit: 'قطعه', semanticClass: 'operational_actual', formula: 'خالی در فایل خام اکسل؛ تجمیع انحصاری از رکوردهای واقعی ثبت عملیات (executions) متصل به ردیف/بازه', dependencies: ['executions'], nullable: true, editable: false, confidenceStatus: 'operational_source' }),

    // Capacity & Service Routings (CL..FO)
    f({ id: 'mp-cl-cm', columnCode: 'CL:CM', fieldName: 'cuttingCapacity', persianLabel: 'توان برش (قطعه/ساعت) و ساعت مورد نیاز ماه', dataType: 'number', unit: 'ساعت', semanticClass: 'formula_output', formula: 'CM{r} = AJ{r} / CL{r} (CL117=300, CM117=4.312h؛ ردیف‌های ۱۱۸ تا ۱۸۱ در اکسل خالی)', dependencies: ['AJ', 'CL'], nullable: true, editable: true, confidenceStatus: 'partial_excel' }),
    f({ id: 'mp-cn-cv', columnCode: 'CN:CV', fieldName: 'embroideryService', persianLabel: 'خدمات گلدوزی (نیاز، دشواری، کارگاه، زمان، هزینه)', dataType: 'currency', unit: 'تومان / روز', semanticClass: 'user_input', formula: 'CV{r} = CU{r} * AJ{r} (مقادیر ردیفی در فایل اکسل خالی)', dependencies: ['AJ', 'CU'], nullable: true, editable: true, confidenceStatus: 'missing_in_excel' }),
    f({ id: 'mp-cw-de', columnCode: 'CW:DE', fieldName: 'printingService', persianLabel: 'خدمات چاپ (هاشمی، داود، سلیمانی، تهران، زمان، هزینه)', dataType: 'currency', unit: 'تومان / روز', semanticClass: 'user_input', formula: 'DE{r} = DD{r} * AJ{r} (مقادیر ردیفی در فایل اکسل خالی)', dependencies: ['AJ', 'DD'], nullable: true, editable: true, confidenceStatus: 'missing_in_excel' }),
    f({ id: 'mp-df-do', columnCode: 'DF:DO', fieldName: 'laserService', persianLabel: 'خدمات لیزر (سرزیپ، سوکت بند، دکمه، کارگاه، هزینه)', dataType: 'currency', unit: 'تومان / روز', semanticClass: 'user_input', formula: 'DO{r} = DN{r} * AJ{r}', dependencies: ['AJ', 'DN'], nullable: true, editable: true, confidenceStatus: 'missing_in_excel' }),
    f({ id: 'mp-dp-dt', columnCode: 'DP:DT', fieldName: 'dyeingService', persianLabel: 'خدمات رنگرزی نوار (نیاز، کارگاه، زمان، هزینه)', dataType: 'currency', unit: 'تومان / روز', semanticClass: 'user_input', formula: 'DT{r} = DS{r} * AJ{r}', dependencies: ['AJ', 'DS'], nullable: true, editable: true, confidenceStatus: 'missing_in_excel' }),
    f({ id: 'mp-du-dy', columnCode: 'DU:DY', fieldName: 'pressingService', persianLabel: 'خدمات پرس نگین و خرجکار (نیاز، کارگاه، زمان، هزینه)', dataType: 'currency', unit: 'تومان / روز', semanticClass: 'user_input', formula: 'DY{r} = DX{r} * AJ{r}', dependencies: ['AJ', 'DX'], nullable: true, editable: true, confidenceStatus: 'missing_in_excel' }),
    f({ id: 'mp-dz-ed', columnCode: 'DZ:ED', fieldName: 'buttonholeService', persianLabel: 'خدمات دکمه و مادگی (نیاز، کارگاه، زمان، هزینه)', dataType: 'currency', unit: 'تومان / روز', semanticClass: 'user_input', formula: 'ED{r} = EC{r} * AJ{r}', dependencies: ['AJ', 'EC'], nullable: true, editable: true, confidenceStatus: 'missing_in_excel' }),
    f({ id: 'mp-ee-eh', columnCode: 'EE:EH', fieldName: 'pipingService', persianLabel: 'تولید گان (نیاز، مدت زمان، هزینه هر قطعه و ماه)', dataType: 'currency', unit: 'تومان / روز', semanticClass: 'user_input', formula: 'EH{r} = EG{r} * AJ{r}', dependencies: ['AJ', 'EG'], nullable: true, editable: true, confidenceStatus: 'missing_in_excel' }),
    f({ id: 'mp-ei-em', columnCode: 'EI:EM', fieldName: 'washingService', persianLabel: 'خدمات شستشو (نیاز، کارگاه، مدت زمان، هزینه)', dataType: 'currency', unit: 'تومان / روز', semanticClass: 'user_input', formula: 'EM{r} = EL{r} * AJ{r}', dependencies: ['AJ', 'EL'], nullable: true, editable: true, confidenceStatus: 'missing_in_excel' }),
    f({ id: 'mp-en-ew', columnCode: 'EN:EX', fieldName: 'internalSewingCapacity', persianLabel: 'دوخت داخل: خطوط دوخت، توان دقیقه/ساعت، ساعت ماه و هزینه', dataType: 'number', unit: 'ساعت / تومان', semanticClass: 'formula_output', formula: 'ES=EQ/EP, ET=ES*60, EU=AJ/ET, EX=AJ*EW*EV (در اکسل فقط ردیف ۱۱۷ مقداردهی شده: EP=23, EQ=96, ER=5760, EU=5.165h)', dependencies: ['AJ', 'EP', 'EQ', 'EV', 'EW'], nullable: true, editable: true, confidenceStatus: 'partial_excel' }),
    f({ id: 'mp-ey-fm', columnCode: 'EY:FM', fieldName: 'externalSewingService', persianLabel: 'دوخت بیرون (کارگاه‌های کتان و دورس، مدت زمان و هزینه ماه)', dataType: 'currency', unit: 'تومان / روز', semanticClass: 'formula_output', formula: 'FD=(1-EV)*AJ*FC (کتان) و FM=(1-EV)*AJ*FL (دورس)؛ ردیف‌های اکسل خالی', dependencies: ['AJ', 'EV', 'FC', 'FL'], nullable: true, editable: true, confidenceStatus: 'missing_in_excel' }),
    f({ id: 'mp-fn-fo', columnCode: 'FN:FO', fieldName: 'ironingCapacity', persianLabel: 'توان اتو کل در ساعت (FN) و ساعت مورد نیاز ماه (FO)', dataType: 'number', unit: 'قطعه/ساعت · ساعت', semanticClass: 'formula_output', formula: 'FO{r} = AJ{r} / FN{r} (در MP 5-6-7 کاملاً خالی است؛ نرخ پایه شهریور در Data!AZ16 برابر ۴۵۰ قطعه/ساعت ثبت شده)', dependencies: ['AJ', 'FN'], nullable: true, editable: true, confidenceStatus: 'missing_in_excel' }),

    // Data Sheet (D10:BC47)
    f({ id: 'data-d-e', sheet: 'Data', columnCode: 'D10:E21', range: 'Data!D10:E21', fieldName: 'fabricSuppliers', persianLabel: 'تأمین‌کنندگان پارچه (کتان و پنبه/دورس)', dataType: 'table', semanticClass: 'master_data', editable: true }),
    f({ id: 'data-h-i', sheet: 'Data', columnCode: 'H10:I47', range: 'Data!H10:I47', fieldName: 'accessoryPackagingSuppliers', persianLabel: 'تأمین‌کنندگان ملزومات، اکسسوری و بسته‌بندی', dataType: 'table', semanticClass: 'master_data', editable: true }),
    f({ id: 'data-m-o', sheet: 'Data', columnCode: 'M10:O34', range: 'Data!M10:O34', fieldName: 'workshopsAndLocations', persianLabel: 'کارگاه‌های چاپ، گلدوزی، دوخت، دکمه، یقه و شستشو با شهر', dataType: 'table', semanticClass: 'master_data', editable: true }),
    f({ id: 'data-v-x', sheet: 'Data', columnCode: 'V10:Y22', range: 'Data!V10:Y22', fieldName: 'monthlySeasonality', persianLabel: 'تقویم فصلی ۱۲ ماه (آستین کوتاه/بلند · تیشرت/سویشرت)', dataType: 'table', semanticClass: 'master_data', editable: true }),
    f({ id: 'data-z-ah', sheet: 'Data', columnCode: 'Z9:AH11', range: 'Data!Z9:AH11', fieldName: 'cuttingResourceData', persianLabel: 'ظرفیت واحد برش (۳ برشکار، ۶ کمک، ۵ میز، ۶ قیچی، ۳۷۵/ساعت، ۷۵٬۰۰۰/ماه)', dataType: 'resource', unit: 'قطعه/ساعت', semanticClass: 'master_data', formula: 'AE = Z * AD؛ AG = Z * AF؛ AH = AG * 25', editable: true }),
    f({ id: 'data-aj-at', sheet: 'Data', columnCode: 'AJ9:AT14', range: 'Data!AJ9:AT14', fieldName: 'sewingResourceData', persianLabel: 'ظرفیت دوخت داخل (۳۰/۳۱ چرخکار × ۳.۲ = ۵٬۷۶۰/۵٬۹۵۲ خط/ساعت)', dataType: 'resource', unit: 'خط/دقیقه', semanticClass: 'master_data', formula: 'AL = AJ * AK؛ AM = AL * 60؛ AN = AM * 8؛ AO = AN * 25؛ AQ = AL / AP', editable: true }),
    f({ id: 'data-av-bc', sheet: 'Data', columnCode: 'AV9:BC16', range: 'Data!AV9:BC16', fieldName: 'ironingResourceData', persianLabel: 'ظرفیت اتو (فروردین ۶۰۰/ساعت · شهریور ۴۵۰/ساعت و ۹۰٬۰۰۰/ماه)', dataType: 'resource', unit: 'قطعه/ساعت', semanticClass: 'master_data', formula: 'AZ = AV * AY؛ BB = AV * BA؛ BC = BB * 25', editable: true }),
  ];

  var WORKBOOK_METADATA = {
    worksheetName: 'MP 5-6-7 & Data',
    inspectionRange: 'MP 5-6-7!A115:FS195 + Data!D10:BC47',
    columnCount: 175,
    activeProductCount: 37,
    componentRowCount: 43,
    internalSewingWorkersShahrivar: 30,
    internalSewingWorkersTir: 31,
    totalPlannedPiecesS1: 77920,
    totalPrimaryFabricCostS1: 40418400000,
    grandTotalMaterialsCostS1: 49912350000,
    verifiedSewingHoursS1: 5.16548463356974,
  };

  var ASSUMPTIONS_REGISTER = [
    {
      id: 'asm-int-rounding',
      title: 'منطق گرد کردن تعداد طاقه (ستون AI)',
      sourceReference: 'MP 5-6-7!AI117:AI181',
      description: 'در فایل اکسل، فرمول ستون AI برابر INT(AH)+1 تعریف شده است؛ یعنی حتی اگر عدد دقیق AH بدون باقی‌مانده باشد (مانند ردیف ۳۳ با ۴۸.۰۰)، خروجی AI برابر ۴۹ طاقه خواهد بود.',
      applicationBehavior: 'موتور محاسبات پارچه با Math.floor(AH) + 1 دقیقاً معادل اکسل عمل می‌کند و امکان بازبینی در بازرس فرمول فراهم است.',
    },
    {
      id: 'asm-split-legacy',
      title: 'استثنای تقسیم ۲ در ست کراب دامن بلند کتان',
      sourceReference: 'MP 5-6-7!P144:P145',
      description: 'در ۶ ست دوالگویی معمولاً تیراژ هر بخش نصف تیراژ کل ست است، اما در ردیف ۱۴۴ و ۱۴۵ هر دو ردیف تیراژ کامل (۲٬۵۶۰ قطعه) را گرفته‌اند.',
      applicationBehavior: 'پرچم legacyFullSetTargetMultiplier این اختلاف را با تطابق عددی کامل شبیه‌سازی و در جزئیات محصول شفاف‌سازی می‌کند.',
    },
    {
      id: 'asm-manual-ag',
      title: 'ورود دستی قطعه در طاقه برای ۳ مدل بدون الگو (ستون AG)',
      sourceReference: 'MP 5-6-7!AG131, AG134, AG135',
      description: 'برای مدل‌های ست کت مصطفی (۷۵)، پولوشرت کوچک (۱۲۰) و بزرگ (۸۰)، قد الگو (AB) خالی است و مقدار AG مستقیم وارد شده است.',
      applicationBehavior: 'موتور پارچه با اولویت‌دهی ایمن به manualPiecesPerRoll در نبود قد الگو از خطای #DIV/0! جلوگیری می‌کند.',
    },
    {
      id: 'asm-bom-double-count',
      title: 'تفکیک بودجه پایه ملزومات (AM191) از اقلام افزوده BOM',
      sourceReference: 'MP 5-6-7!AM184:AM193',
      description: 'در اکسل بودجه کل ملزومات و بسته‌بندی (۲٬۸۷۲٬۰۰۰٬۰۰۰ تومان) شامل ردیف‌های کلان نخ، کش، سلفون، لیبل، کارت آویز و سنجاق است و ردیف ۱۱۷ (AN:AQ) نخ محاسبه شده است.',
      applicationBehavior: 'موتور costing ردیف‌های پایه اکسل را مضاعف جمع نمی‌زند و تنها اقلام جدید افزوده‌شده توسط کاربر را به بودجه پایه اضافه و انحراف BOM را جداگانه نمایش می‌دهد.',
    },
    {
      id: 'asm-cr-provenance',
      title: 'تفکیک داده‌های واقعی اکسل از ردیف‌های خالی CR (CL..FO)',
      sourceReference: 'MP 5-6-7!CL117:FO181',
      description: 'در فایل اکسل، فقط ردیف ۱۱۷ دارای نرخ برش (CL117=300) و دوخت داخل (EP117=23، EU117=5.17 ساعت) است و ردیف‌های ۱۱۸ تا ۱۸۱ در ستون‌های ظرفیت و اتو (FN) خالی هستند.',
      applicationBehavior: 'به‌صورت پیش‌فرض فقط مقادیر معتبر اکسل یا تاییدشده کاربر در CR محاسبه می‌شوند و سایر ردیف‌ها با برچسب «داده ناکافی» نمایش داده می‌شوند مگر کاربر فرض پیشنهادی را فعال کند.',
    },
    {
      id: 'asm-op-truth',
      title: 'منبع حقیقت واحد برای ستون CJ، سفارش‌ها و گانت',
      sourceReference: 'MP 5-6-7!CJ117:CJ181 (Template Empty)',
      description: 'مقادیر ستون CJ در قالب خام اکسل خالی است. پیشرفت واقعی سفارش‌ها، ستون CJ و گانت منحصراً از رکوردهای ثبت عملیات (executions) تجمیع می‌شوند.',
      applicationBehavior: 'داده‌های نمونه آغازین با برچسب «نمونه» جدا شده و با یک کلیک قابل مخفی‌سازی یا پاک‌سازی کامل هستند.',
    },
  ];

  var api = {
    SOURCE_FIELD_REGISTRY: SOURCE_FIELD_REGISTRY,
    WORKBOOK_METADATA: WORKBOOK_METADATA,
    ASSUMPTIONS_REGISTER: ASSUMPTIONS_REGISTER,
  };
  root.MP = root.MP || {};
  Object.assign(root.MP, api);
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
