import React, { useState } from 'react';
import {
  BarChart3,
  CalendarRange,
  ClipboardList,
  Database,
  Factory,
  FolderCog,
  Layers,
  Menu,
  Moon,
  Search,
  Sun,
  Undo2,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import type { WorkspaceId } from '../../types/manufacturing';
import { FormulaInspectorDrawer } from './FormulaInspectorDrawer';
import { CommandPalette } from './CommandPalette';
import { DataManagementModal } from '../data-mgmt/DataManagementModal';

interface NavItem {
  id: WorkspaceId;
  label: string;
  subtitle: string;
  icon: React.FC<{ className?: string }>;
}

const NAV_ITEMS: NavItem[] = [
  {
    id: 'master-data',
    label: 'اطلاعات پایه و OPC',
    subtitle: 'محصولات، BOM و مسیر تولید',
    icon: Database,
  },
  {
    id: 'planning',
    label: 'استودیو برنامه‌ریزی',
    subtitle: 'طرح کل، سناریو و MRP/CR',
    icon: Layers,
  },
  {
    id: 'gantt',
    label: 'زمان‌بندی و گانت',
    subtitle: 'ظرفیت منابع و جدول زمانی',
    icon: CalendarRange,
  },
  {
    id: 'operations',
    label: 'عملیات جاری و PDCA',
    subtitle: 'اجرا، ثبت تولید و اصلاحی',
    icon: ClipboardList,
  },
  {
    id: 'dashboards',
    label: 'داشبوردهای عملکرد',
    subtitle: 'پایش شاخص‌های آتی',
    icon: BarChart3,
  },
];

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    activeWorkspace,
    setActiveWorkspace,
    theme,
    toggleTheme,
    db,
    activeScenarioId,
    setActiveScenarioId,
    canUndo,
    undo,
    setCommandPaletteOpen,
    setDataModalOpen,
    toasts,
    dismissToast,
  } = useApp();

  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const activeNav = NAV_ITEMS.find((n) => n.id === activeWorkspace) || NAV_ITEMS[1];
  const activeScenario = db.scenarios.find((s) => s.id === activeScenarioId);
  const activePeriod = db.periods[0];

  const handleSelectWorkspace = (id: WorkspaceId) => {
    setActiveWorkspace(id);
    setMobileNavOpen(false);
  };

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-[#0B1120] text-slate-900 dark:text-slate-100">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:shrink-0 border-l border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827]">
        <div className="h-14 px-5 flex items-center gap-3 border-b border-slate-200 dark:border-slate-800">
          <div className="w-8 h-8 rounded-lg bg-blue-600 text-white flex items-center justify-center shrink-0">
            <Factory className="w-4 h-4" />
          </div>
          <span className="font-bold text-sm tracking-tight whitespace-nowrap truncate">
            برنامه‌ریزی کلان تولید
          </span>
        </div>

        <nav aria-label="ناوبری اصلی" className="flex-1 p-3 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeWorkspace === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectWorkspace(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-right transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 font-semibold'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70'
                }`}
              >
                <Icon
                  className={`w-4 h-4 shrink-0 ${
                    isActive
                      ? 'text-blue-600 dark:text-blue-400'
                      : 'text-slate-400 dark:text-slate-500'
                  }`}
                />
                <div className="min-w-0 flex-1">
                  <div className="text-sm whitespace-nowrap truncate">{item.label}</div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 whitespace-nowrap truncate">
                    {item.subtitle}
                  </div>
                </div>
              </button>
            );
          })}
        </nav>

        {/* Local Persistence Disclosure & Quick Controls */}
        <div className="p-3 border-t border-slate-200 dark:border-slate-800 space-y-2.5">
          <div className="px-2.5 py-2 rounded-lg bg-slate-100/80 dark:bg-slate-900/80 border border-slate-200/80 dark:border-slate-800 text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed">
            ذخیره‌سازی محلی در مرورگر (IndexedDB) فعال است؛ داده‌ها بین کاربران همگام نمی‌شوند.
          </div>
          <button
            type="button"
            onClick={() => setDataModalOpen(true)}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap"
          >
            <FolderCog className="w-3.5 h-3.5" />
            <span>مدیریت داده، پشتیبان و اکسل</span>
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/60"
            onClick={() => setMobileNavOpen(false)}
          />
          <aside className="relative z-10 w-72 max-w-[85vw] bg-white dark:bg-[#111827] border-l border-slate-200 dark:border-slate-800 flex flex-col">
            <div className="h-14 px-4 flex items-center justify-between border-b border-slate-200 dark:border-slate-800">
              <span className="font-bold text-sm">برنامه‌ریزی کلان تولید</span>
              <button
                type="button"
                aria-label="بستن منو"
                onClick={() => setMobileNavOpen(false)}
                className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <nav className="flex-1 p-3 space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const isActive = activeWorkspace === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectWorkspace(item.id)}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-right ${
                      isActive
                        ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 font-semibold'
                        : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="text-sm">{item.label}</span>
                  </button>
                );
              })}
            </nav>
            <div className="p-3 border-t border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() => {
                  setMobileNavOpen(false);
                  setDataModalOpen(true);
                }}
                className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700"
              >
                <FolderCog className="w-3.5 h-3.5" />
                <span>مدیریت داده و پشتیبان</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar */}
        <header className="h-14 px-4 lg:px-6 flex items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] sticky top-0 z-30">
          {/* Zone 1: Mobile Menu + Breadcrumb */}
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              aria-label="باز کردن منوی ناوبری"
              onClick={() => setMobileNavOpen(true)}
              className="lg:hidden p-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="flex items-center gap-2 text-xs sm:text-sm min-w-0">
              <span className="text-slate-500 dark:text-slate-400 hidden sm:inline whitespace-nowrap">
                Master Plan
              </span>
              <span className="text-slate-400 hidden sm:inline">/</span>
              <span className="font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap truncate">
                {activeNav.label}
              </span>
              <span className="text-slate-400 hidden md:inline">·</span>
              <span className="text-xs text-slate-500 dark:text-slate-400 hidden md:inline whitespace-nowrap truncate">
                {activePeriod?.name}
              </span>
            </div>
          </div>

          {/* Zone 2: Scenario Selector + Quick Search */}
          <div className="flex items-center gap-2 shrink-0">
            <label htmlFor="header-scenario-select" className="sr-only">
              انتخاب سناریوی فعال
            </label>
            <select
              id="header-scenario-select"
              aria-label="انتخاب سناریوی فعال"
              value={activeScenarioId}
              onChange={(e) => setActiveScenarioId(e.target.value)}
              className="hidden sm:block h-9 px-2.5 rounded-lg text-xs font-medium bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              {db.scenarios.map((sc) => (
                <option key={sc.id} value={sc.id}>
                  {sc.name}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => setCommandPaletteOpen(true)}
              aria-label="جستجوی سریع و فرمان‌ها"
              className="h-9 px-3 flex items-center gap-2 rounded-lg text-xs text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-200/70 dark:hover:bg-slate-700 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Search className="w-3.5 h-3.5" />
              <span className="hidden md:inline">جستجو و فرمان</span>
              <kbd className="hidden xl:inline font-tech text-[10px] px-1.5 py-0.5 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
                Ctrl+K
              </kbd>
            </button>

            {canUndo && (
              <button
                type="button"
                onClick={undo}
                aria-label="بازگردانی آخرین تغییر"
                title="بازگردانی آخرین تغییر"
                className="h-9 px-2.5 flex items-center gap-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Undo2 className="w-3.5 h-3.5" />
                <span className="hidden md:inline">بازگردانی</span>
              </button>
            )}

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'تغییر به حالت روشن' : 'تغییر به حالت تیره'}
              title={theme === 'dark' ? 'حالت روشن' : 'حالت تیره'}
              className="h-9 w-9 flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
            >
              {theme === 'dark' ? (
                <Sun className="w-4 h-4 text-amber-400" />
              ) : (
                <Moon className="w-4 h-4 text-slate-700" />
              )}
            </button>
          </div>
        </header>

        {/* Active Scenario Strip on Mobile */}
        <div className="sm:hidden px-4 py-2 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] flex items-center justify-between gap-2 text-xs">
          <span className="text-slate-500 dark:text-slate-400">سناریو:</span>
          <span className="font-medium truncate">{activeScenario?.name}</span>
        </div>

        {/* Workspace Viewport */}
        <main className="flex-1 min-w-0 p-4 lg:p-6">{children}</main>
      </div>

      {/* Contextual Overlays */}
      <FormulaInspectorDrawer />
      <CommandPalette />
      <DataManagementModal />

      {/* Toast Stack */}
      {toasts.length > 0 && (
        <div
          aria-live="polite"
          className="fixed bottom-4 left-4 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none"
        >
          {toasts.map((toast) => (
            <div
              key={toast.id}
              className={`pointer-events-auto flex items-center justify-between gap-3 px-4 py-3 rounded-lg border text-xs font-medium shadow-lg ${
                toast.type === 'error'
                  ? 'bg-red-950/95 border-red-800 text-red-100'
                  : toast.type === 'warning'
                  ? 'bg-amber-950/95 border-amber-800 text-amber-100'
                  : 'bg-slate-900/95 border-slate-700 text-slate-100'
              }`}
            >
              <span>{toast.text}</span>
              <button
                type="button"
                aria-label="بستن پیام"
                onClick={() => dismissToast(toast.id)}
                className="p-1 rounded hover:bg-white/10"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
