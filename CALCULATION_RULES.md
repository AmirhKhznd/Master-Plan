# قوانین محاسباتی سیستم (CALCULATION RULES)

## ۱. مقدار تولید (Production Quantity Engine)
- `piecesPerPack = sizeCount * colorCount * modelCount`
- `plannedProductPieces = plannedPacks * piecesPerPack`
- در مدل‌های ست دوتکه:
  - استاندارد (`componentRatio = 0.5`): تیراژ جزء = `plannedProductPieces * 0.5`
  - ردیف ۱۴۴–۱۴۵ (`legacyFullSetTargetMultiplier`): هر جزء معادل کل تیراژ محصول (`multiplier = 1`) در کاربرگ مرجع محاسبه می‌شود.
- کوپلینگ ست‌ها: تغییر `plannedPacks` یک جزء، اجباراً برای تمام اجزای همان `productId` در همان سناریو اعمال می‌شود.
- سناریو ۲ در حالت `derived_plus_5`: `plannedPacks(S2) = plannedPacks(S1) + 5` (و با ویرایش دستی به `independent` تبدیل می‌شود).

## ۲. پارچه و طاقه (Fabric Requirements Engine)
- اگر `patternLengthM > 0`:
  - `laysPerRoll = rollLengthM / patternLengthM`
  - `piecesPerLay = piecesPerMarker * layerMode`
  - `piecesPerRoll = laysPerRoll * piecesPerLay`
- در نبود قد الگو: از `manualPiecesPerRoll` (`AG`) استفاده می‌شود.
- `requiredRollsExact = targetPieces / piecesPerRoll`
- `requiredRollsRounded = requiredRollsExact > 0 ? Math.floor(requiredRollsExact) + 1 : 0` (هم‌ارز `INT(AH)+1`)
- `achievablePieces = requiredRollsRounded * piecesPerRoll`
- `fabricCost = requiredRollsRounded * (purchaseUnit === 'کیلو' ? rollWeightKg : rollLengthM) * fabricUnitPrice`

## ۳. ملزومات و BOM (Accessory Requirements Engine)
- `consumption = qty * consumptionPerPiece * (applyWaste ? 1 + wastePercent/100 : 1)`
- برای تطبیق `AQ184` اکسل: مصرف نخ هدف (`plannedThreadUnits`) از `componentTargetPieces` حساب می‌شود (`1200 * 500 = 600,000 متر`).
- **جلوگیری از شمارش تکراری**:
  - بودجه پایه کاربرگ (`AM191 = 2,872,000,000` تومان) اقلام مرجع اکسل را پوشش می‌دهد.
  - تنها اقلام جدید افزوده‌شده توسط کاربر (`extraBomCost`) به بودجه کل اضافه می‌شوند و مقایسه با `calculatedDynamicBomTotal` در کارت واریانس نمایش داده می‌شود.

## ۴. ظرفیت اسمی و موثر منابع (Capacity Engine)
- `factor = availability * efficiency * utilization`
- `nominalMonthlyHours = shiftCount * shiftHours * workingDaysPerMonth`
- `effectiveMonthlyHours = max(0, nominalMonthlyHours * factor - (setupTimeMinutesPerBatch * workingDaysPerMonth / 60))`
- **قانون شفافیت CR**:
  - اگر نرخ مرحله `excel_source` یا `user_defined` یا `approved: true` باشد ← محاسبه قطعی ساعت ظرفیت.
  - اگر نرخ در اکسل خالی باشد و `includeSuggestedCrAssumptions === false` ← مقدار `null` و وضعیت «داده ناکافی برای محاسبه قطعی».
  - با فعال‌سازی «اعمال فرضیات پیشنهادی CR» یا دکمه تایید در OPC، نرخ پیشنهادی با برچسب واضح محاسبه می‌شود.

## ۵. بهای تمام‌شده، تخصیص هفتگی و منبع یکتای عملیات
- `totalComponentCost = fabricCost + dynamicBomCost + internalOperationCost + externalServiceCost`
- توزیع هفتگی (`priority_capacity_balanced`): اولویت‌بندی ردیف‌ها (`۱ → ۲ → ۳`) و توزیع متناسب با روزهای کاری هر هفته و ظرفیت باقی‌مانده برش.
- پیشرفت کارگاهی: `completedQuantity` و `rejectedQuantity` سفارش‌ها، `actualQuantity` میله‌های گانت و ستون `CJ` همگی مستقیماً از جمع ردیف‌های `executions` بازمحاسبه می‌شوند.
