import React, { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Building2,
  CheckCircle2,
  Factory,
  Plus,
  Save,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import type {
  DifficultyLevel,
  OperationCategory,
  Resource,
  RoutingOperation,
} from '../../types/manufacturing';
import { formatNumber } from '../../utils/formatters';

export const ResourceOpcView: React.FC = () => {
  const { db, updateResource, upsertRouting, reorderProductRouting } = useApp();

  const [selectedProductId, setSelectedProductId] = useState<string>(
    db.products[0]?.id || ''
  );
  const [editingResource, setEditingResource] = useState<Resource | null>(null);
  const [newOpCategory, setNewOpCategory] = useState<OperationCategory>('printing');
  const [newOpMode, setNewOpMode] = useState<'internal' | 'external'>('external');
  const [newOpWorkshopId, setNewOpWorkshopId] = useState<string>('');
  const [newOpCost, setNewOpCost] = useState<number>(15000);
  const [newOpLeadDays, setNewOpLeadDays] = useState<number>(4);

  const selectedProduct = db.products.find((p) => p.id === selectedProductId);

  const productRoutings = useMemo(() => {
    return db.routings
      .filter((r) => r.productId === selectedProductId)
      .sort((a, b) => a.sequence - b.sequence);
  }, [db.routings, selectedProductId]);

  const handleMoveOperation = (index: number, dir: -1 | 1) => {
    const targetIdx = index + dir;
    if (targetIdx < 0 || targetIdx >= productRoutings.length) return;
    const copy = [...productRoutings];
    const [moved] = copy.splice(index, 1);
    copy.splice(targetIdx, 0, moved);
    reorderProductRouting(
      selectedProductId,
      copy.map((r) => r.id)
    );
  };

  const handleAddRoutingOp = () => {
    if (!selectedProduct) return;
    const opDef =
      db.operations.find((o) => o.category === newOpCategory) || db.operations[0];
    const nextSeq = productRoutings.length + 1;
    const comp = db.components.find((c) => c.productId === selectedProduct.id);

    const newOp: RoutingOperation = {
      id: `rte-${Date.now()}`,
      productId: selectedProduct.id,
      componentId: comp?.id,
      sequence: nextSeq,
      operationId: opDef.id,
      operationName: opDef.name,
      category: opDef.category,
      executionMode: newOpMode,
      resourceId:
        newOpMode === 'internal' ? db.resources[0]?.id : undefined,
      preferredWorkshopIds: newOpWorkshopId ? [newOpWorkshopId] : [],
      difficulty: 'متوسط',
      leadTimeDays: newOpLeadDays,
      costPerPiece: newOpCost,
    };
    upsertRouting(newOp);
  };

  return (
    <div className="space-y-6">
      {/* Interactive OPC Routing Visualization */}
      <section className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
          <div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              نمودار توالی عملیات و مسیر تولید (OPC Routing)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              بازبینی ترتیب عملیات، تخصیص خط داخلی یا کارگاه بیرونی، هزینه واحد و زمان تحویل برای هر مدل
            </p>
          </div>
          <div className="flex items-center gap-2">
            <label htmlFor="opc-product-select" className="text-xs text-slate-500">
              انتخاب مدل:
            </label>
            <select
              id="opc-product-select"
              value={selectedProductId}
              onChange={(e) => setSelectedProductId(e.target.value)}
              className="h-9 px-3 rounded-lg text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
            >
              {db.products.map((p) => (
                <option key={p.id} value={p.id}>
                  #{p.rowIndex} — {p.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Visual Process Flow Graph (Native SVG + Interactive Nodes) */}
        <div className="overflow-x-auto pb-2">
          <div className="flex items-stretch gap-3 min-w-max">
            {productRoutings.map((op, idx) => {
              const ws = op.preferredWorkshopIds
                .map((wid) => db.workshops.find((w) => w.id === wid)?.name)
                .filter(Boolean)
                .join('، ');
              const resName = db.resources.find((r) => r.id === op.resourceId)?.name;

              return (
                <React.Fragment key={op.id}>
                  <div className="w-64 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 flex flex-col justify-between gap-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-[11px] font-tech text-slate-400">
                          گام {formatNumber(op.sequence)}
                        </div>
                        <div className="text-sm font-bold text-slate-900 dark:text-slate-100">
                          {op.operationName}
                        </div>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          aria-label={`انتقال ${op.operationName} به قبل`}
                          disabled={idx === 0}
                          onClick={() => handleMoveOperation(idx, -1)}
                          className="p-1 rounded border border-slate-200 dark:border-slate-700 disabled:opacity-30 hover:bg-slate-200 dark:hover:bg-slate-800 cursor-pointer"
                        >
                          <ArrowUp className="w-3 h-3 rotate-90" />
                        </button>
                        <button
                          type="button"
                          aria-label={`انتقال ${op.operationName} به بعد`}
                          disabled={idx === productRoutings.length - 1}
                          onClick={() => handleMoveOperation(idx, 1)}
                          className="p-1 rounded border border-slate-200 dark:border-slate-700 disabled:opacity-30 hover:bg-slate-200 dark:hover:bg-slate-800 cursor-pointer"
                        >
                          <ArrowDown className="w-3 h-3 rotate-90" />
                        </button>
                      </div>
                    </div>

                    <div className="space-y-1.5 text-[11px] text-slate-600 dark:text-slate-300">
                      <div className="flex items-center justify-between">
                        <span>اجرا:</span>
                        <select
                          aria-label={`حالت اجرای ${op.operationName}`}
                          value={op.executionMode}
                          onChange={(e) =>
                            upsertRouting({
                              ...op,
                              executionMode: e.target.value as 'internal' | 'external',
                            })
                          }
                          className="px-1.5 py-0.5 rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[11px]"
                        >
                          <option value="internal">داخلی (یل کیدز)</option>
                          <option value="external">برون‌سپاری</option>
                        </select>
                      </div>
                      <div className="flex items-center justify-between">
                        <span>منبع / کارگاه:</span>
                        <span className="font-medium truncate max-w-[135px]">
                          {op.executionMode === 'internal'
                            ? resName || 'منبع داخلی'
                            : ws || 'تعیین‌نشده'}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span>سختی:</span>
                        <select
                          aria-label={`سطح دشواری ${op.operationName}`}
                          value={op.difficulty}
                          onChange={(e) =>
                            upsertRouting({
                              ...op,
                              difficulty: e.target.value as DifficultyLevel,
                            })
                          }
                          className="px-1.5 py-0.5 rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[11px]"
                        >
                          <option value="آسان">آسان</option>
                          <option value="متوسط">متوسط</option>
                          <option value="سخت">سخت</option>
                        </select>
                      </div>
                      <div className="flex items-center justify-between">
                        <span>مدت / هزینه واحد:</span>
                        <span className="font-tech tabular-nums">
                          {op.leadTimeDays} روز · {formatNumber(op.costPerPiece)} ت
                        </span>
                      </div>
                    </div>
                  </div>
                  {idx < productRoutings.length - 1 && (
                    <div className="flex items-center text-slate-400 px-1" aria-hidden="true">
                      <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                        <path
                          d="M19 12H5M5 12L11 6M5 12L11 18"
                          stroke="currentColor"
                          strokeWidth="1.75"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </div>
                  )}
                </React.Fragment>
              );
            })}
          </div>
        </div>

        {/* Add Operation Form */}
        <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-6 gap-3 items-end">
          <div>
            <label className="block text-[11px] text-slate-500 mb-1">نوع عملیات</label>
            <select
              value={newOpCategory}
              onChange={(e) => setNewOpCategory(e.target.value as OperationCategory)}
              className="w-full h-9 px-2 rounded-lg text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
            >
              {db.operations.map((op) => (
                <option key={op.id} value={op.category}>
                  {op.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11px] text-slate-500 mb-1">نحوه اجرا</label>
            <select
              value={newOpMode}
              onChange={(e) => setNewOpMode(e.target.value as 'internal' | 'external')}
              className="w-full h-9 px-2 rounded-lg text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
            >
              <option value="external">کارگاه بیرونی</option>
              <option value="internal">واحد داخلی</option>
            </select>
          </div>
          <div>
            <label className="block text-[11px] text-slate-500 mb-1">کارگاه مطلوب</label>
            <select
              value={newOpWorkshopId}
              onChange={(e) => setNewOpWorkshopId(e.target.value)}
              className="w-full h-9 px-2 rounded-lg text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
            >
              <option value="">انتخاب کارگاه...</option>
              {db.workshops.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name} ({w.location})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11px] text-slate-500 mb-1">هزینه هر قطعه (تومان)</label>
            <input
              type="number"
              min={0}
              step={1000}
              value={newOpCost}
              onChange={(e) => setNewOpCost(Math.max(0, Number(e.target.value) || 0))}
              className="w-full h-9 px-2.5 rounded-lg text-xs font-tech tabular-nums bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
            />
          </div>
          <div>
            <label className="block text-[11px] text-slate-500 mb-1">زمان (روز)</label>
            <input
              type="number"
              min={1}
              value={newOpLeadDays}
              onChange={(e) => setNewOpLeadDays(Math.max(1, Number(e.target.value) || 1))}
              className="w-full h-9 px-2.5 rounded-lg text-xs font-tech tabular-nums bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
            />
          </div>
          <button
            type="button"
            onClick={handleAddRoutingOp}
            className="h-9 px-3 rounded-lg text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>افزودن به OPC</span>
          </button>
        </div>
      </section>

      {/* Internal Resources & External Workshops Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Internal Resources */}
        <section className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-slate-200 dark:border-slate-800">
            <Factory className="w-4 h-4 text-blue-500" />
            <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              منابع و ظرفیت‌های تولید داخل (کاربرگ Data)
            </h2>
          </div>

          <div className="space-y-3">
            {db.resources.map((res) => {
              const isEditing = editingResource?.id === res.id;
              const current = isEditing ? editingResource : res;
              const monthlyHours = current.shiftHours * current.workingDaysPerMonth;
              return (
                <div
                  key={res.id}
                  className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <div className="text-xs font-bold text-slate-900 dark:text-slate-100">
                        {res.name}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        ظرفیت ماهانه: {formatNumber(monthlyHours)} ساعت ({current.workingDaysPerMonth} روز × {current.shiftHours} ساعت)
                      </div>
                    </div>
                    {isEditing ? (
                      <button
                        type="button"
                        onClick={() => {
                          updateResource(editingResource);
                          setEditingResource(null);
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium bg-emerald-600 text-white cursor-pointer"
                      >
                        <Save className="w-3.5 h-3.5" />
                        <span>ذخیره</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setEditingResource({ ...res })}
                        className="px-2.5 py-1 rounded-md text-xs font-medium border border-slate-200 dark:border-slate-700 hover:bg-slate-200/60 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        ویرایش ظرفیت
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-3 gap-2 text-xs">
                    <div>
                      <span className="text-[11px] text-slate-500 block">تعداد نیرو</span>
                      {isEditing ? (
                        <input
                          type="number"
                          value={current.workerCount}
                          onChange={(e) =>
                            setEditingResource({
                              ...current,
                              workerCount: Math.max(1, Number(e.target.value) || 1),
                            })
                          }
                          className="w-full h-8 px-2 rounded bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 font-tech"
                        />
                      ) : (
                        <span className="font-tech font-semibold tabular-nums">
                          {formatNumber(current.workerCount)} نفر
                        </span>
                      )}
                    </div>

                    <div>
                      <span className="text-[11px] text-slate-500 block">
                        {current.department === 'sewing_internal'
                          ? 'خط دوخت/دقیقه (نفر)'
                          : 'توان کل در ساعت'}
                      </span>
                      {isEditing ? (
                        current.department === 'sewing_internal' ? (
                          <input
                            type="number"
                            step={0.1}
                            value={current.ratePerWorkerPerMinute ?? 3.2}
                            onChange={(e) =>
                              setEditingResource({
                                ...current,
                                ratePerWorkerPerMinute: Number(e.target.value) || 0,
                              })
                            }
                            className="w-full h-8 px-2 rounded bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 font-tech"
                          />
                        ) : (
                          <input
                            type="number"
                            value={current.totalHourlyPieceCapacity ?? 300}
                            onChange={(e) =>
                              setEditingResource({
                                ...current,
                                totalHourlyPieceCapacity: Number(e.target.value) || 0,
                              })
                            }
                            className="w-full h-8 px-2 rounded bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 font-tech"
                          />
                        )
                      ) : (
                        <span className="font-tech font-semibold tabular-nums">
                          {current.department === 'sewing_internal'
                            ? `${formatNumber(current.ratePerWorkerPerMinute, 1)} خط/دقیقه`
                            : `${formatNumber(current.totalHourlyPieceCapacity)} قطعه/ساعت`}
                        </span>
                      )}
                    </div>

                    <div>
                      <span className="text-[11px] text-slate-500 block">وضعیت</span>
                      <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-medium">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>{current.active ? 'فعال' : 'غیرفعال'}</span>
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* External Workshops */}
        <section className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-slate-200 dark:border-slate-800">
            <Building2 className="w-4 h-4 text-teal-500" />
            <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              فهرست کارگاه‌های برون‌سپاری ({formatNumber(db.workshops.length)} کارگاه)
            </h2>
          </div>

          <div className="max-h-[420px] overflow-y-auto border border-slate-200 dark:border-slate-800 rounded-lg">
            <table className="w-full text-xs">
              <thead className="bg-slate-50 dark:bg-slate-900/80 text-slate-500 sticky top-0">
                <tr>
                  <th className="px-3 py-2 text-right font-medium">نام کارگاه</th>
                  <th className="px-3 py-2 text-right font-medium">موقعیت</th>
                  <th className="px-3 py-2 text-right font-medium">تخصص</th>
                  <th className="px-3 py-2 text-right font-medium">زمان تحویل</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {db.workshops.map((w) => (
                  <tr key={w.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="px-3 py-2 font-medium text-slate-900 dark:text-slate-100">
                      {w.name}
                    </td>
                    <td className="px-3 py-2 text-slate-500 dark:text-slate-400">{w.location}</td>
                    <td className="px-3 py-2 text-slate-600 dark:text-slate-300">
                      {w.sewingSpecialty
                        ? `دوخت ${w.sewingSpecialty}`
                        : w.capabilities
                            .map((c) => db.operations.find((o) => o.category === c)?.name || c)
                            .join('، ')}
                    </td>
                    <td className="px-3 py-2 font-tech tabular-nums text-slate-600 dark:text-slate-300">
                      {w.leadTimeDays} روز
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
};
