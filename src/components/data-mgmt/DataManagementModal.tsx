import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Cpu,
  DatabaseBackup,
  Download,
  FileSpreadsheet,
  RotateCcw,
  Save,
  Search,
  Upload,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  ASSUMPTIONS_REGISTER,
  SOURCE_FIELD_REGISTRY,
  WORKBOOK_METADATA,
} from '../../data/sourceFieldRegistry';
import { buildOptimizationInputModel } from '../../engine/optimizationModel';
import {
  PersistenceService,
  exportScenarioCsv,
} from '../../repositories/appRepositories';
import type { ImportValidationResult } from '../../repositories/indexedDbStorage';
import { downloadTextFile, formatNumber } from '../../utils/formatters';

type ModalTab = 'backup' | 'workbook';

const SEMANTIC_LABELS: Record<string, string> = {
  user_input: 'ورودی کاربر',
  derived_output: 'خروجی محاسباتی',
  source_constant: 'ثابت مرجع اکسل',
  conditional_input: 'ورودی مشروط',
  reference_data: 'داده مرجع / شناسه',
  aggregated_output: 'جمع‌بندی کلان',
};

export const DataManagementModal: React.FC = () => {
  const {
    db,
    isDataModalOpen,
    setDataModalOpen,
    activeScenarioId,
    activeCalculations,
    resetAllToDemo,
    replaceDatabase,
    pushToast,
  } = useApp();

  const [activeTab, setActiveTab] = useState<ModalTab>('backup');
  const [importText, setImportText] = useState('');
  const [validationResult, setValidationResult] = useState<ImportValidationResult | null>(
    null
  );
  const [confirmReset, setConfirmReset] = useState(false);

  // Workbook registry filters
  const [fieldSearch, setFieldSearch] = useState('');
  const [semanticFilter, setSemanticFilter] = useState('all');
  const [showOptPreview, setShowOptPreview] = useState(false);

  const activeScenario = db.scenarios.find((s) => s.id === activeScenarioId);

  const filteredFields = useMemo(() => {
    const q = fieldSearch.trim().toLowerCase();
    return SOURCE_FIELD_REGISTRY.filter((f) => {
      if (semanticFilter !== 'all' && f.semanticClass !== semanticFilter) return false;
      if (q) {
        const hay = `${f.excelColumn} ${f.persianLabel} ${f.englishLabel} ${f.parentGroup} ${f.subGroup} ${f.entity}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [fieldSearch, semanticFilter]);

  const optModel = useMemo(
    () => buildOptimizationInputModel(db, activeScenarioId),
    [db, activeScenarioId]
  );

  if (!isDataModalOpen) return null;

  const handleExportJson = () => {
    const payload = JSON.stringify(db, null, 2);
    downloadTextFile(
      `mp-backup-${activeScenarioId}-${new Date().toISOString().slice(0, 10)}.json`,
      payload,
      'application/json;charset=utf-8'
    );
    pushToast('success', 'نسخه پشتیبان کامل JSON دانلود شد.');
  };

  const handleExportCsv = () => {
    const csv = exportScenarioCsv(
      activeCalculations.componentResults,
      activeScenario?.name ?? activeScenarioId
    );
    downloadTextFile(
      `mp-scenario-${activeScenarioId}.csv`,
      csv,
      'text/csv;charset=utf-8'
    );
    pushToast('success', 'خروجی CSV طرح کل تولید دانلود شد.');
  };

  const handleExportOptimizationModel = () => {
    downloadTextFile(
      `mp-optimization-input-${activeScenarioId}.json`,
      JSON.stringify(optModel, null, 2),
      'application/json;charset=utf-8'
    );
    pushToast('success', 'فایل ورودی مدل بهینه‌سازی دانلود شد.');
  };

  const handleSaveSnapshotBackup = async () => {
    const stamped = await PersistenceService.saveLocalBackupSnapshot(db);
    pushToast(
      'success',
      `نقطه بازیابی محلی مرورگر ثبت شد (${new Date(stamped).toLocaleTimeString('fa-IR')}).`
    );
  };

  const handleRestoreSnapshotBackup = () => {
    const snap = PersistenceService.loadLocalBackupSnapshot();
    if (!snap) {
      pushToast('warning', 'هنوز نسخه پشتیبان محلی در این مرورگر ذخیره نشده است.');
      return;
    }
    replaceDatabase(snap, 'آخرین نقطه بازیابی محلی مرورگر با موفقیت بازنشانی شد.');
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = String(reader.result ?? '');
      setImportText(content);
      setValidationResult(PersistenceService.validateImportedJson(content));
    };
    reader.readAsText(file, 'utf-8');
  };

  const handleValidateText = () => {
    if (!importText.trim()) return;
    setValidationResult(PersistenceService.validateImportedJson(importText));
  };

  const handleConfirmImport = () => {
    if (!validationResult?.valid || !validationResult.parsedState) return;
    replaceDatabase(validationResult.parsedState);
    setImportText('');
    setValidationResult(null);
    setDataModalOpen(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70">
      <div className="w-full max-w-4xl max-h-[90vh] flex flex-col rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              مدیریت داده، پشتیبان‌گیری و رجیستری کاربرگ اکسل
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              ذخیره‌سازی پایدار IndexedDB در مرورگر · خروجی/ورودی استاندارد JSON و CSV · مستندات کاربرگ مرجع MP 5-6-7
            </p>
          </div>
          <button
            type="button"
            aria-label="بستن پنجره مدیریت داده"
            onClick={() => setDataModalOpen(false)}
            className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tabs */}
        <div className="px-5 pt-3 border-b border-slate-200 dark:border-slate-800 flex items-center gap-2 bg-slate-50 dark:bg-slate-900/60">
          <button
            type="button"
            onClick={() => setActiveTab('backup')}
            className={`px-3 py-2 text-xs font-medium border-b-2 transition-colors cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'backup'
                ? 'border-blue-600 text-blue-600 dark:text-blue-400'
                : 'border-transparent text-slate-600 dark:text-slate-400'
            }`}
          >
            <DatabaseBackup className="w-3.5 h-3.5" />
            <span>پشتیبان‌گیری، ورود و خروج داده</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('workbook')}
            className={`px-3 py-2 text-xs font-medium border-b-2 transition-colors cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'workbook'
                ? 'border-blue-600 text-blue-600 dark:text-blue-400'
                : 'border-transparent text-slate-600 dark:text-slate-400'
            }`}
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>رجیستری اکسل، فرضیات و مدل بهینه‌سازی</span>
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {activeTab === 'backup' ? (
            <>
              {/* Export & Local Snapshots */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 space-y-3">
                  <h3 className="text-xs font-bold text-slate-900 dark:text-slate-100">
                    خروجی گرفتن از داده‌ها (Export)
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    تهیه نسخه کامل JSON شامل تمام محصولات، BOM، سناریوها، گانت و عملیات یا خروجی جدول محاسبات CSV.
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={handleExportJson}
                      className="h-9 px-3 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium flex items-center gap-1.5 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>دانلود پشتیبان JSON</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleExportCsv}
                      className="h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-medium flex items-center gap-1.5 cursor-pointer"
                    >
                      <FileSpreadsheet className="w-3.5 h-3.5" />
                      <span>خروجی CSV سناریو</span>
                    </button>
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 space-y-3">
                  <h3 className="text-xs font-bold text-slate-900 dark:text-slate-100">
                    نقطه بازیابی مرورگر و بازنشانی مرجع اکسل
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    آخرین ذخیره خودکار IndexedDB: <span className="font-tech">{new Date(db.lastSavedAt).toLocaleString('fa-IR')}</span>
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={handleSaveSnapshotBackup}
                      className="h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-medium flex items-center gap-1.5 cursor-pointer"
                    >
                      <Save className="w-3.5 h-3.5" />
                      <span>ذخیره نقطه بازیابی</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleRestoreSnapshotBackup}
                      className="h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-medium flex items-center gap-1.5 cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>بازیابی آخرین نقطه</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* JSON Import with Schema & Integrity Validation */}
              <div className="p-4 rounded-xl bg-white dark:bg-slate-900/40 border border-slate-200 dark:border-slate-800 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-xs font-bold text-slate-900 dark:text-slate-100">
                      ورود و بازیابی فایل JSON (همراه با اعتبارسنجی ساختار و ارجاعات)
                    </h3>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                      فایل را انتخاب کنید یا متن JSON را وارد کرده و پیش از جایگزینی بررسی کنید.
                    </p>
                  </div>
                  <label className="h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-medium flex items-center gap-1.5 cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    <span>انتخاب فایل JSON</span>
                    <input
                      type="file"
                      accept=".json,application/json"
                      onChange={handleFileUpload}
                      className="hidden"
                    />
                  </label>
                </div>

                <textarea
                  rows={4}
                  value={importText}
                  onChange={(e) => {
                    setImportText(e.target.value);
                    setValidationResult(null);
                  }}
                  placeholder='{"schemaVersion": 1, "products": [...], ...}'
                  dir="ltr"
                  className="w-full p-3 rounded-lg text-xs font-tech bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800"
                />

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={!importText.trim()}
                    onClick={handleValidateText}
                    className="h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 disabled:opacity-50 text-xs font-medium cursor-pointer"
                  >
                    بررسی و اعتبارسنجی JSON
                  </button>
                  {validationResult?.valid && (
                    <button
                      type="button"
                      onClick={handleConfirmImport}
                      className="h-9 px-4 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
                    >
                      تایید و جایگزینی کامل داده‌ها
                    </button>
                  )}
                </div>

                {validationResult && (
                  <div
                    className={`p-3 rounded-lg border text-xs space-y-2 ${
                      validationResult.valid
                        ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-900'
                        : 'bg-red-50 dark:bg-red-950/30 border-red-200 dark:border-red-900'
                    }`}
                  >
                    {validationResult.valid && validationResult.summary ? (
                      <div className="space-y-1 text-emerald-800 dark:text-emerald-200">
                        <div className="font-semibold flex items-center gap-1.5">
                          <CheckCircle2 className="w-4 h-4" />
                          <span>فایل JSON معتبر است و آماده جایگزینی می‌باشد:</span>
                        </div>
                        <div className="font-tech tabular-nums text-[11px]">
                          {formatNumber(validationResult.summary.products)} محصول ·{' '}
                          {formatNumber(validationResult.summary.components)} جزء ·{' '}
                          {formatNumber(validationResult.summary.scenarios)} سناریو ·{' '}
                          {formatNumber(validationResult.summary.planItems)} ردیف برنامه ·{' '}
                          {formatNumber(validationResult.summary.productionOrders)} سفارش تولید
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-1 text-red-700 dark:text-red-300">
                        <div className="font-semibold flex items-center gap-1.5">
                          <AlertTriangle className="w-4 h-4" />
                          <span>خطای اعتبارسنجی:</span>
                        </div>
                        <ul className="list-disc pr-5 space-y-0.5">
                          {validationResult.errors.map((err) => (
                            <li key={err}>{err}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {validationResult.warnings.length > 0 && (
                      <div className="text-amber-700 dark:text-amber-300 text-[11px] pt-1 border-t border-amber-200/50 dark:border-amber-800/50">
                        هشدارهای ارجاعی: {validationResult.warnings.slice(0, 3).join(' | ')}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Reset Demo Data */}
              <div className="p-4 rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50/50 dark:bg-red-950/20 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-xs font-bold text-red-700 dark:text-red-300">
                    بازنشانی کامل به داده‌های مرجع کاربرگ اکسل (MP 5-6-7)
                  </h3>
                  <p className="text-[11px] text-red-600/80 dark:text-red-400/80 mt-0.5">
                    تمام ویرایش‌های فعلی پاک شده و داده‌های دقیق شهریور اکسل بارگذاری مجدد می‌شود.
                  </p>
                </div>
                {!confirmReset ? (
                  <button
                    type="button"
                    onClick={() => setConfirmReset(true)}
                    className="h-9 px-3 rounded-lg border border-red-300 dark:border-red-800 text-red-700 dark:text-red-300 text-xs font-medium hover:bg-red-100 dark:hover:bg-red-900/40 cursor-pointer"
                  >
                    بازنشانی به نسخه اکسل
                  </button>
                ) : (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        resetAllToDemo();
                        setConfirmReset(false);
                        setDataModalOpen(false);
                      }}
                      className="h-9 px-3 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-semibold cursor-pointer"
                    >
                      تایید بازنشانی کامل
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmReset(false)}
                      className="h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 text-xs cursor-pointer"
                    >
                      انصراف
                    </button>
                  </div>
                )}
              </div>
            </>
          ) : (
            <>
              {/* Workbook Metadata Summary */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800">
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">فایل مرجع</div>
                  <div className="text-xs font-semibold mt-0.5 truncate">
                    {WORKBOOK_METADATA.workbookName}
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800">
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">محدوده تحلیل</div>
                  <div className="text-xs font-tech font-semibold mt-0.5">
                    {WORKBOOK_METADATA.worksheetName} · {WORKBOOK_METADATA.inspectionRange}
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800">
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">فیلدهای ثبت‌شده</div>
                  <div className="text-xs font-tech tabular-nums font-semibold mt-0.5">
                    {formatNumber(SOURCE_FIELD_REGISTRY.length)} فیلد نگاشت‌شده
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800">
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">ظرفیت هدف ۳ ماهه</div>
                  <div className="text-xs font-tech tabular-nums font-semibold mt-0.5">
                    {formatNumber(WORKBOOK_METADATA.threeMonthTargetPieces)} قطعه
                  </div>
                </div>
              </div>

              {/* Optimization Input Model Section */}
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Cpu className="w-4 h-4 text-blue-500" />
                    <div>
                      <h3 className="text-xs font-bold text-slate-900 dark:text-slate-100">
                        مدل ورودی استاندارد بهینه‌سازی (Optimization Input Model)
                      </h3>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        ساختار آماده برای حل‌گرهای آتی (MILP / CP-SAT) بدون اجرای حل‌گر در نسخه فعلی
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setShowOptPreview((p) => !p)}
                      className="h-8 px-3 rounded-lg border border-slate-300 dark:border-slate-700 text-xs cursor-pointer"
                    >
                      {showOptPreview ? 'بستن پیش‌نمایش' : 'مشاهده ساختار JSON'}
                    </button>
                    <button
                      type="button"
                      onClick={handleExportOptimizationModel}
                      className="h-8 px-3 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium flex items-center gap-1.5 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>دانلود مدل بهینه‌سازی</span>
                    </button>
                  </div>
                </div>
                {showOptPreview && (
                  <pre
                    dir="ltr"
                    className="p-3 rounded-lg bg-slate-950 text-slate-200 text-[11px] font-tech max-h-52 overflow-auto"
                  >
                    {JSON.stringify(optModel, null, 2)}
                  </pre>
                )}
              </div>

              {/* Assumptions Register */}
              <div className="space-y-2">
                <h3 className="text-xs font-bold text-slate-900 dark:text-slate-100">
                  دفتر ثبت فرضیات و قواعد تطابق اکسل ({formatNumber(ASSUMPTIONS_REGISTER.length)} مورد)
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {ASSUMPTIONS_REGISTER.map((asm) => (
                    <div
                      key={asm.id}
                      className="p-3 rounded-lg bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800 space-y-1"
                    >
                      <div className="text-xs font-bold text-slate-900 dark:text-slate-100">
                        {asm.title}
                      </div>
                      <div className="text-[11px] text-blue-600 dark:text-blue-400 font-tech">
                        {asm.sourceReference}
                      </div>
                      <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
                        {asm.applicationBehavior}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Searchable Source Field Registry */}
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-xs font-bold text-slate-900 dark:text-slate-100">
                    رجیستری کامل ستون‌های منبع (Source Field Registry)
                  </h3>
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="relative w-52">
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="text"
                        value={fieldSearch}
                        onChange={(e) => setFieldSearch(e.target.value)}
                        placeholder="جستجوی ستون یا نام فیلد..."
                        className="w-full h-8 pr-8 pl-2.5 rounded-lg text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                      />
                    </div>
                    <select
                      aria-label="فیلتر نوع معنایی فیلد"
                      value={semanticFilter}
                      onChange={(e) => setSemanticFilter(e.target.value)}
                      className="h-8 px-2 rounded-lg text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                    >
                      <option value="all">همه نقش‌ها</option>
                      {Object.entries(SEMANTIC_LABELS).map(([k, lbl]) => (
                        <option key={k} value={k}>
                          {lbl}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden max-h-72 overflow-y-auto">
                  <table className="w-full text-xs text-right">
                    <thead className="bg-slate-100 dark:bg-slate-900 text-slate-600 dark:text-slate-300 sticky top-0">
                      <tr>
                        <th className="py-2 px-3 font-medium">ستون</th>
                        <th className="py-2 px-3 font-medium">نام فارسی فیلد</th>
                        <th className="py-2 px-3 font-medium">گروه</th>
                        <th className="py-2 px-3 font-medium">نقش</th>
                        <th className="py-2 px-3 font-medium">موجودیت / فرمول</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                      {filteredFields.map((f) => (
                        <tr key={f.id}>
                          <td className="py-2 px-3 font-tech font-semibold">{f.excelColumn}</td>
                          <td className="py-2 px-3 font-medium">{f.persianLabel}</td>
                          <td className="py-2 px-3 text-slate-500 dark:text-slate-400">
                            {f.parentGroup}
                          </td>
                          <td className="py-2 px-3">
                            {SEMANTIC_LABELS[f.semanticClass] ?? f.semanticClass}
                          </td>
                          <td className="py-2 px-3 text-[11px] font-tech text-slate-500 dark:text-slate-400">
                            {f.entity}
                            {f.excelFormula ? ` · ${f.excelFormula}` : ''}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
