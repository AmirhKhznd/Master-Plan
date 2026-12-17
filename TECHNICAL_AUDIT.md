# گزارش ممیزی فنی و رفع ۱۸ مغایرت مهندسی (TECHNICAL AUDIT)

این سند خلاصه وضعیت رفع تمامی ۱۸ مغایرت شناسایی‌شده بین فایل اکسل مرجع و سامانه وب است:

| ردیف | عنوان مغایرت | وضعیت | فایل‌های کلیدی اصلاح‌شده | شرح فنی اصلاح |
|---|---|---|---|---|
| ۱ | کوپلینگ ست‌های دوتکه در سطح محصول | رفع شد | `store.js`, `planningViews.js` | ویرایش تعداد پک در یک بخش از ست دوتکه، بخش متناظر را هم‌تراز می‌کند. |
| ۲ | تفکیک `O = N + 5` در سناریو ۲ | رفع شد | `seedWorkbookData.js`, `aggregationEngine.js`, `store.js` | سناریو ۲ در حالت `derived_plus_5` پویا باقی می‌ماند و با تغییر دستی `independent` می‌شود. |
| ۳ | شفافیت منشأ داده‌های ظرفیت (CR Provenance) | رفع شد | `seedWorkbookData.js`, `capacityEngine.js`, `masterDataViews.js`, `planningViews.js` | جایگزینی نرخ‌های فرضی پنهان با برچسب‌های `اکسل/کاربر/فرضی/خالی` و کنترل صریح فرضیات CR. |
| ۴ | رفع شمارش تکراری BOM و بودجه `AM191` | رفع شد | `accessoryRequirementsEngine.js`, `planningViews.js` | جداسازی `referenceWorkbookBudget (2,872,000,000)` از `extraBomCost` و نمایش مغایرت BOM. |
| ۵ | هزینه عملیات داخل در کنار خدمات بیرونی | رفع شد | `costingEngine.js`, `aggregationEngine.js`, `planningViews.js` | تفکیک `internalOperationCost`, `externalServiceCost` و `dynamicBomCost` در جمع بهای ردیف. |
| ۶ | جداسازی کامل OPC بالاتنه و پایین‌تنه | رفع شد | `seedWorkbookData.js`, `aggregationEngine.js`, `masterDataViews.js` | تخصیص `routings` مجزا با `componentId` دقیق و حذف fallback بین‌جزئی. |
| ۷ | تکمیل داده‌های کاربرگ `Data!D10:BC47` | رفع شد | `seedWorkbookData.js`, `sourceFieldRegistry.js`, `masterDataViews.js` | ورود کامل پارچه‌ها، ملزومات، ۲۰ کارگاه در ۹ رسته و تقویم فصلی ۱۲ ماه کارخانه. |
| ۸ | ظرفیت اسمی در برابر ظرفیت موثر منابع | رفع شد | `capacityEngine.js`, `masterDataViews.js`, `optimizationModel.js` | محاسبه نرخ موثر با دسترس‌پذیری، بهره‌وری، اشتغال و زمان آماده‌سازی بچ. |
| ۹ | الگوریتم تخصیص هفتگی مبتنی بر اولویت و ظرفیت | رفع شد | `aggregationEngine.js`, `planningViews.js`, `store.js` | پیاده‌سازی `allocateMonthlyToWeeks` با روش `priority_capacity_balanced` در کنار تقسیم مساوی. |
| ۱۰ | دوره ۳۱ روزه شهریور و تقویم تعطیلات در گانت | رفع شد | `seedWorkbookData.js`, `ganttView.js`, `main.js`, `styles.css` | تبدیل گانت از ۲۸ به ۳۱ روز (`۷+۷+۷+۱۰`) با هایلایت روزهای تعطیل و بررسی ظرفیت روزانه. |
| ۱۱ | منبع یکتای حقیقت برای پیشرفت (`executions → CJ/گانت`) | رفع شد | `store.js`, `ganttView.js`, `operationsViews.js`, `aggregationEngine.js` | حذف ورودی دستی روی گانت و محاسبه خودکار سفارش‌ها، گانت و `CJ` از `executions`. |
| ۱۲ | تکمیل فیلدهای ثبت عملکرد کارگاهی و ویرایش/حذف | رفع شد | `operationsViews.js`, `store.js`, `main.js` | افزودن هفته، تاریخ، دوباره‌کاری، توقف، مدت کارکرد، تایید کیفی، ویرایش و حذف گزارش‌ها. |
| ۱۳ | کنترل شفاف داده‌های نمونه (`isDemo`) | رفع شد | `seedWorkbookData.js`, `operationsViews.js`, `store.js` | برچسب‌گذاری داده‌های نمونه، سوئیچ نمایش/عدم‌نمایش، دکمه پاک‌سازی و حذف از `CJ` در حالت مخفی. |
| ۱۴ | چرخه واقعی PDCA با تاریخچه و بدون ترکیب آمار | رفع شد | `operationsViews.js`, `store.js`, `main.js` | شمارش صرفاً پرونده‌های PDCA در ۴ مرحله، فیلدهای کامل و تاریخچه ممیزی `history`. |
| ۱۵ | همگام‌سازی فرهنگ داده (`SOURCE_FIELD_REGISTRY`) | رفع شد | `sourceFieldRegistry.js`, `shellViews.js` | ثبت کامل نگاشت‌های `MP 5-6-7` و `Data` با کلاس معنایی و وضعیت اطمینان. |
| ۱۶ | تراز عددی ردیف‌های اکسل و خروجی CSV/JSON | رفع شد | `calculationValidation.js`, `appRepositories.js` | ۱۵ بررسی خودکار اکسل + درج هزینه عملیات، BOM، CR (`داده ناکافی`) و `CJ` در CSV. |
| ۱۷ | پایداری IndexedDB، مهاجرت و اعتبارسنجی JSON | رفع شد | `indexedDbStorage.js`, `shellViews.js`, `store.js` | `DB_VERSION = 2`، کنترل تضاد `revision`، بکاپ خودکار پیش از بازیابی و بررسی کامل ارجاعات. |
| ۱۸ | نگهداری عمدی بخش داشبورد عملکردی به‌صورت خالی | حفظ شد | `dashboardsEmptyView.js` | بخش داشبوردهای عملکردی طبق دستور پروژه بدون تغییر و خالی باقی ماند. |
