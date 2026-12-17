import React, { useMemo, useState } from 'react';
import { Plus, RefreshCw, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import type {
  CorrectiveAction,
  CorrectiveActionStatus,
  PdcaStage,
} from '../../types/manufacturing';
import { formatNumber } from '../../utils/formatters';

const STAGE_META: Record<
  PdcaStage,
  { title: string; subtitle: string; colorClass: string }
> = {
  plan: {
    title: 'Plan (برنامه‌ریزی)',
    subtitle: 'تدوین برنامه کلان MP، تیراژ طاقه و ظرفیت',
    colorClass: 'text-blue-600 dark:text-blue-400',
  },
  do: {
    title: 'Do (اجرا)',
    subtitle: 'صدور سفارش تولید و ثبت عملکرد کارگاه‌ها',
    colorClass: 'text-indigo-600 dark:text-indigo-400',
  },
  check: {
    title: 'Check (پایش و انحراف)',
    subtitle: 'بررسی انحراف تیراژ، ضایعات و مغایرت‌های ظرفیت',
    colorClass: 'text-amber-600 dark:text-amber-400',
  },
  act: {
    title: 'Act (اقدام اصلاحی)',
    subtitle: 'ریشه‌یابی، تثبیت اصلاحات و بازخورد به طرح کل',
    colorClass: 'text-emerald-600 dark:text-emerald-400',
  },
};

const ACTION_STATUS_LABELS: Record<CorrectiveActionStatus, string> = {
  open: 'باز',
  in_progress: 'در حال پیگیری',
  verified: 'تایید و راستی‌آزمایی‌شده',
  closed: 'بسته‌شده',
};

export const PdcaWorkspace: React.FC = () => {
  const { db, activeCalculations, upsertCorrectiveAction } = useApp();

  const [stageFilter, setStageFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Form state
  const [title, setTitle] = useState('');
  const [pdcaStage, setPdcaStage] = useState<PdcaStage>('check');
  const [relatedProductId, setRelatedProductId] = useState<string>(db.products[0]?.id ?? '');
  const [detectedIssue, setDetectedIssue] = useState('');
  const [rootCause, setRootCause] = useState('');
  const [description, setDescription] = useState('');
  const [owner, setOwner] = useState('سرپرست برنامه‌ریزی تولید');
  const [dueDate, setDueDate] = useState('1404/06/20');

  const productMap = useMemo(
    () => new Map(db.products.map((p) => [p.id, p])),
    [db.products]
  );

  const filteredActions = useMemo(() => {
    return db.correctiveActions.filter((a) => {
      if (stageFilter !== 'all' && a.pdcaStage !== stageFilter) return false;
      if (statusFilter !== 'all' && a.status !== statusFilter) return false;
      return true;
    });
  }, [db.correctiveActions, stageFilter, statusFilter]);

  const totalCompleted = db.productionOrders.reduce((s, o) => s + o.completedQuantity, 0);
  const totalRejected = db.productionOrders.reduce((s, o) => s + o.rejectedQuantity, 0);
  const blockedOrDelayedCount = db.productionOrders.filter(
    (o) => o.status === 'blocked' || o.status === 'waiting' || Boolean(o.delayReason)
  ).length;
  const openActionCount = db.correctiveActions.filter((a) => a.status !== 'closed').length;

  const handleCreateAction = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !detectedIssue.trim()) return;
    const newAction: CorrectiveAction = {
      id: `pdca-${Date.now()}`,
      title: title.trim(),
      description: description.trim() || detectedIssue.trim(),
      pdcaStage,
      relatedProductId: relatedProductId || undefined,
      detectedIssue: detectedIssue.trim(),
      rootCause: rootCause.trim() || 'در دست بررسی فنی',
      owner: owner.trim() || 'سرپرست تولید',
      dueDate: dueDate.trim() || '1404/06/25',
      status: 'open',
      createdAt: new Date().toISOString(),
    };
    upsertCorrectiveAction(newAction);
    setTitle('');
    setDetectedIssue('');
    setRootCause('');
    setDescription('');
    setIsModalOpen(false);
  };

  return (
    <div className="space-y-5">
      {/* 4-Stage PDCA Operational Loop Connected to Live State */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3">
        <div className="p-4 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 space-y-1.5">
          <div className={`text-xs font-bold ${STAGE_META.plan.colorClass}`}>
            ۱. {STAGE_META.plan.title}
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            {STAGE_META.plan.subtitle}
          </p>
          <div className="pt-1 text-xs font-tech tabular-nums text-slate-900 dark:text-slate-100">
            مبنا: {formatNumber(activeCalculations.summary.totalAchievablePieces, 0)} قطعه متناسب با طاقه
          </div>
        </div>

        <div className="p-4 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 space-y-1.5">
          <div className={`text-xs font-bold ${STAGE_META.do.colorClass}`}>
            ۲. {STAGE_META.do.title}
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            {STAGE_META.do.subtitle}
          </p>
          <div className="pt-1 text-xs font-tech tabular-nums text-slate-900 dark:text-slate-100">
            {formatNumber(db.productionOrders.length)} سفارش · {formatNumber(totalCompleted)} قطعه تکمیل‌شده
          </div>
        </div>

        <div className="p-4 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 space-y-1.5">
          <div className={`text-xs font-bold ${STAGE_META.check.colorClass}`}>
            ۳. {STAGE_META.check.title}
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            {STAGE_META.check.subtitle}
          </p>
          <div className="pt-1 text-xs font-tech tabular-nums text-slate-900 dark:text-slate-100">
            {formatNumber(blockedOrDelayedCount)} سفارش متوقف/تاخیردار · {formatNumber(totalRejected)} ضایعات
          </div>
        </div>

        <div className="p-4 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 space-y-1.5">
          <div className={`text-xs font-bold ${STAGE_META.act.colorClass}`}>
            ۴. {STAGE_META.act.title}
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            {STAGE_META.act.subtitle}
          </p>
          <div className="pt-1 text-xs font-tech tabular-nums text-slate-900 dark:text-slate-100">
            {formatNumber(openActionCount)} اقدام اصلاحی باز / در حال پیگیری
          </div>
        </div>
      </div>

      {/* Filters & New Action Button */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800">
        <div className="flex flex-wrap items-center gap-2">
          <RefreshCw className="w-4 h-4 text-slate-400 ml-1" />
          <select
            aria-label="فیلتر مرحله PDCA"
            value={stageFilter}
            onChange={(e) => setStageFilter(e.target.value)}
            className="h-9 px-2.5 rounded-lg text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
          >
            <option value="all">همه مراحل PDCA</option>
            {Object.entries(STAGE_META).map(([k, meta]) => (
              <option key={k} value={k}>
                {meta.title}
              </option>
            ))}
          </select>

          <select
            aria-label="فیلتر وضعیت اقدام اصلاحی"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-9 px-2.5 rounded-lg text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
          >
            <option value="all">همه وضعیت‌ها</option>
            {Object.entries(ACTION_STATUS_LABELS).map(([k, lbl]) => (
              <option key={k} value={k}>
                {lbl}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={() => setIsModalOpen(true)}
          className="h-9 px-3 flex items-center gap-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium cursor-pointer whitespace-nowrap"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>ثبت اقدام اصلاحی جدید</span>
        </button>
      </div>

      {/* Corrective Actions Table / List */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {filteredActions.map((act) => {
          const prod = act.relatedProductId ? productMap.get(act.relatedProductId) : undefined;
          const stageInfo = STAGE_META[act.pdcaStage];

          return (
            <div
              key={act.id}
              className="p-4 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 space-y-3"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                    <span className={`font-bold ${stageInfo.colorClass}`}>{stageInfo.title}</span>
                    {prod && (
                      <>
                        <span className="text-slate-400">·</span>
                        <span className="text-slate-600 dark:text-slate-300">{prod.name}</span>
                      </>
                    )}
                    {act.relatedOperationName && (
                      <>
                        <span className="text-slate-400">·</span>
                        <span className="text-slate-500 dark:text-slate-400">
                          {act.relatedOperationName}
                        </span>
                      </>
                    )}
                  </div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                    {act.title}
                  </h3>
                </div>

                <select
                  aria-label={`وضعیت ${act.title}`}
                  value={act.status}
                  onChange={(e) =>
                    upsertCorrectiveAction({
                      ...act,
                      status: e.target.value as CorrectiveActionStatus,
                    })
                  }
                  className="h-8 px-2 rounded-lg text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shrink-0"
                >
                  {Object.entries(ACTION_STATUS_LABELS).map(([k, lbl]) => (
                    <option key={k} value={k}>
                      {lbl}
                    </option>
                  ))}
                </select>
              </div>

              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                {act.description}
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs p-3 rounded-lg bg-slate-50 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800">
                <div>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
                    مسئله شناسایی‌شده:
                  </span>
                  <span className="text-slate-800 dark:text-slate-200">{act.detectedIssue}</span>
                </div>
                <div>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
                    علت ریشه‌ای:
                  </span>
                  <span className="text-slate-800 dark:text-slate-200">{act.rootCause}</span>
                </div>
              </div>

              {act.outcome && (
                <div className="text-xs text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/30 p-2.5 rounded-lg">
                  نتیجه راستی‌آزمایی: {act.outcome}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-500 dark:text-slate-400">
                <span>مسئول پیگیری: {act.owner}</span>
                <div className="flex items-center gap-2">
                  <span>سررسید: {act.dueDate}</span>
                  <select
                    aria-label={`مرحله PDCA برای ${act.title}`}
                    value={act.pdcaStage}
                    onChange={(e) =>
                      upsertCorrectiveAction({
                        ...act,
                        pdcaStage: e.target.value as PdcaStage,
                      })
                    }
                    className="h-7 px-2 rounded text-[11px] bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                  >
                    {Object.entries(STAGE_META).map(([k, m]) => (
                      <option key={k} value={k}>
                        {m.title}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Add Corrective Action Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60">
          <div className="w-full max-w-lg rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-2xl p-5 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                ثبت اقدام اصلاحی در چرخه PDCA
              </h3>
              <button
                type="button"
                aria-label="بستن"
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateAction} className="space-y-3">
              <div>
                <label className="block text-xs font-medium mb-1">عنوان اقدام اصلاحی</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="مثلاً اصلاح نرخ پرت برش مدل جدید..."
                  className="w-full h-9 px-3 rounded-lg text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium mb-1">مرحله PDCA</label>
                  <select
                    value={pdcaStage}
                    onChange={(e) => setPdcaStage(e.target.value as PdcaStage)}
                    className="w-full h-9 px-2.5 rounded-lg text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                  >
                    {Object.entries(STAGE_META).map(([k, m]) => (
                      <option key={k} value={k}>
                        {m.title}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">مدل مرتبط</label>
                  <select
                    value={relatedProductId}
                    onChange={(e) => setRelatedProductId(e.target.value)}
                    className="w-full h-9 px-2.5 rounded-lg text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                  >
                    <option value="">عمومی / بدون مدل خاص</option>
                    {db.products.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium mb-1">مسئله / انحراف شناسایی‌شده</label>
                <input
                  type="text"
                  required
                  value={detectedIssue}
                  onChange={(e) => setDetectedIssue(e.target.value)}
                  className="w-full h-9 px-3 rounded-lg text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                />
              </div>

              <div>
                <label className="block text-xs font-medium mb-1">تحلیل علت ریشه‌ای</label>
                <input
                  type="text"
                  value={rootCause}
                  onChange={(e) => setRootCause(e.target.value)}
                  className="w-full h-9 px-3 rounded-lg text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                />
              </div>

              <div>
                <label className="block text-xs font-medium mb-1">شرح اقدام</label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full p-2.5 rounded-lg text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium mb-1">مسئول پیگیری</label>
                  <input
                    type="text"
                    value={owner}
                    onChange={(e) => setOwner(e.target.value)}
                    className="w-full h-9 px-3 rounded-lg text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">تاریخ سررسید</label>
                  <input
                    type="text"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="w-full h-9 px-3 rounded-lg text-xs font-tech bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="h-9 px-3 rounded-lg text-xs border border-slate-200 dark:border-slate-700 cursor-pointer"
                >
                  انصراف
                </button>
                <button
                  type="submit"
                  className="h-9 px-4 rounded-lg text-xs font-medium bg-blue-600 hover:bg-blue-700 text-white cursor-pointer"
                >
                  ثبت اقدام اصلاحی
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
