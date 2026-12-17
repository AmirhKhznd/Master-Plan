import React, { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, ClipboardCheck } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { formatNumber } from '../../utils/formatters';

export const ProductionLogView: React.FC = () => {
  const { db, recordExecution } = useApp();

  const openOrders = useMemo(
    () => db.productionOrders.filter((o) => o.status !== 'completed'),
    [db.productionOrders]
  );

  const [selectedOrderId, setSelectedOrderId] = useState<string>(
    openOrders[0]?.id ?? db.productionOrders[0]?.id ?? ''
  );
  const [reportingDate, setReportingDate] = useState('1404/06/15');
  const [completedQty, setCompletedQty] = useState<string>('');
  const [rejectedQty, setRejectedQty] = useState<string>('0');
  const [delayReason, setDelayReason] = useState('');
  const [notes, setNotes] = useState('');
  const [allowOverrun, setAllowOverrun] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const productMap = useMemo(
    () => new Map(db.products.map((p) => [p.id, p])),
    [db.products]
  );
  const orderMap = useMemo(
    () => new Map(db.productionOrders.map((o) => [o.id, o])),
    [db.productionOrders]
  );

  const selectedOrder = orderMap.get(selectedOrderId) ?? db.productionOrders[0];
  const remainingBefore = selectedOrder
    ? Math.max(0, selectedOrder.plannedQuantity - selectedOrder.completedQuantity)
    : 0;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!selectedOrder) {
      setFormError('ابتدا یک سفارش تولید معتبر انتخاب کنید.');
      return;
    }

    const compNum = Number(completedQty);
    const rejNum = Number(rejectedQty || 0);

    if (!Number.isFinite(compNum) || !Number.isFinite(rejNum) || compNum < 0 || rejNum < 0) {
      setFormError('مقادیر تولید سالم و ضایعات باید عدد غیرمنفی باشند.');
      return;
    }

    if (compNum + rejNum <= 0) {
      setFormError('حداقل یکی از مقادیر تعداد سالم یا ضایعات باید بزرگ‌تر از صفر باشد.');
      return;
    }

    if (!allowOverrun && compNum > remainingBefore) {
      setFormError(
        `تعداد سالم ثبت‌شده (${formatNumber(compNum)}) از مانده سفارش (${formatNumber(remainingBefore)}) بیشتر است. در صورت تولید مازاد واقعی، گزینه تایید مازاد را فعال کنید.`
      );
      return;
    }

    recordExecution({
      id: `exec-${Date.now()}`,
      productionOrderId: selectedOrder.id,
      reportingDate: reportingDate.trim() || '1404/06/15',
      completedQuantity: compNum,
      rejectedQuantity: rejNum,
      delayReason: delayReason.trim() || undefined,
      notes: notes.trim() || undefined,
      recordedAt: new Date().toISOString(),
    });

    setCompletedQty('');
    setRejectedQty('0');
    setDelayReason('');
    setNotes('');
    setAllowOverrun(false);
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
      {/* Registration Form */}
      <form
        onSubmit={handleSubmit}
        className="xl:col-span-5 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-5 space-y-4"
      >
        <div className="flex items-center gap-2 pb-3 border-b border-slate-200 dark:border-slate-800">
          <ClipboardCheck className="w-4 h-4 text-blue-500" />
          <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
            ثبت گزارش تولید واقعی و ضایعات
          </h2>
        </div>

        <div>
          <label htmlFor="log-order-select" className="block text-xs font-medium mb-1">
            انتخاب سفارش تولید
          </label>
          <select
            id="log-order-select"
            value={selectedOrder?.id ?? ''}
            onChange={(e) => {
              setSelectedOrderId(e.target.value);
              setFormError(null);
            }}
            className="w-full h-9 px-2.5 rounded-lg text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
          >
            {db.productionOrders.map((o) => {
              const prod = productMap.get(o.productId);
              const rem = Math.max(0, o.plannedQuantity - o.completedQuantity);
              return (
                <option key={o.id} value={o.id}>
                  {o.orderNumber} — {o.operationName} · {prod?.name} (مانده: {formatNumber(rem)})
                </option>
              );
            })}
          </select>
        </div>

        {selectedOrder && (
          <div className="grid grid-cols-3 gap-2 p-3 rounded-lg bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 text-xs">
            <div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">برنامه‌ریزی</div>
              <div className="font-bold font-tech tabular-nums mt-0.5">
                {formatNumber(selectedOrder.plannedQuantity)}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">تکمیل‌شده فعلی</div>
              <div className="font-bold font-tech tabular-nums mt-0.5 text-emerald-600 dark:text-emerald-400">
                {formatNumber(selectedOrder.completedQuantity)}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">مانده سفارش</div>
              <div className="font-bold font-tech tabular-nums mt-0.5 text-blue-600 dark:text-blue-400">
                {formatNumber(remainingBefore)}
              </div>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label htmlFor="log-date" className="block text-xs font-medium mb-1">
              تاریخ گزارش
            </label>
            <input
              id="log-date"
              type="text"
              value={reportingDate}
              onChange={(e) => setReportingDate(e.target.value)}
              className="w-full h-9 px-2.5 rounded-lg text-xs font-tech bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
            />
          </div>
          <div>
            <label htmlFor="log-completed" className="block text-xs font-medium mb-1">
              تعداد سالم تولیدی
            </label>
            <input
              id="log-completed"
              type="number"
              min={0}
              value={completedQty}
              onChange={(e) => setCompletedQty(e.target.value)}
              placeholder="مثلاً ۲۵۰"
              className="w-full h-9 px-2.5 rounded-lg text-xs font-tech tabular-nums bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
            />
          </div>
          <div>
            <label htmlFor="log-rejected" className="block text-xs font-medium mb-1">
              ضایعات / مرجوعی
            </label>
            <input
              id="log-rejected"
              type="number"
              min={0}
              value={rejectedQty}
              onChange={(e) => setRejectedQty(e.target.value)}
              className="w-full h-9 px-2.5 rounded-lg text-xs font-tech tabular-nums bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
            />
          </div>
        </div>

        <div>
          <label htmlFor="log-delay" className="block text-xs font-medium mb-1">
            علت تاخیر یا توقف (در صورت وجود)
          </label>
          <input
            id="log-delay"
            type="text"
            value={delayReason}
            onChange={(e) => setDelayReason(e.target.value)}
            placeholder="مثلاً کسری خرج‌کار، تنظیم چرخ، انتظار ارسال کارگاه..."
            className="w-full h-9 px-3 rounded-lg text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
          />
        </div>

        <div>
          <label htmlFor="log-notes" className="block text-xs font-medium mb-1">
            توضیحات سرپرست سالن
          </label>
          <textarea
            id="log-notes"
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="w-full p-2.5 rounded-lg text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
          />
        </div>

        <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 cursor-pointer">
          <input
            type="checkbox"
            checked={allowOverrun}
            onChange={(e) => setAllowOverrun(e.target.checked)}
            className="rounded border-slate-300 dark:border-slate-600"
          />
          <span>ثبت بیش از مانده سفارش (تایید تولید مازاد)</span>
        </label>

        {formError && (
          <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-300 flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{formError}</span>
          </div>
        )}

        <button
          type="submit"
          className="w-full h-10 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
        >
          <CheckCircle2 className="w-4 h-4" />
          <span>ثبت عملکرد و به‌روزرسانی مانده سفارش</span>
        </button>
      </form>

      {/* Execution History & Variance Table */}
      <div className="xl:col-span-7 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
            وضعیت انحراف سفارش‌ها و تاریخچه ثبت تولید
          </h3>
          <span className="text-xs text-slate-500 dark:text-slate-400 font-tech tabular-nums">
            {formatNumber(db.executions.length)} گزارش جدید ثبت‌شده
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-right">
            <thead className="bg-slate-50 dark:bg-slate-900/70 text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="py-2.5 px-3 font-medium">شماره سفارش</th>
                <th className="py-2.5 px-3 font-medium">مدل و عملیات</th>
                <th className="py-2.5 px-3 font-medium">برنامه</th>
                <th className="py-2.5 px-3 font-medium">تکمیل‌شده</th>
                <th className="py-2.5 px-3 font-medium">ضایعات</th>
                <th className="py-2.5 px-3 font-medium">انحراف / مانده</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {db.productionOrders.map((o) => {
                const prod = productMap.get(o.productId);
                const variance = o.completedQuantity - o.plannedQuantity;
                return (
                  <tr key={o.id} className="hover:bg-slate-50 dark:hover:bg-slate-900/40">
                    <td className="py-2.5 px-3 font-tech tabular-nums font-medium">
                      {o.orderNumber}
                    </td>
                    <td className="py-2.5 px-3">
                      <div className="font-medium text-slate-900 dark:text-slate-100">
                        {prod?.name ?? o.productId}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        {o.operationName} · {o.resourceOrWorkshopName}
                      </div>
                    </td>
                    <td className="py-2.5 px-3 font-tech tabular-nums">
                      {formatNumber(o.plannedQuantity)}
                    </td>
                    <td className="py-2.5 px-3 font-tech tabular-nums text-emerald-600 dark:text-emerald-400 font-semibold">
                      {formatNumber(o.completedQuantity)}
                    </td>
                    <td className="py-2.5 px-3 font-tech tabular-nums text-amber-600 dark:text-amber-400">
                      {formatNumber(o.rejectedQuantity)}
                    </td>
                    <td
                      className={`py-2.5 px-3 font-tech tabular-nums font-medium ${
                        variance >= 0
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {variance >= 0
                        ? `+${formatNumber(variance)} (تکمیل)`
                        : `${formatNumber(variance)} (مانده)`}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {db.executions.length > 0 && (
          <div className="border-t border-slate-200 dark:border-slate-800 p-4 space-y-2">
            <div className="text-xs font-semibold text-slate-700 dark:text-slate-200">
              تراکنش‌های اخیر ثبت عملکرد
            </div>
            <div className="space-y-1.5 max-h-56 overflow-y-auto">
              {db.executions.map((ex) => {
                const ord = orderMap.get(ex.productionOrderId);
                return (
                  <div
                    key={ex.id}
                    className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-lg bg-slate-50 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800 text-xs"
                  >
                    <div>
                      <span className="font-tech font-semibold">{ord?.orderNumber}</span>
                      <span className="text-slate-400 mx-1.5">·</span>
                      <span className="text-slate-600 dark:text-slate-300">{ex.reportingDate}</span>
                      {ex.delayReason && (
                        <span className="text-amber-600 dark:text-amber-400 mr-2">
                          ({ex.delayReason})
                        </span>
                      )}
                    </div>
                    <div className="font-tech tabular-nums text-slate-800 dark:text-slate-200">
                      +{formatNumber(ex.completedQuantity)} سالم · {formatNumber(ex.rejectedQuantity)} ضایعات
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
