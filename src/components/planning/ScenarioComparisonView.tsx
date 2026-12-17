import React, { useState } from 'react';
import {
  Camera,
  CheckCircle2,
  Copy,
  RotateCcw,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { formatBillionsToman, formatNumber } from '../../utils/formatters';

export const ScenarioComparisonView: React.FC = () => {
  const {
    db,
    calculationMap,
    activeScenarioId,
    setActiveScenarioId,
    duplicateScenario,
    renameScenario,
    resetScenarioToSeed,
    saveScenarioSnapshot,
  } = useApp();

  const [newScenarioName, setNewScenarioName] = useState('');
  const [snapshotTitle, setSnapshotTitle] = useState('');
  const [editingNameId, setEditingNameId] = useState<string | null>(null);
  const [tempName, setTempName] = useState('');

  const handleDuplicate = (sourceId: string) => {
    const title = newScenarioName.trim() || `کپی سناریو (${db.scenarios.length + 1})`;
    duplicateScenario(sourceId, title);
    setNewScenarioName('');
  };

  const handleSaveSnapshot = () => {
    const label =
      snapshotTitle.trim() ||
      `اسنپ‌شات ${new Date().toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' })}`;
    saveScenarioSnapshot(activeScenarioId, label);
    setSnapshotTitle('');
  };

  return (
    <div className="space-y-6">
      {/* Scenario Actions Bar */}
      <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="text"
            value={newScenarioName}
            onChange={(e) => setNewScenarioName(e.target.value)}
            placeholder="نام سناریوی جدید جهت کپی..."
            aria-label="نام سناریوی جدید"
            className="h-9 px-3 rounded-lg text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 w-56"
          />
          <button
            type="button"
            onClick={() => handleDuplicate(activeScenarioId)}
            className="h-9 px-3 rounded-lg text-xs font-medium bg-blue-600 hover:bg-blue-700 text-white inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Copy className="w-3.5 h-3.5" />
            <span>کپی سناریوی فعال</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            type="text"
            value={snapshotTitle}
            onChange={(e) => setSnapshotTitle(e.target.value)}
            placeholder="عنوان اسنپ‌شات وضعیت فعلی..."
            aria-label="عنوان اسنپ‌شات"
            className="h-9 px-3 rounded-lg text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 w-52"
          />
          <button
            type="button"
            onClick={handleSaveSnapshot}
            className="h-9 px-3 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Camera className="w-3.5 h-3.5" />
            <span>ثبت اسنپ‌شات</span>
          </button>
        </div>
      </div>

      {/* Scenario Comparison Matrix */}
      <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-x-auto">
        <table className="w-full text-xs">
          <thead className="bg-slate-50 dark:bg-slate-900/80 border-b border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300">
            <tr>
              <th className="px-4 py-3 text-right font-semibold min-w-[220px]">شاخص مقایسه‌ای</th>
              {db.scenarios.map((sc) => {
                const isActive = sc.id === activeScenarioId;
                return (
                  <th key={sc.id} className="px-4 py-3 text-right font-semibold min-w-[220px]">
                    <div className="flex items-center justify-between gap-2">
                      {editingNameId === sc.id ? (
                        <div className="flex items-center gap-1">
                          <input
                            type="text"
                            value={tempName}
                            onChange={(e) => setTempName(e.target.value)}
                            className="h-7 px-2 rounded bg-white dark:bg-slate-800 border border-blue-500 text-xs"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              if (tempName.trim()) renameScenario(sc.id, tempName.trim());
                              setEditingNameId(null);
                            }}
                            className="text-emerald-500 text-[11px]"
                          >
                            ثبت
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingNameId(sc.id);
                            setTempName(sc.name);
                          }}
                          title="برای تغییر نام کلیک کنید"
                          className="text-right hover:underline cursor-pointer"
                        >
                          {sc.name}
                        </button>
                      )}
                      {isActive ? (
                        <span className="inline-flex items-center gap-1 text-[11px] text-emerald-600 dark:text-emerald-400">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>فعال</span>
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setActiveScenarioId(sc.id)}
                          className="text-[11px] text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                        >
                          فعال‌سازی
                        </button>
                      )}
                    </div>
                  </th>
                );
              })}
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            <tr>
              <td className="px-4 py-3 font-medium text-slate-600 dark:text-slate-300">
                تعداد مدل‌های فعال (تک / ست)
              </td>
              {db.scenarios.map((sc) => {
                const s = calculationMap.get(sc.id)?.summary;
                return (
                  <td key={sc.id} className="px-4 py-3 font-tech tabular-nums">
                    {formatNumber(s?.totalActiveModels)} مدل ({s?.totalSingleModels} تک · {s?.totalSetModels} ست)
                  </td>
                );
              })}
            </tr>

            <tr>
              <td className="px-4 py-3 font-medium text-slate-600 dark:text-slate-300">
                تیراژ برنامه‌ریزی‌شده (قطعه)
              </td>
              {db.scenarios.map((sc) => {
                const s = calculationMap.get(sc.id)?.summary;
                return (
                  <td key={sc.id} className="px-4 py-3 font-tech font-bold text-blue-600 dark:text-blue-400 tabular-nums">
                    {formatNumber(s?.totalPlannedPieces)} قطعه
                  </td>
                );
              })}
            </tr>

            <tr>
              <td className="px-4 py-3 font-medium text-slate-600 dark:text-slate-300">
                تیراژ واقعی متناسب با طاقه (AJ)
              </td>
              {db.scenarios.map((sc) => {
                const s = calculationMap.get(sc.id)?.summary;
                return (
                  <td key={sc.id} className="px-4 py-3 font-tech font-bold text-teal-600 dark:text-teal-400 tabular-nums">
                    {formatNumber(s?.totalAchievablePieces, 2)} قطعه
                  </td>
                );
              })}
            </tr>

            <tr>
              <td className="px-4 py-3 font-medium text-slate-600 dark:text-slate-300">
                جمع طاقه‌های پارچه مورد نیاز
              </td>
              {db.scenarios.map((sc) => {
                const s = calculationMap.get(sc.id)?.summary;
                const totalRolls = s?.fabricProcurementSummary.reduce((a, b) => a + b.totalRolls, 0) ?? 0;
                return (
                  <td key={sc.id} className="px-4 py-3 font-tech tabular-nums">
                    {formatNumber(totalRolls)} طاقه
                  </td>
                );
              })}
            </tr>

            <tr>
              <td className="px-4 py-3 font-medium text-slate-600 dark:text-slate-300">
                سرمایه خرید پارچه اصلی (AM)
              </td>
              {db.scenarios.map((sc) => {
                const s = calculationMap.get(sc.id)?.summary;
                return (
                  <td key={sc.id} className="px-4 py-3 font-tech tabular-nums">
                    {formatBillionsToman(s?.totalPrimaryFabricCost)}
                  </td>
                );
              })}
            </tr>

            <tr>
              <td className="px-4 py-3 font-medium text-slate-600 dark:text-slate-300">
                جمع کل پارچه (شامل ۲۰٪ کشبافت عمومی)
              </td>
              {db.scenarios.map((sc) => {
                const s = calculationMap.get(sc.id)?.summary;
                return (
                  <td key={sc.id} className="px-4 py-3 font-tech font-semibold tabular-nums">
                    {formatBillionsToman(s?.fabricBreakdown.totalFabricWithRibbing)}
                  </td>
                );
              })}
            </tr>

            <tr>
              <td className="px-4 py-3 font-medium text-slate-600 dark:text-slate-300">
                کل مواد، ملزومات و بسته‌بندی
              </td>
              {db.scenarios.map((sc) => {
                const s = calculationMap.get(sc.id)?.summary;
                return (
                  <td key={sc.id} className="px-4 py-3 font-tech font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                    {formatBillionsToman(s?.grandTotalMaterialsCost)}
                  </td>
                );
              })}
            </tr>

            <tr>
              <td className="px-4 py-3 font-medium text-slate-600 dark:text-slate-300">
                توزیع هفتگی ثبت‌شده (W1..W4)
              </td>
              {db.scenarios.map((sc) => {
                const s = calculationMap.get(sc.id)?.summary;
                const wSum = s
                  ? s.weeklyTotals.week1 + s.weeklyTotals.week2 + s.weeklyTotals.week3 + s.weeklyTotals.week4
                  : 0;
                return (
                  <td key={sc.id} className="px-4 py-3 font-tech tabular-nums">
                    {formatNumber(wSum)} قطعه
                  </td>
                );
              })}
            </tr>

            <tr>
              <td className="px-4 py-3 font-medium text-slate-600 dark:text-slate-300">
                عملیات سناریو
              </td>
              {db.scenarios.map((sc) => (
                <td key={sc.id} className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleDuplicate(sc.id)}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      <Copy className="w-3 h-3" />
                      <span>تکثیر</span>
                    </button>
                    {sc.isBaseline || sc.id === 'scenario-2' ? (
                      <button
                        type="button"
                        onClick={() => resetScenarioToSeed(sc.id)}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        <RotateCcw className="w-3 h-3" />
                        <span>بازنشانی</span>
                      </button>
                    ) : null}
                  </div>
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>

      {/* Snapshots History */}
      {db.scenarios.some((s) => s.snapshots && s.snapshots.length > 0) && (
        <section className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-3">
          <h3 className="text-xs font-bold text-slate-900 dark:text-slate-100">
            اسنپ‌شات‌های ذخیره‌شده سناریوها
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {db.scenarios.flatMap((sc) =>
              (sc.snapshots || []).map((snap) => (
                <div
                  key={snap.id}
                  className="p-3 rounded-lg bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 text-xs space-y-1"
                >
                  <div className="font-semibold">{snap.name}</div>
                  <div className="text-[11px] text-slate-500">{sc.name}</div>
                  <div className="font-tech tabular-nums pt-1">
                    هدف: {formatNumber(snap.totalPlannedPieces)} · واقعی: {formatNumber(snap.totalAchievablePieces, 1)}
                  </div>
                  <div className="font-tech tabular-nums text-slate-500">
                    کل هزینه: {formatBillionsToman(snap.totalMaterialCost)}
                  </div>
                </div>
              ))
            )}
          </div>
        </section>
      )}
    </div>
  );
};
