import React from 'react';
import {
  CalendarCheck2,
  GitCompare,
  PackageSearch,
  Table2,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { formatBillionsToman, formatNumber } from '../../utils/formatters';
import { PlanningGrid } from './PlanningGrid';
import { ScenarioComparisonView } from './ScenarioComparisonView';
import { MrpProcurementView } from './MrpProcurementView';
import { WeeklyAllocationView } from './WeeklyAllocationView';

export const PlanningWorkspace: React.FC = () => {
  const {
    db,
    activeScenarioId,
    activeCalculations,
    activeSubTab,
    setWorkspaceSubTab,
  } = useApp();

  const currentTab = activeSubTab.planning || 'matrix';
  const activePeriod = db.periods[0];
  const activeScenario = db.scenarios.find((s) => s.id === activeScenarioId);
  const { summary } = activeCalculations;

  // Actual executed pieces from Production Orders (Operations module)
  const actualProducedPieces = db.productionOrders
    .filter((po) => po.scenarioId === activeScenarioId)
    .reduce((sum, po) => sum + po.completedQuantity, 0);

  const tabs = [
    { id: 'matrix', label: 'ماتریس طرح کل (MP)', icon: Table2 },
    { id: 'scenarios', label: 'مدیریت و مقایسه سناریوها', icon: GitCompare },
    { id: 'mrp', label: 'تدارکات، پارچه و ملزومات (MR)', icon: PackageSearch },
    { id: 'weekly', label: 'تخصیص هفتگی و ظرفیت (CR)', icon: CalendarCheck2 },
  ];

  return (
    <div className="space-y-5">
      {/* Header & Sub-Navigation */}
      <div className="space-y-3 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h1 className="text-lg font-bold text-slate-900 dark:text-slate-100">
            استودیو برنامه‌ریزی کلان تولید ({activeScenario?.name})
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            دوره هدف: {activePeriod?.name} · تفکیک دقیق هدف فروش، تیراژ برنامه‌ریزی، ظرفیت واقعی طاقه و عملکرد اجرایی
          </p>
        </div>

        <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-lg bg-slate-200/70 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = currentTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setWorkspaceSubTab('planning', tab.id)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Explicit 4-Distinction Quantity & Cost Bar (Target vs Planned vs Achievable vs Actual) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-3">
        <div className="p-4 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800">
          <div className="text-[11px] text-slate-500 dark:text-slate-400">
            هدف فروش ماهانه (Target)
          </div>
          <div className="text-lg font-bold font-tech tabular-nums mt-1 text-slate-900 dark:text-slate-100">
            {formatNumber(activePeriod?.targetMonthlySalesPieces ?? 100000)} قطعه
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
            سقف هدف ۳ ماهه: {formatNumber(activePeriod?.target3MonthPieces ?? 300000)}
          </div>
        </div>

        <div className="p-4 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800">
          <div className="text-[11px] text-slate-500 dark:text-slate-400">
            تیراژ برنامه‌ریزی‌شده (Planned)
          </div>
          <div className="text-lg font-bold font-tech tabular-nums mt-1 text-blue-600 dark:text-blue-400">
            {formatNumber(summary.totalPlannedPieces)} قطعه
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
            {formatNumber(summary.totalActiveModels)} مدل ({summary.totalSingleModels} تک · {summary.totalSetModels} ست)
          </div>
        </div>

        <div className="p-4 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800">
          <div className="text-[11px] text-slate-500 dark:text-slate-400">
            تیراژ واقعی متناسب با طاقه (Achievable)
          </div>
          <div className="text-lg font-bold font-tech tabular-nums mt-1 text-teal-600 dark:text-teal-400">
            {formatNumber(summary.totalAchievablePieces, 2)} قطعه
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
            مبتنی بر گرد کردن INT(AH)+1 طاقه‌ها
          </div>
        </div>

        <div className="p-4 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800">
          <div className="text-[11px] text-slate-500 dark:text-slate-400">
            تولید واقعی ثبت‌شده (Actual)
          </div>
          <div className="text-lg font-bold font-tech tabular-nums mt-1 text-emerald-600 dark:text-emerald-400">
            {formatNumber(actualProducedPieces)} قطعه
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
            برگرفته از عملیات جاری
          </div>
        </div>

        <div className="p-4 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800">
          <div className="text-[11px] text-slate-500 dark:text-slate-400">
            کل سرمایه مواد و ملزومات
          </div>
          <div className="text-base xl:text-[17px] font-bold font-tech tabular-nums mt-1 text-slate-900 dark:text-slate-100 whitespace-nowrap">
            {formatBillionsToman(summary.grandTotalMaterialsCost).replace(' م.ت (میلیارد)', ' میلیارد ت')}
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 whitespace-nowrap">
            پارچه: {formatBillionsToman(summary.fabricBreakdown.totalFabricWithRibbing).replace(' م.ت (میلیارد)', ' میلیارد ت')}
          </div>
        </div>
      </div>

      {/* Tab Content */}
      {currentTab === 'matrix' && <PlanningGrid />}
      {currentTab === 'scenarios' && <ScenarioComparisonView />}
      {currentTab === 'mrp' && <MrpProcurementView />}
      {currentTab === 'weekly' && <WeeklyAllocationView />}
    </div>
  );
};
