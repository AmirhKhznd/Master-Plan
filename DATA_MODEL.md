# مدل داده و ذخیره‌سازی (DATA MODEL)

## موجودیت‌های اصلی پایگاه داده (`db` در IndexedDB / Schema v2)
- `products[]`: کاتالوگ ۳۷ محصول (کد، گروه، زیرگروه، نوع تک/ست، تعداد مدل/سایز/رنگ، آرایه‌های نام سایز و رنگ، پرچم `hasSplitPattern`).
- `components[]`: ۴۳ جزء تولیدی (شناسه محصول، نام/موقعیت `single | upper | lower`، `componentRatio`, `legacyFullSetTargetMultiplier`, مشخصات فنی پارچه، قیمت واحد و `procurementMode`).
- `materials[]`: بانک کامل مواد و پارچه‌های `Data!D10:L33` همراه با قیمت واحد و لیست تأمین‌کنندگان.
- `operations[]`: تعریف عملیات برش، دوخت، خدمات تکمیلی و اتو.
- `routings[]`: مسیر جریان تولید مستقل در سطح جزء (`productId + componentId + sequence`) با `executionMode`, `preferredWorkshopIds`, `fallbackWorkshopId`, `piecesPerHour`, `stitchLinesPerPiece`, `costPerPiece`, `dataSource`, `costDataSource`, `approved`, `suggestedPiecesPerHour`, `suggestedStitchLinesPerPiece`, `bodyZone`, `laserTargets`.
- `bomItems[]`: اقلام BOM متصل به `componentId` و `materialId` به همراه درصد ضایعات و `sourceColumn`.
- `resources[]`: ۳ منبع داخلی با فیلدهای اختصاصی تجهیزات (`helperCount`, `tableCount`, `machineCount`), نرخ تولید، `shiftCount`, `shiftHours`, `workingDaysPerMonth`, و ضرایب ظرفیت موثر (`availabilityPercent`, `efficiencyPercent`, `utilizationPercent`, `setupTimeMinutesPerBatch`).
- `workshops[]`: ۲۰ کارگاه برون‌سپاری از `Data!M10:O34` با ۹ رسته تخصصی، `leadTimeDays`, `monthlyCapacityPieces` و `active`.
- `periods[]`: دوره شهریور ۱۴۰۴ با ۳۱ روز تقویمی، ۴ هفته (`۷+۷+۷+۱۰` روز تقویمی = ۲۵ روز کاری) و ۶ روز تعطیل (`[7, 14, 21, 28, 30, 31]`).
- `seasonalityCalendar[]`: ۱۲ ماه تقویم فصلی از `Data!V10:X22`.
- `scenarios[]` و `planItems[]`: سناریو ۱ (`baseline`) و سناریو ۲ (`derived_plus_5`, `O = N + 5`) + اسنپ‌شات‌ها.
- `productionOrders[]`, `executions[]`, `ganttTasks[]`, `correctiveActions[]`:
  - داده‌های اولیه دارای `isDemo: true` هستند.
  - `executions` منبع یکتای محاسبه پیشرفت `productionOrders`, `ganttTasks.actualQuantity` و ستون `CJ` است.
  - `correctiveActions` دارای آرایه `history[]` برای ممیزی تغییرات PDCA و فیلدهای کامل مسئله، ریشه، هدف، اقدام، نتیجه واقعی و استانداردسازی است.
- `preferences`: `theme`, `activeScenarioId`, `activePeriodId`, `applyWasteAllowance`, `includeSuggestedCrAssumptions`, `showDemoOperationalData`, `weeklyAllocationMethod`.

## لایه پایداری (`js/repositories/indexedDbStorage.js`)
- نسخه IndexedDB: `DB_VERSION = 2` با پشتیبانی از ارتقای خودکار (Migration) از نسخه‌های قبلی.
- ردیابی نسخه ذخیره‌سازی (`revision` و `lastSavedAt`) برای جلوگیری از بازنویسی داده‌های جدیدتر.
- اعتبارسنجی عمیق JSON هنگام بازیابی: بررسی تمام کلیدهای اجباری و یکپارچگی ارجاعات (`component -> product`, `planItem -> product/component`, `routing -> product/component`, `bomItem -> product/component`).
