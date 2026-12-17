import React from 'react';
import { Layers, Wrench } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { ProductMasterView } from './ProductMasterView';
import { ResourceOpcView } from './ResourceOpcView';

export const MasterDataWorkspace: React.FC = () => {
  const { activeSubTab, setWorkspaceSubTab } = useApp();
  const currentTab = activeSubTab['master-data'] || 'products';

  return (
    <div className="space-y-5">
      {/* Workspace Header & Segmented Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h1 className="text-lg font-bold text-slate-900 dark:text-slate-100">
            مدیریت اطلاعات پایه و مهندسی محصول
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            تعریف ساختار محصول، اجزای بالا/پایین، BOM، منابع داخلی، کارگاه‌های برون‌سپاری و مسیر تولید (OPC)
          </p>
        </div>

        <div className="inline-flex items-center p-1 rounded-lg bg-slate-200/70 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 self-start">
          <button
            type="button"
            onClick={() => setWorkspaceSubTab('master-data', 'products')}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
              currentTab === 'products'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>محصولات و BOM</span>
          </button>
          <button
            type="button"
            onClick={() => setWorkspaceSubTab('master-data', 'resources')}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
              currentTab === 'resources'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Wrench className="w-3.5 h-3.5" />
            <span>منابع، کارگاه‌ها و OPC</span>
          </button>
        </div>
      </div>

      {currentTab === 'products' ? <ProductMasterView /> : <ResourceOpcView />}
    </div>
  );
};
