import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowUpDown,
  Download,
  Eye,
  Search,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import type { ProductGroup } from '../../types/manufacturing';
import { formatCurrencyToman, formatNumber, downloadTextFile } from '../../utils/formatters';
import { exportScenarioCsv } from '../../repositories/appRepositories';

type ColumnGroupKey = 'mr_fabric' | 'ms_schedule' | 'cr_capacity';

export const PlanningGrid: React.FC = () => {
  const {
    db,
    activeScenarioId,
    activeCalculations,
    updatePlanItem,
    openFormulaInspector,
  } = useApp();

  const [search, setSearch] = useState('');
  const [groupFilter, setGroupFilter] = useState<'all' | ProductGroup>('all');
  const [sortBy, setSortBy] = useState<'row' | 'planned' | 'cost' | 'rolls'>('row');
  const [sortAsc, setSortAsc] = useState(true);
  const [visibleGroups, setVisibleGroups] = useState<Record<ColumnGroupKey, boolean>>({
    mr_fabric: true,
    ms_schedule: true,
    cr_capacity: true,
  });

  const planItemById = useMemo(
    () => new Map(db.planItems.map((pi) => [pi.id, pi])),
    [db.planItems]
  );
  const productById = useMemo(
    () => new Map(db.products.map((p) => [p.id, p])),
    [db.products]
  );
  const componentById = useMemo(
    () => new Map(db.components.map((c) => [c.id, c])),
    [db.components]
  );

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = activeCalculations.componentResults
      .filter((r) => (groupFilter === 'all' ? true : r.productGroup === groupFilter))
      .filter((r) =>
        !q
          ? true
          : r.productName.toLowerCase().includes(q) ||
            r.componentName.toLowerCase().includes(q)
      );

    return list.sort((a, b) => {
      const pa = productById.get(a.productId)?.rowIndex ?? 0;
      const pb = productById.get(b.productId)?.rowIndex ?? 0;
      let diff = 0;
      if (sortBy === 'row') diff = pa - pb;
      else if (sortBy === 'planned') diff = a.componentTargetPieces - b.componentTargetPieces;
      else if (sortBy === 'cost') diff = a.fabricCost - b.fabricCost;
      else if (sortBy === 'rolls') diff = a.requiredRollsRounded - b.requiredRollsRounded;
      return sortAsc ? diff : -diff;
    });
  }, [activeCalculations.componentResults, search, groupFilter, sortBy, sortAsc, productById]);

  const toggleGroup = (key: ColumnGroupKey) => {
    setVisibleGroups((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleSort = (col: typeof sortBy) => {
    if (sortBy === col) setSortAsc(!sortAsc);
    else {
      setSortBy(col);
      setSortAsc(col === 'row');
    }
  };

  const handleExportCsv = () => {
    const scName =
      db.scenarios.find((s) => s.id === activeScenarioId)?.name || activeScenarioId;
    const csv = exportScenarioCsv(rows, scName);
    downloadTextFile(`master-plan-${activeScenarioId}.csv`, csv, 'text/csv;charset=utf-8');
  };

  return (
    <section className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
      {/* Toolbar */}
      <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="جستجو در مدل یا جزء..."
              aria-label="جستجو در جدول برنامه کل"
              className="h-9 w-56 pr-8 pl-3 rounded-lg text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <select
            aria-label="فیلتر گروه"
            value={groupFilter}
            onChange={(e) => setGroupFilter(e.target.value as 'all' | ProductGroup)}
            className="h-9 px-2.5 rounded-lg text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
          >
            <option value="all">همه گروه‌ها</option>
            <option value="پسرانه">پسرانه</option>
            <option value="دخترانه">دخترانه</option>
            <option value="اسپورت">اسپورت</option>
          </select>

          <div className="flex items-center gap-1.5 text-xs">
            <span className="text-slate-500 dark:text-slate-400 hidden sm:inline">بخش‌ها:</span>
            <button
              type="button"
              onClick={() => toggleGroup('mr_fabric')}
              className={`px-2.5 py-1.5 rounded-md border text-xs cursor-pointer transition-colors ${
                visibleGroups.mr_fabric
                  ? 'bg-blue-50 dark:bg-blue-950/50 border-blue-200 dark:border-blue-800 text-blue-700 dark:text-blue-300'
                  : 'border-slate-200 dark:border-slate-700 text-slate-500'
              }`}
            >
              MR پارچه
            </button>
            <button
              type="button"
              onClick={() => toggleGroup('ms_schedule')}
              className={`px-2.5 py-1.5 rounded-md border text-xs cursor-pointer transition-colors ${
                visibleGroups.ms_schedule
                  ? 'bg-teal-50 dark:bg-teal-950/50 border-teal-200 dark:border-teal-800 text-teal-700 dark:text-teal-300'
                  : 'border-slate-200 dark:border-slate-700 text-slate-500'
              }`}
            >
              MS تدارکات
            </button>
            <button
              type="button"
              onClick={() => toggleGroup('cr_capacity')}
              className={`px-2.5 py-1.5 rounded-md border text-xs cursor-pointer transition-colors ${
                visibleGroups.cr_capacity
                  ? 'bg-slate-100 dark:bg-slate-800 border-slate-300 dark:border-slate-600 text-slate-800 dark:text-slate-200'
                  : 'border-slate-200 dark:border-slate-700 text-slate-500'
              }`}
            >
              CR ظرفیت
            </button>
          </div>
        </div>

        <div className="flex items-center gap-3 text-[11px] text-slate-500 dark:text-slate-400">
          <span>ورودی کاربر: کادر قابل ویرایش</span>
          <span>·</span>
          <span>خروجی محاسبه: فونت مونو + بازرس فرمول</span>
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span>خروجی CSV</span>
          </button>
        </div>
      </div>

      {/* Dense Sticky-Header + Frozen Column Grid */}
      <div className="overflow-x-auto max-h-[600px]">
        <table className="w-full text-xs border-collapse">
          <thead className="sticky top-0 z-20 bg-slate-100 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300">
            <tr>
              <th className="sticky right-0 z-30 bg-slate-100 dark:bg-slate-900 px-3 py-2.5 text-right font-semibold border-l border-slate-200 dark:border-slate-800 min-w-[210px]">
                <button
                  type="button"
                  onClick={() => handleSort('row')}
                  className="inline-flex items-center gap-1 cursor-pointer hover:text-slate-900 dark:hover:text-white"
                >
                  <span>مدل / جزء (ردیف)</span>
                  <ArrowUpDown className="w-3 h-3" />
                </button>
              </th>
              <th className="px-3 py-2.5 text-right font-medium whitespace-nowrap">گروه · نوع</th>
              <th className="px-3 py-2.5 text-right font-medium whitespace-nowrap">
                پک (N/O) ✎
              </th>
              <th className="px-3 py-2.5 text-right font-medium whitespace-nowrap">
                <button
                  type="button"
                  onClick={() => handleSort('planned')}
                  className="inline-flex items-center gap-1 cursor-pointer"
                >
                  <span>تیراژ هدف (P/Q)</span>
                  <ArrowUpDown className="w-3 h-3" />
                </button>
              </th>

              {visibleGroups.mr_fabric && (
                <>
                  <th className="px-3 py-2.5 text-right font-medium whitespace-nowrap">پارچه (W)</th>
                  <th className="px-3 py-2.5 text-right font-medium whitespace-nowrap">قطعه/طاقه (AG)</th>
                  <th className="px-3 py-2.5 text-right font-medium whitespace-nowrap">طاقه دقیق (AH)</th>
                  <th className="px-3 py-2.5 text-right font-medium whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => handleSort('rolls')}
                      className="inline-flex items-center gap-1 cursor-pointer"
                    >
                      <span>طاقه گرد (AI)</span>
                      <ArrowUpDown className="w-3 h-3" />
                    </button>
                  </th>
                  <th className="px-3 py-2.5 text-right font-medium whitespace-nowrap">تیراژ واقعی (AJ)</th>
                  <th className="px-3 py-2.5 text-right font-medium whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => handleSort('cost')}
                      className="inline-flex items-center gap-1 cursor-pointer"
                    >
                      <span>هزینه پارچه (AM)</span>
                      <ArrowUpDown className="w-3 h-3" />
                    </button>
                  </th>
                </>
              )}

              {visibleGroups.ms_schedule && (
                <>
                  <th className="px-3 py-2.5 text-right font-medium whitespace-nowrap">تأمین پارچه</th>
                  <th className="px-3 py-2.5 text-right font-medium whitespace-nowrap">اولویت ✎</th>
                  <th className="px-3 py-2.5 text-right font-medium whitespace-nowrap">تخصیص هفتگی</th>
                </>
              )}

              {visibleGroups.cr_capacity && (
                <>
                  <th className="px-3 py-2.5 text-right font-medium whitespace-nowrap">برش (ساعت)</th>
                  <th className="px-3 py-2.5 text-right font-medium whitespace-nowrap">دوخت داخل (ساعت)</th>
                </>
              )}
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
            {rows.map((r) => {
              const planItem = planItemById.get(r.planItemId);
              const product = productById.get(r.productId);
              const comp = componentById.get(r.componentId);
              if (!planItem || !product || !comp) return null;

              return (
                <tr
                  key={r.planItemId}
                  className="hover:bg-slate-50/90 dark:hover:bg-slate-800/40 transition-colors"
                >
                  {/* Frozen Identity Column */}
                  <td className="sticky right-0 z-10 bg-white dark:bg-[#111827] px-3 py-2 border-l border-slate-200 dark:border-slate-800">
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="font-semibold text-slate-900 dark:text-slate-100 truncate max-w-[175px]">
                          {r.productName}
                        </div>
                        {product.hasSplitPattern && (
                          <div className="text-[11px] text-blue-600 dark:text-blue-400">
                            {r.componentName}
                          </div>
                        )}
                      </div>
                      <span className="font-tech text-[10px] text-slate-400 shrink-0">
                        #{product.rowIndex}
                      </span>
                    </div>
                  </td>

                  <td className="px-3 py-2 text-slate-500 dark:text-slate-400 whitespace-nowrap">
                    {r.productGroup} · {r.productType}
                  </td>

                  {/* Editable Pack Count */}
                  <td className="px-3 py-2">
                    <input
                      type="number"
                      min={0}
                      aria-label={`تعداد پک ${r.productName}`}
                      value={planItem.plannedPacks}
                      onChange={(e) => {
                        const val = Math.max(0, Number(e.target.value) || 0);
                        updatePlanItem({ ...planItem, plannedPacks: val });
                      }}
                      className="w-16 h-7 px-2 rounded text-xs font-tech tabular-nums bg-blue-50/60 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800/80 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </td>

                  {/* Target Pieces with Formula Inspector */}
                  <td className="px-3 py-2 font-tech tabular-nums whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() =>
                        openFormulaInspector({
                          productName: r.productName,
                          componentName: r.componentName,
                          trace: r.traces.quantity,
                        })
                      }
                      className="inline-flex items-center gap-1 hover:text-blue-500 cursor-pointer"
                      title="مشاهده فرمول تیراژ"
                    >
                      <span>{formatNumber(r.componentTargetPieces)}</span>
                      <Eye className="w-3 h-3 opacity-40" />
                    </button>
                  </td>

                  {visibleGroups.mr_fabric && (
                    <>
                      <td className="px-3 py-2 whitespace-nowrap text-slate-700 dark:text-slate-300">
                        {comp.fabricType}
                      </td>
                      <td className="px-3 py-2 font-tech tabular-nums whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() =>
                            openFormulaInspector({
                              productName: r.productName,
                              componentName: r.componentName,
                              trace: r.traces.piecesPerRoll,
                            })
                          }
                          className="hover:text-blue-500 cursor-pointer"
                        >
                          {formatNumber(r.piecesPerRoll, 2)}
                        </button>
                      </td>
                      <td className="px-3 py-2 font-tech tabular-nums text-slate-500 whitespace-nowrap">
                        {formatNumber(r.requiredRollsExact, 2)}
                      </td>
                      <td className="px-3 py-2 font-tech font-semibold tabular-nums whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() =>
                            openFormulaInspector({
                              productName: r.productName,
                              componentName: r.componentName,
                              trace: r.traces.rollsRounded,
                            })
                          }
                          className="inline-flex items-center gap-1 text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                        >
                          <span>{formatNumber(r.requiredRollsRounded)}</span>
                        </button>
                      </td>
                      <td className="px-3 py-2 font-tech font-semibold text-teal-600 dark:text-teal-400 tabular-nums whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() =>
                            openFormulaInspector({
                              productName: r.productName,
                              componentName: r.componentName,
                              trace: r.traces.achievablePieces,
                            })
                          }
                          className="hover:underline cursor-pointer"
                        >
                          {formatNumber(r.achievablePieces, 1)}
                        </button>
                      </td>
                      <td className="px-3 py-2 font-tech tabular-nums whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() =>
                            openFormulaInspector({
                              productName: r.productName,
                              componentName: r.componentName,
                              trace: r.traces.fabricCost,
                            })
                          }
                          className="hover:text-blue-500 cursor-pointer"
                        >
                          {formatCurrencyToman(r.fabricCost)}
                        </button>
                      </td>
                    </>
                  )}

                  {visibleGroups.ms_schedule && (
                    <>
                      <td className="px-3 py-2 whitespace-nowrap text-slate-600 dark:text-slate-300">
                        {comp.procurementMode === 'buy_ready'
                          ? 'خرید آماده'
                          : comp.procurementMode === 'order'
                          ? 'سفارش‌گذاری'
                          : 'نامشخص'}
                      </td>
                      <td className="px-3 py-2">
                        <select
                          aria-label={`اولویت ${r.productName}`}
                          value={planItem.priority}
                          onChange={(e) =>
                            updatePlanItem({
                              ...planItem,
                              priority: Number(e.target.value),
                            })
                          }
                          className="h-7 px-1.5 rounded bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs"
                        >
                          <option value={1}>۱ · بالا</option>
                          <option value={2}>۲ · متوسط</option>
                          <option value={3}>۳ · عادی</option>
                        </select>
                      </td>
                      <td className="px-3 py-2 whitespace-nowrap font-tech tabular-nums">
                        {r.weeklyStatus === 'over_allocated' ? (
                          <span className="inline-flex items-center gap-1 text-red-500 font-medium">
                            <AlertCircle className="w-3.5 h-3.5" />
                            <span>مازاد ({formatNumber(r.weeklyDelta)})</span>
                          </span>
                        ) : r.weeklyStatus === 'balanced' ? (
                          <span className="text-emerald-600 dark:text-emerald-400">
                            تکمیل ({formatNumber(r.weeklyTotalAllocated)})
                          </span>
                        ) : r.weeklyStatus === 'partial' ? (
                          <span className="text-amber-600 dark:text-amber-400">
                            ناقص ({formatNumber(r.weeklyTotalAllocated)}/{formatNumber(r.componentTargetPieces)})
                          </span>
                        ) : (
                          <span className="text-slate-400">تخصیص‌نشده</span>
                        )}
                      </td>
                    </>
                  )}

                  {visibleGroups.cr_capacity && (
                    <>
                      <td className="px-3 py-2 font-tech tabular-nums text-slate-600 dark:text-slate-300 whitespace-nowrap">
                        {r.cuttingHours !== null ? `${formatNumber(r.cuttingHours, 2)} س` : '—'}
                      </td>
                      <td className="px-3 py-2 font-tech tabular-nums text-slate-600 dark:text-slate-300 whitespace-nowrap">
                        {r.sewingHours !== null ? (
                          <button
                            type="button"
                            onClick={() =>
                              openFormulaInspector({
                                productName: r.productName,
                                componentName: r.componentName,
                                trace: r.traces.sewing,
                              })
                            }
                            className="text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                          >
                            {formatNumber(r.sewingHours, 2)} س
                          </button>
                        ) : (
                          '—'
                        )}
                      </td>
                    </>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
};
