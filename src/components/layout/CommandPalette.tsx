import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  BarChart3,
  CalendarRange,
  ClipboardList,
  Database,
  FolderCog,
  Layers,
  Search,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';

export const CommandPalette: React.FC = () => {
  const {
    isCommandPaletteOpen,
    setCommandPaletteOpen,
    setActiveWorkspace,
    setWorkspaceSubTab,
    db,
    setActiveScenarioId,
    setDataModalOpen,
  } = useApp();

  const [query, setQuery] = useState('');

  const items = useMemo(() => {
    const baseCommands = [
      {
        id: 'nav-master-products',
        group: 'فضاهای کاری',
        title: 'اطلاعات پایه: مدیریت محصولات و BOM',
        action: () => {
          setActiveWorkspace('master-data');
          setWorkspaceSubTab('master-data', 'products');
        },
        icon: Database,
      },
      {
        id: 'nav-master-opc',
        group: 'فضاهای کاری',
        title: 'اطلاعات پایه: منابع، کارگاه‌ها و مسیر تولید OPC',
        action: () => {
          setActiveWorkspace('master-data');
          setWorkspaceSubTab('master-data', 'resources');
        },
        icon: Database,
      },
      {
        id: 'nav-planning-matrix',
        group: 'فضاهای کاری',
        title: 'استودیو برنامه‌ریزی: ماتریس جامع طرح کل (MP)',
        action: () => {
          setActiveWorkspace('planning');
          setWorkspaceSubTab('planning', 'matrix');
        },
        icon: Layers,
      },
      {
        id: 'nav-planning-scenarios',
        group: 'فضاهای کاری',
        title: 'استودیو برنامه‌ریزی: مقایسه سناریوها',
        action: () => {
          setActiveWorkspace('planning');
          setWorkspaceSubTab('planning', 'scenarios');
        },
        icon: Layers,
      },
      {
        id: 'nav-planning-weekly',
        group: 'فضاهای کاری',
        title: 'استودیو برنامه‌ریزی: تخصیص هفتگی و ظرفیت (CR)',
        action: () => {
          setActiveWorkspace('planning');
          setWorkspaceSubTab('planning', 'weekly');
        },
        icon: Layers,
      },
      {
        id: 'nav-gantt',
        group: 'فضاهای کاری',
        title: 'زمان‌بندی و گانت تعاملی تولید',
        action: () => setActiveWorkspace('gantt'),
        icon: CalendarRange,
      },
      {
        id: 'nav-ops-board',
        group: 'فضاهای کاری',
        title: 'عملیات جاری: تابلوی سفارشات و ثبت تولید',
        action: () => setActiveWorkspace('operations'),
        icon: ClipboardList,
      },
      {
        id: 'nav-dashboards',
        group: 'فضاهای کاری',
        title: 'داشبوردهای عملکرد',
        action: () => setActiveWorkspace('dashboards'),
        icon: BarChart3,
      },
      {
        id: 'open-data-mgmt',
        group: 'ابزارهای سیستم',
        title: 'مدیریت داده، پشتیبان‌گیری JSON/CSV و تحلیل اکسل',
        action: () => setDataModalOpen(true),
        icon: FolderCog,
      },
    ];

    const scenarioCmds = db.scenarios.map((sc) => ({
      id: `sc-${sc.id}`,
      group: 'تغییر سناریو',
      title: `فعال‌سازی ${sc.name}`,
      action: () => setActiveScenarioId(sc.id),
      icon: Layers,
    }));

    const productCmds = db.products.slice(0, 20).map((p) => ({
      id: `prod-${p.id}`,
      group: 'محصولات',
      title: `${p.name} (${p.group} · ${p.productType})`,
      action: () => {
        setActiveWorkspace('master-data');
        setWorkspaceSubTab('master-data', 'products');
      },
      icon: Database,
    }));

    const all = [...baseCommands, ...scenarioCmds, ...productCmds];
    const q = query.trim().toLowerCase();
    if (!q) return all.slice(0, 12);
    return all.filter((i) => i.title.toLowerCase().includes(q)).slice(0, 15);
  }, [
    query,
    db.scenarios,
    db.products,
    setActiveWorkspace,
    setWorkspaceSubTab,
    setActiveScenarioId,
    setDataModalOpen,
  ]);

  if (!isCommandPaletteOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="پالت فرمان و جستجوی سریع"
      className="fixed inset-0 z-50 flex items-start justify-center pt-16 px-4"
    >
      <div
        className="fixed inset-0 bg-slate-950/60"
        onClick={() => setCommandPaletteOpen(false)}
      />
      <div className="relative z-10 w-full max-w-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-700 rounded-xl shadow-2xl overflow-hidden">
        <div className="flex items-center gap-3 px-4 py-3 border-b border-slate-200 dark:border-slate-800">
          <Search className="w-4 h-4 text-slate-400 shrink-0" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="جستجوی صفحه، محصول، سناریو یا ابزار..."
            className="flex-1 bg-transparent text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none"
          />
          <button
            type="button"
            aria-label="بستن جستجو"
            onClick={() => setCommandPaletteOpen(false)}
            className="p-1.5 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-80 overflow-y-auto p-2 space-y-1">
          {items.length === 0 ? (
            <div className="py-8 text-center text-xs text-slate-500">
              موردی مطابق عبارت جستجو یافت نشد.
            </div>
          ) : (
            items.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    item.action();
                    setCommandPaletteOpen(false);
                    setQuery('');
                  }}
                  className="w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-lg text-right hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <Icon className="w-4 h-4 text-slate-400 shrink-0" />
                    <div className="min-w-0">
                      <div className="text-xs font-medium text-slate-800 dark:text-slate-200 truncate">
                        {item.title}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        {item.group}
                      </div>
                    </div>
                  </div>
                  <ArrowLeft className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
