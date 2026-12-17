import React from 'react';
import { CheckCircle2, Info } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { formatCurrencyToman, formatNumber } from '../../utils/formatters';
import { validateExcelParity } from '../../engine/calculationValidation';

export const MrpProcurementView: React.FC = () => {
  const { db, activeCalculations, toggleWasteAllowance, activeScenarioId } = useApp();
  const { summary, componentResults } = activeCalculations;

  const parityChecks =
    activeScenarioId === 'scenario-1'
      ? validateExcelParity(summary, componentResults)
      : [];

  return (
    <div className="space-y-6">
      {/* Financial Fabric & Material Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <section className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                خلاصه مالی پارچه و ضریب ۲۰٪ کشبافت عمومی
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                منطبق با ناحیه جمع کاربرگ MP 5-6-7 (ردیف‌های ۱۸۳ تا ۱۹۳)
              </p>
            </div>
          </div>

          <div className="space-y-2.5 text-xs">
            <div className="flex items-center justify-between py-1.5 border-b border-slate-100 dark:border-slate-800/70">
              <span>مبلغ خرید کتان (AM184)</span>
              <span className="font-tech tabular-nums">
                {formatCurrencyToman(summary.fabricBreakdown.wovenCottonLinenCost)}
              </span>
            </div>
            <div className="flex items-center justify-between py-1.5 border-b border-slate-100 dark:border-slate-800/70">
              <span>مبلغ خرید پنبه یکرو (AM185)</span>
              <span className="font-tech tabular-nums">
                {formatCurrencyToman(summary.fabricBreakdown.singleJerseyCost)}
              </span>
            </div>
            <div className="flex items-center justify-between py-1.5 border-b border-slate-100 dark:border-slate-800/70">
              <span>مبلغ خرید کشبافت اختصاصی (AM186)</span>
              <span className="font-tech tabular-nums">
                {formatCurrencyToman(summary.fabricBreakdown.dedicatedRibbingCost)}
              </span>
            </div>
            <div className="flex items-center justify-between py-1.5 border-b border-slate-100 dark:border-slate-800/70">
              <span>مبلغ خرید دورس و سلانیک/سایر (AM187)</span>
              <span className="font-tech tabular-nums">
                {formatCurrencyToman(summary.fabricBreakdown.fleeceAndSelanikCost)}
              </span>
            </div>
            <div className="flex items-center justify-between py-1.5 border-b border-slate-100 dark:border-slate-800/70 font-medium">
              <span>جمع سرمایه پارچه اصلی (AM183)</span>
              <span className="font-tech tabular-nums">
                {formatCurrencyToman(summary.totalPrimaryFabricCost)}
              </span>
            </div>
            <div className="flex items-center justify-between py-1.5 border-b border-slate-100 dark:border-slate-800/70 text-blue-600 dark:text-blue-400">
              <span>کشبافت عمومی (۲۰٪ مبلغ دورس — AM188)</span>
              <span className="font-tech tabular-nums">
                {formatCurrencyToman(summary.fabricBreakdown.generalRibbing20PercentCost)}
              </span>
            </div>
            <div className="flex items-center justify-between py-2 font-bold text-sm text-slate-900 dark:text-slate-100">
              <span>جمع کل پارچه (AM189)</span>
              <span className="font-tech tabular-nums">
                {formatCurrencyToman(summary.fabricBreakdown.totalFabricWithRibbing)}
              </span>
            </div>
          </div>
        </section>

        <section className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                بودجه ملزومات، خرجکار و بسته‌بندی (AM191)
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                شامل بودجه تجمیعی اکسل و محاسبات BOM ردیفی
              </p>
            </div>
            <label className="inline-flex items-center gap-2 text-xs cursor-pointer">
              <input
                type="checkbox"
                checked={db.preferences.applyWasteAllowance}
                onChange={toggleWasteAllowance}
                className="rounded border-slate-300"
              />
              <span>اعمال پرت BOM</span>
            </label>
          </div>

          <div className="space-y-2.5 text-xs">
            <div className="flex items-center justify-between py-1.5 border-b border-slate-100 dark:border-slate-800/70">
              <span>کل نخ، زیپ و دکمه (AS187)</span>
              <span className="font-tech tabular-nums">
                {formatCurrencyToman(summary.accessoriesAndPackagingBudget.threadZipButtonBudget)}
              </span>
            </div>
            <div className="flex items-center justify-between py-1.5 border-b border-slate-100 dark:border-slate-800/70">
              <span>کش (AW184)</span>
              <span className="font-tech tabular-nums">
                {formatCurrencyToman(summary.accessoriesAndPackagingBudget.elasticBudget)}
              </span>
            </div>
            <div className="flex items-center justify-between py-1.5 border-b border-slate-100 dark:border-slate-800/70">
              <span>مارک سایز و انگیزشی (AY184)</span>
              <span className="font-tech tabular-nums">
                {formatCurrencyToman(summary.accessoriesAndPackagingBudget.sizeLabelBudget)}
              </span>
            </div>
            <div className="flex items-center justify-between py-1.5 border-b border-slate-100 dark:border-slate-800/70">
              <span>اقلام بسته‌بندی (سلفون ۴۰۰م + لیبل ۶۰م + کارت آویز ۶۲م + سنجاق ۱۰م)</span>
              <span className="font-tech tabular-nums">
                {formatCurrencyToman(
                  summary.accessoriesAndPackagingBudget.cellophaneBudget +
                    summary.accessoriesAndPackagingBudget.labelBudget +
                    summary.accessoriesAndPackagingBudget.hangTagBudget +
                    summary.accessoriesAndPackagingBudget.safetyPinBudget
                )}
              </span>
            </div>
            <div className="flex items-center justify-between py-1.5 border-b border-slate-100 dark:border-slate-800/70 text-slate-500">
              <span>مصرف نخ محاسبه‌شده از BOM ردیفی (AQ184)</span>
              <span className="font-tech tabular-nums">
                {formatNumber(summary.accessoriesAndPackagingBudget.calculatedThreadMeters)} واحد
              </span>
            </div>
            <div className="flex items-center justify-between py-2 font-bold text-sm text-teal-600 dark:text-teal-400">
              <span>کل سرمایه مواد و ملزومات (AM193)</span>
              <span className="font-tech tabular-nums">
                {formatCurrencyToman(summary.grandTotalMaterialsCost)}
              </span>
            </div>
          </div>
        </section>
      </div>

      {/* Fabric Procurement Table (Grouped by Fabric Type) */}
      <section className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
            برنامه تجمیعی خرید و سفارش پارچه (بر حسب طاقه)
          </h3>
          <span className="text-xs font-tech tabular-nums text-slate-500">
            جمع کل: {formatNumber(summary.fabricProcurementSummary.reduce((a, b) => a + b.totalRolls, 0))} طاقه
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 dark:bg-slate-900/80 border-b border-slate-200 dark:border-slate-800 text-slate-500">
              <tr>
                <th className="px-4 py-2.5 text-right font-medium">نوع پارچه</th>
                <th className="px-4 py-2.5 text-right font-medium">تعداد طاقه مورد نیاز</th>
                <th className="px-4 py-2.5 text-right font-medium">روش تأمین (خرید آماده / سفارش)</th>
                <th className="px-4 py-2.5 text-right font-medium">برآورد مبلغ خرید</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {summary.fabricProcurementSummary.map((row) => (
                <tr key={row.fabricType}>
                  <td className="px-4 py-2.5 font-semibold text-slate-900 dark:text-slate-100">
                    {row.fabricType}
                  </td>
                  <td className="px-4 py-2.5 font-tech tabular-nums font-semibold">
                    {formatNumber(row.totalRolls)} طاقه
                  </td>
                  <td className="px-4 py-2.5 text-slate-600 dark:text-slate-300">
                    {row.procurementMode === 'buy_ready'
                      ? 'خرید آماده'
                      : row.procurementMode === 'order'
                      ? 'سفارش‌گذاری تولید'
                      : 'ترکیبی (آماده + سفارش)'}
                  </td>
                  <td className="px-4 py-2.5 font-tech tabular-nums">
                    {formatCurrencyToman(row.totalCost)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Excel Parity Live Verification Table (Scenario 1) */}
      {parityChecks.length > 0 && (
        <section className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Info className="w-4 h-4 text-blue-500" />
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                انطباق زنده فرمول‌ها با مقادیر مرجع اکسل (MP 5-6-7)
              </h3>
            </div>
            <span className="text-xs text-slate-500">
              {parityChecks.filter((c) => c.passed).length} از {parityChecks.length} شاخص منطبق
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {parityChecks.map((c) => (
              <div
                key={c.id}
                className="p-3 rounded-lg bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 text-xs flex items-start justify-between gap-2"
              >
                <div>
                  <div className="font-medium text-slate-800 dark:text-slate-200">{c.label}</div>
                  <div className="text-[11px] font-tech text-slate-500 mt-0.5">
                    {c.excelReference}: {formatNumber(c.excelValue, 2)}
                  </div>
                </div>
                <span
                  className={`inline-flex items-center gap-1 text-[11px] font-medium shrink-0 ${
                    c.passed ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-500'
                  }`}
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>{c.passed ? 'منطبق' : 'تغییریافته'}</span>
                </span>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
