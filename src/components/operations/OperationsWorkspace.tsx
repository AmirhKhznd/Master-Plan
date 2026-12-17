import React from 'react';
import { ClipboardCheck, Kanban, RefreshCw } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { formatNumber } from '../../utils/formatters';
import { OperationsBoard } from './OperationsBoard';
import { ProductionLogView } from './ProductionLogView';
import { PdcaWorkspace } from './PdcaWorkspace';

export const OperationsWorkspace: React.FC = () => {
  const { db, activeSubTab, setWorkspaceSubTab } = useApp();
  const currentTab = activeSubTab.operations || 'board';

  const totalPlanned = db.productionOrders.reduce((s, o) => s + o.plannedQuantity, 0);
  const totalCompleted = db.productionOrders.reduce((s, o) => s + o.completedQuantity, 0);
  const totalRejected = db.productionOrders.reduce((s, o) => s + o.rejectedQuantity, 0);
  const blockedCount = db.productionOrders.filter(
    (o) => o.status === 'blocked' || o.status === 'waiting'
  ).length;
  const openPdca = db.correctiveActions.filter((a) => a.status !== 'closed').length;

  const tabs = [
    { id: 'board', label: 'تابلوی عملیات (Kanban)', icon: Kanban },
    { id: 'logging', label: 'ثبت تولید واقعی', icon: ClipboardCheck },
    { id: 'pdca', label: 'چرخه PDCA و اقدامات اصلاحی', icon: RefreshCw },
  ];

  return (
    <div className="space-y-5">
      {/* Header & Sub-Tabs */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h1 className="text-lg font-bold text-slate-900 dark:text-slate-100">
            اجرای عملیات جاری، ثبت تولید و چرخه PDCA
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            پایش سفارش‌های تولید، جابه‌جایی وضعیت اجرایی، ثبت عملکرد واقعی و مدیریت اقدامات اصلاحی
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-slate-200/70 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 self-start">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = currentTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setWorkspaceSubTab('operations', tab.id)}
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

      {/* Live Execution Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="p-3.5 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800">
          <div className="text-[11px] text-slate-500 dark:text-slate-400">سفارش‌های تولید فعال</div>
          <div className="text-base font-bold font-tech tabular-nums mt-1">
            {formatNumber(db.productionOrders.length)} سفارش
          </div>
        </div>
        <div className="p-3.5 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800">
          <div className="text-[11px] text-slate-500 dark:text-slate-400">تیراژ سفارش‌گذاری‌شده</div>
          <div className="text-base font-bold font-tech tabular-nums mt-1">
            {formatNumber(totalPlanned)} قطعه
          </div>
        </div>
        <div className="p-3.5 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800">
          <div className="text-[11px] text-slate-500 dark:text-slate-400">تولید سالم ثبت‌شده</div>
          <div className="text-base font-bold font-tech tabular-nums mt-1 text-emerald-600 dark:text-emerald-400">
            {formatNumber(totalCompleted)} قطعه
          </div>
        </div>
        <div className="p-3.5 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800">
          <div className="text-[11px] text-slate-500 dark:text-slate-400">متوقف / نیازمند پیگیری</div>
          <div className="text-base font-bold font-tech tabular-nums mt-1 text-amber-600 dark:text-amber-400">
            {formatNumber(blockedCount)} سفارش ({formatNumber(totalRejected)} ضایعات)
          </div>
        </div>
        <div className="p-3.5 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800">
          <div className="text-[11px] text-slate-500 dark:text-slate-400">اقدامات اصلاحی PDCA</div>
          <div className="text-base font-bold font-tech tabular-nums mt-1 text-blue-600 dark:text-blue-400">
            {formatNumber(openPdca)} مورد باز
          </div>
        </div>
      </div>

      {currentTab === 'board' && <OperationsBoard />}
      {currentTab === 'logging' && <ProductionLogView />}
      {currentTab === 'pdca' && <PdcaWorkspace />}
    </div>
  );
};
