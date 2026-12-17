import React from 'react';
import { AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { formatNumber } from '../../utils/formatters';

export const FormulaInspectorDrawer: React.FC = () => {
  const { formulaInspector, closeFormulaInspector } = useApp();

  if (!formulaInspector) return null;

  const { productName, componentName, trace } = formulaInspector;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="بازرس فرمول و ردیابی محاسبات"
      className="fixed inset-0 z-50 flex justify-end"
    >
      <div
        className="fixed inset-0 bg-slate-950/60"
        onClick={closeFormulaInspector}
      />
      <div className="relative z-10 w-full max-w-md bg-white dark:bg-[#111827] border-r border-slate-200 dark:border-slate-800 h-full flex flex-col shadow-2xl">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              بازرس فرمول (Formula Inspector)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {productName} · {componentName}
            </p>
          </div>
          <button
            type="button"
            aria-label="بستن بازرس فرمول"
            onClick={closeFormulaInspector}
            className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5 text-sm">
          {/* Calculation Title & Status */}
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold text-slate-900 dark:text-slate-100">
                {trace.stepName}
              </span>
              <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-600 dark:text-emerald-400">
                {trace.compatibilityStatus === 'exact_match' ? (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>تطابق کامل با اکسل</span>
                  </>
                ) : (
                  <>
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-500" />
                    <span className="text-amber-500">نیازمند بررسی ورودی</span>
                  </>
                )}
              </span>
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-2">
              <span>ستون مرجع:</span>
              <code className="font-tech px-1.5 py-0.5 rounded bg-slate-200/70 dark:bg-slate-800 text-slate-900 dark:text-slate-200">
                MP 5-6-7 · {trace.excelColumn}
              </code>
            </div>
          </div>

          {/* Human Explanation */}
          <div className="space-y-1.5">
            <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              توضیح منطق محاسبه
            </h3>
            <p className="text-xs sm:text-sm leading-relaxed text-slate-700 dark:text-slate-300">
              {trace.explanationFa}
            </p>
          </div>

          {/* Formula */}
          <div className="space-y-1.5">
            <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              رابطه فرمولی بازسازی‌شده
            </h3>
            <div
              dir="ltr"
              className="p-3 rounded-lg bg-slate-950 text-blue-300 font-tech text-xs border border-slate-800"
            >
              {trace.excelFormula}
            </div>
          </div>

          {/* Inputs */}
          <div className="space-y-2">
            <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              مقادیر ورودی و واحدها
            </h3>
            <div className="border border-slate-200 dark:border-slate-800 rounded-lg divide-y divide-slate-200 dark:divide-slate-800">
              {trace.inputs.map((inp, idx) => (
                <div
                  key={idx}
                  className="px-3.5 py-2.5 flex items-center justify-between text-xs"
                >
                  <span className="text-slate-600 dark:text-slate-300">{inp.label}</span>
                  <span className="font-tech tabular-nums text-slate-900 dark:text-slate-100">
                    {typeof inp.value === 'number' ? formatNumber(inp.value, 4).replace(/\.?0+$/, '') : inp.value}{' '}
                    <span className="text-slate-500 dark:text-slate-400">{inp.unit}</span>
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Output */}
          <div className="p-4 rounded-xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-900/70 flex items-center justify-between">
            <span className="text-xs font-semibold text-blue-900 dark:text-blue-200">
              خروجی محاسبه‌شده
            </span>
            <span className="text-base font-bold font-tech tabular-nums text-blue-700 dark:text-blue-300">
              {typeof trace.outputValue === 'number'
                ? formatNumber(trace.outputValue, 3)
                : trace.outputValue ?? '—'}{' '}
              <span className="text-xs font-normal">{trace.outputUnit}</span>
            </span>
          </div>

          {/* Assumptions */}
          {trace.assumptions && trace.assumptions.length > 0 && (
            <div className="p-3.5 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/60 space-y-1.5">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-800 dark:text-amber-300">
                <Info className="w-3.5 h-3.5" />
                <span>ملاحظات و مفروضات تطبیقی</span>
              </div>
              {trace.assumptions.map((a, i) => (
                <p
                  key={i}
                  className="text-xs text-amber-900 dark:text-amber-200/90 leading-relaxed"
                >
                  {a}
                </p>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
