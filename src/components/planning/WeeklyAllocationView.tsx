import React from 'react';
import { AlertTriangle, CheckCircle2, Split } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { formatNumber } from '../../utils/formatters';

export const WeeklyAllocationView: React.FC = () => {
  const { db, activeCalculations, updatePlanItem, pushToast } = useApp();
  const { componentResults, summary } = activeCalculations;

  const planById = new Map(db.planItems.map((pi) => [pi.id, pi]));
  const period = db.periods[0];

  const handleAutoDistributeRow = (planItemId: string, targetPieces: number) => {
    const item = planById.get(planItemId);
    if (!item) return;
    const q1 = Math.floor(targetPieces / 4);
    const q2 = Math.floor(targetPieces / 4);
    const q3 = Math.floor(targetPieces / 4);
    const q4 = targetPieces - (q1 + q2 + q3);
    updatePlanItem(
      {
        ...item,
        weeklyAllocation: { week1: q1, week2: q2, week3: q3, week4: q4 },
      },
      'توزیع متوازن ۴ هفته‌ای برای ردیف انجام شد.'
    );
  };

  const handleFixOverflow = (planItemId: string, targetPieces: number) => {
    handleAutoDistributeRow(planItemId, targetPieces);
  };

  const handleUpdateWeek = (
    planItemId: string,
    weekKey: 'week1' | 'week2' | 'week3' | 'week4',
    rawValue: number
  ) => {
    const item = planById.get(planItemId);
    if (!item) return;
    const val = Math.max(0, Number(rawValue) || 0);
    // Never silently clamp! Allow entry and show explicit validation warning if total > monthly target.
    updatePlanItem({
      ...item,
      weeklyAllocation: {
        ...item.weeklyAllocation,
        [weekKey]: val,
      },
    });
  };

  const overAllocatedRows = componentResults.filter(
    (r) => r.weeklyStatus === 'over_allocated'
  );

  const handleDistributeAllUnallocated = () => {
    const unallocated = componentResults.filter(
      (r) => r.componentTargetPieces > 0 && r.weeklyStatus === 'unallocated'
    );
    if (unallocated.length === 0) {
      pushToast('info', 'ردیف تخصیص‌نشده‌ای وجود ندارد.');
      return;
    }
    unallocated.forEach((r) => {
      const item = planById.get(r.planItemId);
      if (!item) return;
      const q = Math.floor(r.componentTargetPieces / 4);
      const rem = r.componentTargetPieces - q * 3;
      updatePlanItem({
        ...item,
        weeklyAllocation: { week1: q, week2: q, week3: q, week4: rem },
      });
    });
    pushToast('success', `توزیع چهار هفته‌ای برای ${unallocated.length} ردیف انجام شد.`);
  };

  return (
    <div className="space-y-6">
      {/* Capacity Load Summary (CR) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[
          {
            title: 'ظرفیت واحد برش داخل',
            req: summary.capacitySummary.cuttingHoursRequired,
            avail: summary.capacitySummary.cuttingHoursAvailable,
            unit: 'ساعت',
          },
          {
            title: 'ظرفیت واحد دوخت داخل (۳۰ چرخ‌کار)',
            req: summary.capacitySummary.internalSewingHoursRequired,
            avail: summary.capacitySummary.internalSewingHoursAvailable,
            unit: 'ساعت',
          },
          {
            title: 'ظرفیت واحد اتو و بسته‌بندی',
            req: summary.capacitySummary.ironingHoursRequired,
            avail: summary.capacitySummary.ironingHoursAvailable,
            unit: 'ساعت',
          },
        ].map((cap) => {
          const pct = cap.avail > 0 ? Math.min(100, (cap.req / cap.avail) * 100) : 0;
          const overloaded = cap.req > cap.avail;
          return (
            <div
              key={cap.title}
              className="p-4 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 space-y-2.5"
            >
              <div className="flex items-center justify-between text-xs font-semibold">
                <span>{cap.title}</span>
                <span className={overloaded ? 'text-red-500' : 'text-emerald-600 dark:text-emerald-400'}>
                  {overloaded ? 'اضافه‌بار' : 'در محدوده مجاز'}
                </span>
              </div>
              <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                <div
                  className={`h-full rounded-full ${overloaded ? 'bg-red-500' : 'bg-blue-600'}`}
                  style={{ width: `${pct}%` }}
                />
              </div>
              <div className="flex items-center justify-between text-[11px] text-slate-500 font-tech tabular-nums">
                <span>مصرف ثبت‌شده: {formatNumber(cap.req, 1)} {cap.unit}</span>
                <span>ظرفیت ماه: {formatNumber(cap.avail)} {cap.unit}</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Over-allocation Warning Banner */}
      {overAllocatedRows.length > 0 && (
        <div
          role="alert"
          className="p-4 rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-red-800 dark:text-red-200"
        >
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-red-600 dark:text-red-400" />
            <div>
              <div className="font-bold">
                هشدار بیش‌تخصیصی هفتگی در {overAllocatedRows.length} ردیف
              </div>
              <div className="mt-0.5 opacity-90">
                جمع تخصیص هفته‌های ۱ تا ۴ از تیراژ هدف ماهانه فراتر رفته است. سیستم مقادیر را به صورت پنهانی برش نمی‌دهد؛ لطفاً مقدار مازاد را اصلاح کنید.
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Weekly Buckets Table */}
      <section className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              تخصیص تولید در ۴ سبد هفتگی (ستون‌های CF تا CI)
            </h2>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              جمع هفتگی: هفته ۱ ({formatNumber(summary.weeklyTotals.week1)}) · هفته ۲ ({formatNumber(summary.weeklyTotals.week2)}) · هفته ۳ ({formatNumber(summary.weeklyTotals.week3)}) · هفته ۴ ({formatNumber(summary.weeklyTotals.week4)})
            </p>
          </div>
          <button
            type="button"
            onClick={handleDistributeAllUnallocated}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-900 dark:bg-blue-600 text-white hover:opacity-90 cursor-pointer whitespace-nowrap"
          >
            <Split className="w-3.5 h-3.5" />
            <span>توزیع متوازن ردیف‌های تخصیص‌نشده</span>
          </button>
        </div>

        <div className="overflow-x-auto max-h-[540px]">
          <table className="w-full text-xs">
            <thead className="sticky top-0 z-10 bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 text-slate-500">
              <tr>
                <th className="px-3 py-2.5 text-right font-medium">مدل / جزء</th>
                <th className="px-3 py-2.5 text-right font-medium">هدف ماهانه (قطعه)</th>
                {period?.weeks.map((w) => (
                  <th key={w.weekIndex} className="px-3 py-2.5 text-right font-medium">
                    <div>{w.label}</div>
                    <div className="text-[10px] font-normal text-slate-400">
                      {w.startDateLabel} تا {w.endDateLabel}
                    </div>
                  </th>
                ))}
                <th className="px-3 py-2.5 text-right font-medium">مانده / مازاد</th>
                <th className="px-3 py-2.5 text-right font-medium">عملیات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {componentResults.map((r) => {
                const item = planById.get(r.planItemId);
                if (!item) return null;
                return (
                  <tr
                    key={r.planItemId}
                    className={
                      r.weeklyStatus === 'over_allocated'
                        ? 'bg-red-50/40 dark:bg-red-950/20'
                        : ''
                    }
                  >
                    <td className="px-3 py-2">
                      <div className="font-semibold text-slate-900 dark:text-slate-100">
                        {r.productName}
                      </div>
                      <div className="text-[11px] text-slate-500">{r.componentName}</div>
                    </td>
                    <td className="px-3 py-2 font-tech font-semibold tabular-nums">
                      {formatNumber(r.componentTargetPieces)}
                    </td>
                    {(['week1', 'week2', 'week3', 'week4'] as const).map((wk, idx) => (
                      <td key={wk} className="px-3 py-2">
                        <input
                          type="number"
                          min={0}
                          aria-label={`${r.productName} هفته ${idx + 1}`}
                          value={item.weeklyAllocation[wk]}
                          onChange={(e) =>
                            handleUpdateWeek(item.id, wk, Number(e.target.value))
                          }
                          className="w-20 h-7 px-2 rounded text-xs font-tech tabular-nums bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                        />
                      </td>
                    ))}
                    <td className="px-3 py-2 font-tech tabular-nums whitespace-nowrap">
                      {r.weeklyStatus === 'over_allocated' ? (
                        <span className="text-red-600 dark:text-red-400 font-semibold">
                          مازاد +{formatNumber(r.weeklyDelta)}
                        </span>
                      ) : r.weeklyStatus === 'balanced' ? (
                        <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>متعادل</span>
                        </span>
                      ) : (
                        <span className="text-amber-600 dark:text-amber-400">
                          مانده {formatNumber(-r.weeklyDelta)}
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-2 whitespace-nowrap">
                      {r.weeklyStatus === 'over_allocated' ? (
                        <button
                          type="button"
                          onClick={() => handleFixOverflow(item.id, r.componentTargetPieces)}
                          className="px-2.5 py-1 rounded bg-red-600 hover:bg-red-700 text-white text-[11px] font-medium cursor-pointer"
                        >
                          اصلاح به سقف هدف
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() =>
                            handleAutoDistributeRow(item.id, r.componentTargetPieces)
                          }
                          className="px-2.5 py-1 rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-[11px] cursor-pointer"
                        >
                          تقسیم مساوی
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
