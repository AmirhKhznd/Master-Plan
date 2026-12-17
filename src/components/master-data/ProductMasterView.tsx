import React, { useEffect, useMemo, useState } from 'react';
import {
  Archive,
  Copy,
  Eye,
  Info,
  Plus,
  Save,
  Search,
  Trash2,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import type {
  BOMItem,
  Product,
  ProductComponent,
  ProductGroup,
  ProductType,
} from '../../types/manufacturing';
import { calculateProductionQuantity } from '../../engine/productionQuantityEngine';
import { calculateFabricRequirements } from '../../engine/fabricRequirementsEngine';
import { calculateAccessoryRequirements } from '../../engine/accessoryRequirementsEngine';
import { formatCurrencyToman, formatNumber } from '../../utils/formatters';

export const ProductMasterView: React.FC = () => {
  const {
    db,
    upsertProductBundle,
    toggleArchiveProduct,
    openFormulaInspector,
    pushToast,
  } = useApp();

  const [search, setSearch] = useState('');
  const [groupFilter, setGroupFilter] = useState<'all' | ProductGroup>('all');
  const [typeFilter, setTypeFilter] = useState<'all' | ProductType>('all');
  const [showArchived, setShowArchived] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return db.products
      .filter((p) => (showArchived ? true : !p.archived))
      .filter((p) => (groupFilter === 'all' ? true : p.group === groupFilter))
      .filter((p) => (typeFilter === 'all' ? true : p.productType === typeFilter))
      .filter((p) => (!q ? true : p.name.toLowerCase().includes(q)))
      .sort((a, b) => a.rowIndex - b.rowIndex);
  }, [db.products, search, groupFilter, typeFilter, showArchived]);

  const [activeProductId, setActiveProductId] = useState<string>(
    db.products[0]?.id || ''
  );

  // Draft editing state
  const [draftProduct, setDraftProduct] = useState<Product | null>(null);
  const [draftComponents, setDraftComponents] = useState<ProductComponent[]>([]);
  const [draftBom, setDraftBom] = useState<BOMItem[]>([]);
  const [activeComponentId, setActiveComponentId] = useState<string>('');
  const [isDirty, setIsDirty] = useState(false);

  // Sync draft when active product changes
  useEffect(() => {
    const prod = db.products.find((p) => p.id === activeProductId);
    if (!prod) return;
    const comps = db.components.filter((c) => c.productId === prod.id);
    const boms = db.bomItems.filter((b) => b.productId === prod.id);
    setDraftProduct({ ...prod });
    setDraftComponents(comps.map((c) => ({ ...c })));
    setDraftBom(boms.map((b) => ({ ...b })));
    setActiveComponentId(comps[0]?.id || '');
    setIsDirty(false);
  }, [activeProductId, db.products, db.components, db.bomItems]);

  const activeComponent =
    draftComponents.find((c) => c.id === activeComponentId) || draftComponents[0];

  const activePlanItem = useMemo(() => {
    if (!draftProduct || !activeComponent) return null;
    return db.planItems.find(
      (pi) =>
        pi.scenarioId === db.preferences.activeScenarioId &&
        pi.productId === draftProduct.id &&
        pi.componentId === activeComponent.id
    );
  }, [db.planItems, db.preferences.activeScenarioId, draftProduct, activeComponent]);

  // Live preview calculation
  const preview = useMemo(() => {
    if (!draftProduct || !activeComponent) return null;
    const packs = activePlanItem?.plannedPacks ?? 50;
    const qty = calculateProductionQuantity({
      product: draftProduct,
      component: activeComponent,
      plannedPacks: packs,
    });
    const fabric = calculateFabricRequirements({
      component: activeComponent,
      componentTargetPieces: qty.componentTargetPieces,
      piecesPerPack: qty.piecesPerPack,
    });
    const compBom = draftBom.filter((b) => b.componentId === activeComponent.id);
    const acc = calculateAccessoryRequirements({
      bomItems: compBom,
      plannedProductPieces: qty.plannedProductPieces,
      applyWasteAllowance: db.preferences.applyWasteAllowance,
    });
    return { packs, qty, fabric, acc };
  }, [draftProduct, activeComponent, activePlanItem, draftBom, db.preferences.applyWasteAllowance]);

  const handleCreateNewProduct = () => {
    const nextIdx = Math.max(0, ...db.products.map((p) => p.rowIndex)) + 1;
    const newId = `prod-custom-${Date.now()}`;
    const newCompId = `comp-custom-${Date.now()}`;
    const newProd: Product = {
      id: newId,
      rowIndex: nextIdx,
      group: 'پسرانه',
      subGroup: '',
      name: `مدل جدید ${nextIdx}`,
      productType: 'تک',
      piecesPerProduct: 1,
      modelCount: 1,
      sizeCount: 4,
      sizeNames: ['سایز ۱', 'سایز ۲', 'سایز ۳', 'سایز ۴'],
      colorCount: 4,
      colorNames: ['رنگ ۱', 'رنگ ۲', 'رنگ ۳', 'رنگ ۴'],
      hasSplitPattern: false,
      archived: false,
    };
    const newComp: ProductComponent = {
      id: newCompId,
      productId: newId,
      name: 'قطعه اصلی',
      position: 'single',
      fabricType: 'دورس دونخ',
      purchaseUnit: 'کیلو',
      fabricWidthM: 1.1,
      rollWeightKg: 19,
      rollLengthM: 36,
      patternLengthM: 3.2,
      piecesPerMarker: 4,
      layerMode: 2,
      manualPiecesPerRoll: null,
      fabricUnitPrice: 1750000,
      procurementMode: 'buy_ready',
    };
    upsertProductBundle(newProd, [newComp], []);
    setActiveProductId(newId);
  };

  const handleDuplicateProduct = () => {
    if (!draftProduct) return;
    const nextIdx = Math.max(0, ...db.products.map((p) => p.rowIndex)) + 1;
    const newProdId = `prod-dup-${Date.now()}`;
    const compMap = new Map<string, string>();
    const newComps = draftComponents.map((c, idx) => {
      const nid = `comp-dup-${Date.now()}-${idx}`;
      compMap.set(c.id, nid);
      return { ...c, id: nid, productId: newProdId };
    });
    const newBoms = draftBom.map((b, idx) => ({
      ...b,
      id: `bom-dup-${Date.now()}-${idx}`,
      productId: newProdId,
      componentId: compMap.get(b.componentId) || newComps[0]?.id || '',
    }));
    const dupProd: Product = {
      ...draftProduct,
      id: newProdId,
      rowIndex: nextIdx,
      name: `${draftProduct.name} (کپی)`,
      archived: false,
    };
    upsertProductBundle(dupProd, newComps, newBoms);
    setActiveProductId(newProdId);
  };

  const handleAddBomRow = () => {
    if (!draftProduct || !activeComponent) return;
    const defaultMat = db.materials.find((m) => m.category !== 'fabric') || db.materials[0];
    const newItem: BOMItem = {
      id: `bom-${Date.now()}`,
      productId: draftProduct.id,
      componentId: activeComponent.id,
      materialId: defaultMat.id,
      materialName: defaultMat.name,
      category: defaultMat.category,
      unit: defaultMat.unit,
      consumptionPerPiece: 1,
      wasteAllowancePercent: 0,
    };
    setDraftBom((prev) => [...prev, newItem]);
    setIsDirty(true);
  };

  const handleSaveChanges = () => {
    if (!draftProduct) return;
    if (!draftProduct.name.trim()) {
      pushToast('error', 'نام مدل محصول نمی‌تواند خالی باشد.');
      return;
    }
    upsertProductBundle(draftProduct, draftComponents, draftBom);
    setIsDirty(false);
  };

  const handleBulkArchive = () => {
    selectedIds.forEach((id) => toggleArchiveProduct(id));
    setSelectedIds([]);
  };

  const toggleSelectId = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const updateActiveComponent = (patch: Partial<ProductComponent>) => {
    if (!activeComponent) return;
    setDraftComponents((prev) =>
      prev.map((c) => (c.id === activeComponent.id ? { ...c, ...patch } : c))
    );
    setIsDirty(true);
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
      {/* Left/Start Pane: Product Directory & Hierarchy */}
      <section className="xl:col-span-3 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="p-3.5 border-b border-slate-200 dark:border-slate-800 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-xs font-bold text-slate-900 dark:text-slate-100">
              فهرست محصولات ({formatNumber(filteredProducts.length)})
            </h2>
            <button
              type="button"
              onClick={handleCreateNewProduct}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-blue-600 hover:bg-blue-700 text-white transition-colors cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>محصول جدید</span>
            </button>
          </div>

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="جستجوی نام مدل..."
              aria-label="جستجوی نام مدل محصول"
              className="w-full h-8 pr-8 pl-3 rounded-lg text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <select
              aria-label="فیلتر گروه محصول"
              value={groupFilter}
              onChange={(e) => setGroupFilter(e.target.value as 'all' | ProductGroup)}
              className="h-8 px-2 rounded-lg text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
            >
              <option value="all">همه گروه‌ها</option>
              <option value="پسرانه">پسرانه</option>
              <option value="دخترانه">دخترانه</option>
              <option value="اسپورت">اسپورت</option>
              <option value="آزاد">آزاد</option>
            </select>
            <select
              aria-label="فیلتر نوع مدل"
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value as 'all' | ProductType)}
              className="h-8 px-2 rounded-lg text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
            >
              <option value="all">تک و ست</option>
              <option value="تک">تک</option>
              <option value="ست">ست دو تکه</option>
            </select>
          </div>

          <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 pt-1">
            <label className="inline-flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={showArchived}
                onChange={(e) => setShowArchived(e.target.checked)}
                className="rounded border-slate-300"
              />
              <span>نمایش بایگانی‌شده‌ها</span>
            </label>
            {selectedIds.length > 0 && (
              <button
                type="button"
                onClick={handleBulkArchive}
                className="text-amber-600 dark:text-amber-400 hover:underline cursor-pointer"
              >
                بایگانی ({selectedIds.length})
              </button>
            )}
          </div>
        </div>

        <div className="max-h-[560px] overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/80">
          {filteredProducts.map((prod) => {
            const comps = db.components.filter((c) => c.productId === prod.id);
            const isSelected = prod.id === activeProductId;
            return (
              <div
                key={prod.id}
                className={`px-3.5 py-2.5 transition-colors ${
                  isSelected
                    ? 'bg-blue-50/80 dark:bg-blue-950/40'
                    : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                }`}
              >
                <div className="flex items-start gap-2">
                  <input
                    type="checkbox"
                    aria-label={`انتخاب ${prod.name}`}
                    checked={selectedIds.includes(prod.id)}
                    onChange={() => toggleSelectId(prod.id)}
                    className="mt-1 rounded border-slate-300"
                  />
                  <button
                    type="button"
                    onClick={() => setActiveProductId(prod.id)}
                    className="flex-1 text-right cursor-pointer min-w-0"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`text-xs font-semibold truncate ${
                          prod.archived
                            ? 'line-through text-slate-400'
                            : 'text-slate-900 dark:text-slate-100'
                        }`}
                      >
                        {prod.name}
                      </span>
                      <span className="font-tech text-[10px] text-slate-400 shrink-0">
                        #{prod.rowIndex}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 flex items-center gap-1.5">
                      <span>{prod.group}</span>
                      <span>·</span>
                      <span>{prod.productType}</span>
                      <span>·</span>
                      <span>{comps.length} جزء</span>
                    </div>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Center Pane: Specification & Interactive BOM Editor */}
      <section className="xl:col-span-6 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-5">
        {draftProduct && activeComponent ? (
          <>
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                    {draftProduct.name}
                  </h2>
                  {isDirty && (
                    <span className="text-[11px] font-medium text-amber-600 dark:text-amber-400">
                      · تغییرات ذخیره نشده
                    </span>
                  )}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  ردیف مرجع {draftProduct.sourceRow ?? 'جدید'} · {draftProduct.group} ·{' '}
                  {draftProduct.productType} ({formatNumber(draftProduct.piecesPerProduct)} تکه)
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleDuplicateProduct}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>تکثیر</span>
                </button>
                <button
                  type="button"
                  onClick={() => toggleArchiveProduct(draftProduct.id)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
                >
                  <Archive className="w-3.5 h-3.5" />
                  <span>{draftProduct.archived ? 'بازیابی' : 'بایگانی'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleSaveChanges}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white cursor-pointer whitespace-nowrap"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>ذخیره تغییرات</span>
                </button>
              </div>
            </div>

            {/* Product-Level Specifications */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                  نام مدل محصول (ستون E)
                </label>
                <input
                  type="text"
                  value={draftProduct.name}
                  onChange={(e) => {
                    setDraftProduct({ ...draftProduct, name: e.target.value });
                    setIsDirty(true);
                  }}
                  className="w-full h-9 px-3 rounded-lg text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                  گروه محصول (ستون C)
                </label>
                <select
                  value={draftProduct.group}
                  onChange={(e) => {
                    setDraftProduct({
                      ...draftProduct,
                      group: e.target.value as ProductGroup,
                    });
                    setIsDirty(true);
                  }}
                  className="w-full h-9 px-2.5 rounded-lg text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                >
                  <option value="پسرانه">پسرانه</option>
                  <option value="دخترانه">دخترانه</option>
                  <option value="اسپورت">اسپورت</option>
                  <option value="آزاد">آزاد</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                  تعداد قطعات محصول (H)
                </label>
                <input
                  type="number"
                  min={1}
                  value={draftProduct.piecesPerProduct}
                  onChange={(e) => {
                    const val = Math.max(1, Number(e.target.value) || 1);
                    setDraftProduct({
                      ...draftProduct,
                      piecesPerProduct: val,
                      productType: val > 1 ? 'ست' : 'تک',
                    });
                    setIsDirty(true);
                  }}
                  className="w-full h-9 px-3 rounded-lg text-xs font-tech tabular-nums bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                  تعداد سایز مطلوب (J)
                </label>
                <input
                  type="number"
                  min={1}
                  value={draftProduct.sizeCount}
                  onChange={(e) => {
                    setDraftProduct({
                      ...draftProduct,
                      sizeCount: Math.max(1, Number(e.target.value) || 1),
                    });
                    setIsDirty(true);
                  }}
                  className="w-full h-9 px-3 rounded-lg text-xs font-tech tabular-nums bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                  تعداد رنگ مطلوب (L)
                </label>
                <input
                  type="number"
                  min={1}
                  value={draftProduct.colorCount}
                  onChange={(e) => {
                    setDraftProduct({
                      ...draftProduct,
                      colorCount: Math.max(1, Number(e.target.value) || 1),
                    });
                    setIsDirty(true);
                  }}
                  className="w-full h-9 px-3 rounded-lg text-xs font-tech tabular-nums bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                />
              </div>
            </div>

            {/* Component Tabs (Upper/Lower Split Pattern) */}
            <div className="space-y-3 pt-2 border-t border-slate-200 dark:border-slate-800">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-bold text-slate-800 dark:text-slate-200">
                  اجزا و الگوی پارچه (بالا/پایین)
                </h3>
                <div className="flex items-center gap-1.5">
                  {draftComponents.map((comp) => (
                    <button
                      key={comp.id}
                      type="button"
                      onClick={() => setActiveComponentId(comp.id)}
                      className={`px-3 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                        comp.id === activeComponent.id
                          ? 'bg-slate-900 dark:bg-blue-600 text-white'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {comp.name}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="col-span-2">
                  <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                    نوع پارچه (ستون W)
                  </label>
                  <input
                    type="text"
                    value={activeComponent.fabricType}
                    onChange={(e) =>
                      updateActiveComponent({ fabricType: e.target.value })
                    }
                    className="w-full h-9 px-3 rounded-lg text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                    واحد خرید (X)
                  </label>
                  <select
                    value={activeComponent.purchaseUnit}
                    onChange={(e) =>
                      updateActiveComponent({
                        purchaseUnit: e.target.value as 'کیلو' | 'متری',
                      })
                    }
                    className="w-full h-9 px-2 rounded-lg text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                  >
                    <option value="کیلو">کیلو</option>
                    <option value="متری">متری</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                    قیمت واحد (AL)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step={10000}
                    value={activeComponent.fabricUnitPrice}
                    onChange={(e) =>
                      updateActiveComponent({
                        fabricUnitPrice: Math.max(0, Number(e.target.value) || 0),
                      })
                    }
                    className="w-full h-9 px-3 rounded-lg text-xs font-tech tabular-nums bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                    وزن طاقه کیلو (Z)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step={0.5}
                    value={activeComponent.rollWeightKg ?? ''}
                    onChange={(e) =>
                      updateActiveComponent({
                        rollWeightKg: e.target.value === '' ? null : Number(e.target.value),
                      })
                    }
                    className="w-full h-9 px-3 rounded-lg text-xs font-tech tabular-nums bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                    متراژ طاقه متر (AA)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step={1}
                    value={activeComponent.rollLengthM ?? ''}
                    onChange={(e) =>
                      updateActiveComponent({
                        rollLengthM: e.target.value === '' ? null : Number(e.target.value),
                      })
                    }
                    className="w-full h-9 px-3 rounded-lg text-xs font-tech tabular-nums bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                    قد الگو متر (AB)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step={0.01}
                    value={activeComponent.patternLengthM ?? ''}
                    onChange={(e) =>
                      updateActiveComponent({
                        patternLengthM:
                          e.target.value === '' ? null : Number(e.target.value),
                      })
                    }
                    className="w-full h-9 px-3 rounded-lg text-xs font-tech tabular-nums bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                    قطعه در پلات (AD)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={activeComponent.piecesPerMarker ?? ''}
                    onChange={(e) =>
                      updateActiveComponent({
                        piecesPerMarker:
                          e.target.value === '' ? null : Number(e.target.value),
                      })
                    }
                    className="w-full h-9 px-3 rounded-lg text-xs font-tech tabular-nums bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                    تک لا / دو لا (AE)
                  </label>
                  <select
                    value={activeComponent.layerMode}
                    onChange={(e) =>
                      updateActiveComponent({
                        layerMode: Number(e.target.value) === 2 ? 2 : 1,
                      })
                    }
                    className="w-full h-9 px-2 rounded-lg text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                  >
                    <option value={1}>۱ (تک لا)</option>
                    <option value={2}>۲ (دو لا)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                    قطعه طاقه دستی (AG)
                  </label>
                  <input
                    type="number"
                    min={0}
                    placeholder="خودکار"
                    value={activeComponent.manualPiecesPerRoll ?? ''}
                    onChange={(e) =>
                      updateActiveComponent({
                        manualPiecesPerRoll:
                          e.target.value === '' ? null : Number(e.target.value),
                      })
                    }
                    className="w-full h-9 px-3 rounded-lg text-xs font-tech tabular-nums bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                  />
                </div>
              </div>
            </div>

            {/* Interactive BOM Editor */}
            <div className="space-y-3 pt-3 border-t border-slate-200 dark:border-slate-800">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-xs font-bold text-slate-800 dark:text-slate-200">
                    ساختار مواد و ملزومات (BOM) — {activeComponent.name}
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    درصد پرت اختیاری (پیش‌فرض ۰٪) جدا از مصرف مرجع اکسل محاسبه می‌شود.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleAddBomRow}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>افزودن قلم BOM</span>
                </button>
              </div>

              <div className="border border-slate-200 dark:border-slate-800 rounded-lg overflow-x-auto">
                <table className="w-full text-xs">
                  <thead className="bg-slate-50 dark:bg-slate-900/80 text-slate-500 dark:text-slate-400">
                    <tr>
                      <th className="px-3 py-2 text-right font-medium">قلم ماده / ملزومات</th>
                      <th className="px-3 py-2 text-right font-medium">واحد</th>
                      <th className="px-3 py-2 text-right font-medium">مصرف هر قطعه</th>
                      <th className="px-3 py-2 text-right font-medium">پرت اختیاری (٪)</th>
                      <th className="px-3 py-2 text-center font-medium">حذف</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {draftBom.filter((b) => b.componentId === activeComponent.id).length ===
                    0 ? (
                      <tr>
                        <td
                          colSpan={5}
                          className="px-3 py-6 text-center text-slate-500 dark:text-slate-400"
                        >
                          برای این جزء هنوز قلم ملزومات اختصاصی ثبت نشده است (نیاز پارچه از مشخصات طاقه بالا محاسبه می‌شود).
                        </td>
                      </tr>
                    ) : (
                      draftBom
                        .filter((b) => b.componentId === activeComponent.id)
                        .map((item) => (
                          <tr key={item.id}>
                            <td className="px-3 py-2">
                              <select
                                aria-label="انتخاب ماده"
                                value={item.materialId}
                                onChange={(e) => {
                                  const mat = db.materials.find(
                                    (m) => m.id === e.target.value
                                  );
                                  if (!mat) return;
                                  setDraftBom((prev) =>
                                    prev.map((b) =>
                                      b.id === item.id
                                        ? {
                                            ...b,
                                            materialId: mat.id,
                                            materialName: mat.name,
                                            category: mat.category,
                                            unit: mat.unit,
                                          }
                                        : b
                                    )
                                  );
                                  setIsDirty(true);
                                }}
                                className="h-8 px-2 rounded bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs"
                              >
                                {db.materials
                                  .filter((m) => m.category !== 'fabric')
                                  .map((m) => (
                                    <option key={m.id} value={m.id}>
                                      {m.name}
                                    </option>
                                  ))}
                              </select>
                            </td>
                            <td className="px-3 py-2 text-slate-500">{item.unit}</td>
                            <td className="px-3 py-2">
                              <input
                                type="number"
                                min={0}
                                step={0.1}
                                value={item.consumptionPerPiece}
                                onChange={(e) => {
                                  const val = Math.max(0, Number(e.target.value) || 0);
                                  setDraftBom((prev) =>
                                    prev.map((b) =>
                                      b.id === item.id
                                        ? {
                                            ...b,
                                            consumptionPerPiece: val,
                                            stitchLineCount: undefined,
                                            threadPerLine: undefined,
                                          }
                                        : b
                                    )
                                  );
                                  setIsDirty(true);
                                }}
                                className="w-24 h-8 px-2 rounded font-tech tabular-nums bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                              />
                            </td>
                            <td className="px-3 py-2">
                              <input
                                type="number"
                                min={0}
                                max={100}
                                value={item.wasteAllowancePercent}
                                onChange={(e) => {
                                  const val = Math.min(
                                    100,
                                    Math.max(0, Number(e.target.value) || 0)
                                  );
                                  setDraftBom((prev) =>
                                    prev.map((b) =>
                                      b.id === item.id
                                        ? { ...b, wasteAllowancePercent: val }
                                        : b
                                    )
                                  );
                                  setIsDirty(true);
                                }}
                                className="w-20 h-8 px-2 rounded font-tech tabular-nums bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                              />
                            </td>
                            <td className="px-3 py-2 text-center">
                              <button
                                type="button"
                                aria-label={`حذف ${item.materialName}`}
                                onClick={() => {
                                  setDraftBom((prev) =>
                                    prev.filter((b) => b.id !== item.id)
                                  );
                                  setIsDirty(true);
                                }}
                                className="p-1.5 rounded text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </td>
                          </tr>
                        ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        ) : (
          <div className="py-12 text-center text-xs text-slate-500">
            یک محصول را از ستون سمت راست انتخاب کنید.
          </div>
        )}
      </section>

      {/* Right/End Pane: Live Calculation Preview & Validation */}
      <section className="xl:col-span-3 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-4">
        <div className="pb-3 border-b border-slate-200 dark:border-slate-800">
          <h3 className="text-xs font-bold text-slate-900 dark:text-slate-100">
            پیش‌نمایش زنده محاسبات جزء
          </h3>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
            بر مبنای {formatNumber(preview?.packs ?? 0)} پک در سناریوی فعال
          </p>
        </div>

        {preview && draftProduct && activeComponent && (
          <div className="space-y-2.5 text-xs">
            <div className="flex items-center justify-between py-1.5 border-b border-slate-100 dark:border-slate-800/70">
              <span className="text-slate-500 dark:text-slate-400">تیراژ هدف جزء</span>
              <span className="font-tech font-semibold tabular-nums">
                {formatNumber(preview.qty.componentTargetPieces)} قطعه
              </span>
            </div>

            <div className="flex items-center justify-between py-1.5 border-b border-slate-100 dark:border-slate-800/70">
              <span className="text-slate-500 dark:text-slate-400">ظرفیت هر طاقه (AG)</span>
              <button
                type="button"
                onClick={() =>
                  openFormulaInspector({
                    productName: draftProduct.name,
                    componentName: activeComponent.name,
                    trace: preview.fabric.traces.piecesPerRoll,
                  })
                }
                className="inline-flex items-center gap-1 font-tech font-semibold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer tabular-nums"
              >
                <span>{formatNumber(preview.fabric.piecesPerRoll, 2)}</span>
                <Eye className="w-3 h-3" />
              </button>
            </div>

            <div className="flex items-center justify-between py-1.5 border-b border-slate-100 dark:border-slate-800/70">
              <span className="text-slate-500 dark:text-slate-400">طاقه دقیق (AH)</span>
              <span className="font-tech tabular-nums">
                {formatNumber(preview.fabric.requiredRollsExact, 2)} طاقه
              </span>
            </div>

            <div className="flex items-center justify-between py-1.5 border-b border-slate-100 dark:border-slate-800/70">
              <span className="text-slate-500 dark:text-slate-400">طاقه گردشده (INT+1)</span>
              <button
                type="button"
                onClick={() =>
                  openFormulaInspector({
                    productName: draftProduct.name,
                    componentName: activeComponent.name,
                    trace: preview.fabric.traces.rollsRounded,
                  })
                }
                className="inline-flex items-center gap-1 font-tech font-semibold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer tabular-nums"
              >
                <span>{formatNumber(preview.fabric.requiredRollsRounded)} طاقه</span>
                <Eye className="w-3 h-3" />
              </button>
            </div>

            <div className="flex items-center justify-between py-1.5 border-b border-slate-100 dark:border-slate-800/70">
              <span className="text-slate-500 dark:text-slate-400">تیراژ واقعی (AJ)</span>
              <span className="font-tech font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">
                {formatNumber(preview.fabric.achievablePieces, 1)} قطعه
              </span>
            </div>

            <div className="flex items-center justify-between py-1.5 border-b border-slate-100 dark:border-slate-800/70">
              <span className="text-slate-500 dark:text-slate-400">هزینه پارچه (AM)</span>
              <button
                type="button"
                onClick={() =>
                  openFormulaInspector({
                    productName: draftProduct.name,
                    componentName: activeComponent.name,
                    trace: preview.fabric.traces.fabricCost,
                  })
                }
                className="font-tech font-semibold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer tabular-nums"
              >
                {formatCurrencyToman(preview.fabric.fabricCost)}
              </button>
            </div>

            {preview.acc.accessoryTotals.length > 0 && (
              <div className="pt-2 space-y-1.5">
                <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  مصرف BOM ملزومات
                </div>
                {preview.acc.accessoryTotals.map((a) => (
                  <div
                    key={a.materialId}
                    className="flex items-center justify-between text-[11px]"
                  >
                    <span>{a.materialName}</span>
                    <span className="font-tech tabular-nums">
                      {formatNumber(a.legacyQty)} {a.unit}
                      {a.wastePercent > 0 && (
                        <span className="text-amber-500 mr-1">
                          (+{a.wastePercent}٪ = {formatNumber(a.withWasteQty)})
                        </span>
                      )}
                    </span>
                  </div>
                ))}
              </div>
            )}

            {preview.fabric.warnings.length > 0 && (
              <div className="p-3 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/60 text-[11px] text-amber-800 dark:text-amber-300 flex items-start gap-2">
                <Info className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                <div>{preview.fabric.warnings.join(' ')}</div>
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
};
