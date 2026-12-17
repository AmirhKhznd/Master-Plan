import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  GripVertical,
  Plus,
  Search,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import type {
  OperationCategory,
  ProductionOrder,
  ProductionOrderStatus,
} from '../../types/manufacturing';
import { formatNumber } from '../../utils/formatters';

const COLUMNS: Array<{
  id: ProductionOrderStatus;
  label: string;
  accentClass: string;
}> = [
  { id: 'planned', label: 'برنامه‌ریزی‌شده', accentClass: 'text-slate-600 dark:text-slate-300' },
  { id: 'ready', label: 'آماده اجرا', accentClass: 'text-indigo-600 dark:text-indigo-400' },
  { id: 'in_progress', label: 'در حال اجرا', accentClass: 'text-blue-600 dark:text-blue-400' },
  { id: 'waiting', label: 'در انتظار', accentClass: 'text-amber-600 dark:text-amber-400' },
  { id: 'blocked', label: 'مسدود / دارای تاخیر', accentClass: 'text-red-600 dark:text-red-400' },
  { id: 'completed', label: 'تکمیل‌شده', accentClass: 'text-emerald-600 dark:text-emerald-400' },
];

const PRIORITY_LABELS: Record<number, string> = {
  1: 'فوری (اولویت ۱)',
  2: 'استاندارد (اولویت ۲)',
  3: 'عادی (اولویت ۳)',
};

const OPERATION_LABELS: Record<OperationCategory, string> = {
  cutting: 'برش',
  embroidery: 'گلدوزی',
  printing: 'چاپ',
  laser: 'لیزر',
  dyeing: 'رنگرزی',
  pressing: 'پرس و نگین',
  buttonhole: 'مادگی',
  piping: 'نوار',
  washing: 'شستشو',
  sewing: 'دوخت',
  ironing: 'اتو و بسته‌بندی',
};

export const OperationsBoard: React.FC = () => {
  const { db, activeScenarioId, activeCalculations, upsertProductionOrder } = useApp();

  const [search, setSearch] = useState('');
  const [resourceFilter, setResourceFilter] = useState('all');
  const [onlyDelayed, setOnlyDelayed] = useState(false);
  const [draggedOrderId, setDraggedOrderId] = useState<string | null>(null);
  const [dragOverCol, setDragOverCol] = useState<ProductionOrderStatus | null>(null);
  const [isNewModalOpen, setIsNewModalOpen] = useState(false);

  // Create order form
  const [newPlanItemId, setNewPlanItemId] = useState<string>(
    activeCalculations.componentResults[0]?.planItemId ?? ''
  );
  const [newOpCategory, setNewOpCategory] = useState<OperationCategory>('cutting');
  const [newResourceName, setNewResourceName] = useState<string>(
    db.resources[0]?.name ?? 'واحد برش داخلی (یل کیدز)'
  );
  const [newPriority, setNewPriority] = useState<number>(1);
  const [newStartDate, setNewStartDate] = useState('1404/06/15');
  const [newFinishDate, setNewFinishDate] = useState('1404/06/20');

  const productMap = useMemo(
    () => new Map(db.products.map((p) => [p.id, p])),
    [db.products]
  );

  const uniqueResources = useMemo(() => {
    const set = new Set<string>();
    for (const o of db.productionOrders) set.add(o.resourceOrWorkshopName);
    for (const r of db.resources) set.add(r.name);
    for (const w of db.workshops) set.add(w.name);
    return Array.from(set);
  }, [db.productionOrders, db.resources, db.workshops]);

  const filteredOrders = useMemo(() => {
    const q = search.trim().toLowerCase();
    return db.productionOrders.filter((o) => {
      if (resourceFilter !== 'all' && o.resourceOrWorkshopName !== resourceFilter) {
        return false;
      }
      if (onlyDelayed && !o.delayReason && o.status !== 'blocked' && o.status !== 'waiting') {
        return false;
      }
      if (q) {
        const prod = productMap.get(o.productId);
        const hay = `${o.orderNumber} ${prod?.name ?? ''} ${o.operationName} ${o.resourceOrWorkshopName}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [db.productionOrders, resourceFilter, onlyDelayed, search, productMap]);

  const handleStatusChange = (order: ProductionOrder, nextStatus: ProductionOrderStatus) => {
    if (order.status === nextStatus) return;
    upsertProductionOrder({
      ...order,
      status: nextStatus,
      actualStartDate:
        nextStatus === 'in_progress' && !order.actualStartDate
          ? '1404/06/08'
          : order.actualStartDate,
      actualFinishDate:
        nextStatus === 'completed' && !order.actualFinishDate
          ? '1404/06/25'
          : order.actualFinishDate,
    });
  };

  const handleCreateOrder = (e: React.FormEvent) => {
    e.preventDefault();
    const comp = activeCalculations.componentResults.find(
      (c) => c.planItemId === newPlanItemId
    );
    if (!comp) return;
    const seqNum = 600 + db.productionOrders.length + 1;
    const newOrder: ProductionOrder = {
      id: `po-${Date.now()}`,
      orderNumber: `PO-1404-0${seqNum}`,
      periodId: db.preferences.activePeriodId,
      scenarioId: activeScenarioId,
      productId: comp.productId,
      componentId: comp.componentId,
      operationName: OPERATION_LABELS[newOpCategory],
      operationCategory: newOpCategory,
      resourceOrWorkshopName: newResourceName,
      plannedQuantity: Math.round(comp.achievablePieces || comp.componentTargetPieces),
      completedQuantity: 0,
      rejectedQuantity: 0,
      plannedStartDate: newStartDate,
      plannedFinishDate: newFinishDate,
      priority: newPriority,
      status: 'planned',
    };
    upsertProductionOrder(newOrder);
    setIsNewModalOpen(false);
  };

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800">
        <div className="flex flex-wrap items-center gap-2 flex-1 min-w-0">
          <div className="relative w-64 max-w-full">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="جستجوی شماره سفارش، مدل یا کارگاه..."
              className="w-full h-9 pr-9 pl-3 rounded-lg text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
            />
          </div>

          <select
            aria-label="فیلتر کارگاه یا واحد تولیدی"
            value={resourceFilter}
            onChange={(e) => setResourceFilter(e.target.value)}
            className="h-9 px-2.5 rounded-lg text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
          >
            <option value="all">همه واحدها و کارگاه‌ها</option>
            {uniqueResources.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>

          <label className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300 cursor-pointer px-2">
            <input
              type="checkbox"
              checked={onlyDelayed}
              onChange={(e) => setOnlyDelayed(e.target.checked)}
              className="rounded border-slate-300 dark:border-slate-600"
            />
            <span>فقط سفارش‌های متوقف / دارای تاخیر</span>
          </label>
        </div>

        <button
          type="button"
          onClick={() => setIsNewModalOpen(true)}
          className="h-9 px-3 flex items-center gap-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium transition-colors cursor-pointer whitespace-nowrap"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>صدور سفارش تولید جدید</span>
        </button>
      </div>

      {/* Kanban Columns */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:flex lg:flex-row lg:overflow-x-auto lg:pb-2 gap-3 items-start">
        {COLUMNS.map((col) => {
          const colOrders = filteredOrders.filter((o) => o.status === col.id);
          const isDropTarget = dragOverCol === col.id;
          return (
            <div
              key={col.id}
              onDragOver={(e) => {
                e.preventDefault();
                setDragOverCol(col.id);
              }}
              onDragLeave={() => setDragOverCol(null)}
              onDrop={(e) => {
                e.preventDefault();
                setDragOverCol(null);
                if (!draggedOrderId) return;
                const ord = db.productionOrders.find((o) => o.id === draggedOrderId);
                if (ord) handleStatusChange(ord, col.id);
                setDraggedOrderId(null);
              }}
              className={`lg:min-w-[225px] lg:flex-1 rounded-xl border p-3 min-h-[280px] transition-colors ${
                isDropTarget
                  ? 'bg-blue-50/60 dark:bg-blue-950/30 border-blue-400'
                  : 'bg-slate-100/70 dark:bg-slate-900/60 border-slate-200 dark:border-slate-800'
              }`}
            >
              <div className="flex items-center justify-between pb-2.5 mb-2.5 border-b border-slate-200 dark:border-slate-800">
                <h3 className={`text-xs font-bold ${col.accentClass}`}>{col.label}</h3>
                <span className="text-[11px] font-tech tabular-nums text-slate-500 dark:text-slate-400">
                  {formatNumber(colOrders.length)}
                </span>
              </div>

              <div className="space-y-2.5">
                {colOrders.length === 0 ? (
                  <div className="py-6 text-center text-[11px] text-slate-400 dark:text-slate-500">
                    بدون سفارش در این ستون
                  </div>
                ) : (
                  colOrders.map((order) => {
                    const product = productMap.get(order.productId);
                    const remaining = Math.max(0, order.plannedQuantity - order.completedQuantity);
                    const pct =
                      order.plannedQuantity > 0
                        ? Math.min(100, Math.round((order.completedQuantity / order.plannedQuantity) * 100))
                        : 0;

                    return (
                      <div
                        key={order.id}
                        draggable
                        onDragStart={() => setDraggedOrderId(order.id)}
                        onDragEnd={() => {
                          setDraggedOrderId(null);
                          setDragOverCol(null);
                        }}
                        className="p-3 rounded-lg bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 space-y-2 cursor-grab active:cursor-grabbing"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="text-[11px] font-tech tabular-nums text-slate-500 dark:text-slate-400">
                              {order.orderNumber} · {PRIORITY_LABELS[order.priority] ?? `اولویت ${order.priority}`}
                            </div>
                            <div className="text-xs font-semibold text-slate-900 dark:text-slate-100 mt-0.5 truncate">
                              {order.operationName} · {product?.name ?? order.productId}
                            </div>
                          </div>
                          <GripVertical className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                        </div>

                        <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                          {order.resourceOrWorkshopName}
                        </div>

                        {/* Progress bar */}
                        <div className="space-y-1">
                          <div className="flex items-center justify-between text-[11px] font-tech tabular-nums">
                            <span className="text-slate-600 dark:text-slate-300">
                              {formatNumber(order.completedQuantity)} / {formatNumber(order.plannedQuantity)}
                            </span>
                            <span className="text-slate-500 dark:text-slate-400">
                              مانده: {formatNumber(remaining)}
                            </span>
                          </div>
                          <div className="h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                            <div
                              className={`h-full rounded-full ${
                                order.status === 'blocked'
                                  ? 'bg-red-500'
                                  : order.status === 'completed'
                                  ? 'bg-emerald-500'
                                  : 'bg-blue-500'
                              }`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>

                        {order.delayReason && (
                          <div className="flex items-start gap-1.5 text-[11px] text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/30 p-2 rounded">
                            <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                            <span>{order.delayReason}</span>
                          </div>
                        )}

                        <div className="pt-1 border-t border-slate-100 dark:border-slate-800/80">
                          <label className="sr-only" htmlFor={`status-${order.id}`}>
                            تغییر وضعیت سفارش {order.orderNumber}
                          </label>
                          <select
                            id={`status-${order.id}`}
                            value={order.status}
                            onChange={(e) =>
                              handleStatusChange(order, e.target.value as ProductionOrderStatus)
                            }
                            className="w-full h-7 px-2 rounded text-[11px] bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                          >
                            {COLUMNS.map((c) => (
                              <option key={c.id} value={c.id}>
                                وضعیت: {c.label}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Create Production Order Modal */}
      {isNewModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60">
          <div className="w-full max-w-md rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-2xl p-5 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                صدور سفارش تولید از برنامه کلان
              </h3>
              <button
                type="button"
                aria-label="بستن"
                onClick={() => setIsNewModalOpen(false)}
                className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateOrder} className="space-y-3">
              <div>
                <label className="block text-xs font-medium mb-1">مدل و تیراژ هدف</label>
                <select
                  value={newPlanItemId}
                  onChange={(e) => setNewPlanItemId(e.target.value)}
                  className="w-full h-9 px-2.5 rounded-lg text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                >
                  {activeCalculations.componentResults.map((c) => (
                    <option key={c.planItemId} value={c.planItemId}>
                      {c.productName} ({c.componentName}) — {formatNumber(c.achievablePieces)} قطعه
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium mb-1">نوع عملیات</label>
                  <select
                    value={newOpCategory}
                    onChange={(e) => setNewOpCategory(e.target.value as OperationCategory)}
                    className="w-full h-9 px-2.5 rounded-lg text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                  >
                    {Object.entries(OPERATION_LABELS).map(([k, lbl]) => (
                      <option key={k} value={k}>
                        {lbl}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium mb-1">اولویت</label>
                  <select
                    value={newPriority}
                    onChange={(e) => setNewPriority(Number(e.target.value))}
                    className="w-full h-9 px-2.5 rounded-lg text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                  >
                    <option value={1}>فوری (۱)</option>
                    <option value={2}>استاندارد (۲)</option>
                    <option value={3}>عادی (۳)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium mb-1">واحد / کارگاه مجری</label>
                <select
                  value={newResourceName}
                  onChange={(e) => setNewResourceName(e.target.value)}
                  className="w-full h-9 px-2.5 rounded-lg text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                >
                  {uniqueResources.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium mb-1">شروع برنامه‌ریزی</label>
                  <input
                    type="text"
                    value={newStartDate}
                    onChange={(e) => setNewStartDate(e.target.value)}
                    className="w-full h-9 px-2.5 rounded-lg text-xs font-tech bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">پایان برنامه‌ریزی</label>
                  <input
                    type="text"
                    value={newFinishDate}
                    onChange={(e) => setNewFinishDate(e.target.value)}
                    className="w-full h-9 px-2.5 rounded-lg text-xs font-tech bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsNewModalOpen(false)}
                  className="h-9 px-3 rounded-lg text-xs border border-slate-200 dark:border-slate-700 cursor-pointer"
                >
                  انصراف
                </button>
                <button
                  type="submit"
                  className="h-9 px-4 rounded-lg text-xs font-medium bg-blue-600 hover:bg-blue-700 text-white cursor-pointer"
                >
                  صدور سفارش
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
