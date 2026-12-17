import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CalendarRange,
  ChevronLeft,
  ChevronRight,
  GitBranch,
  Layers,
  Plus,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import type { GanttTask, ProductionOrderStatus } from '../../types/manufacturing';
import { formatNumber } from '../../utils/formatters';

type ZoomMode = 'compact' | 'standard' | 'wide';
type GroupMode = 'flat' | 'resource' | 'product';

const TOTAL_DAYS = 28;

const STATUS_LABELS: Record<ProductionOrderStatus, string> = {
  planned: 'برنامه‌ریزی‌شده',
  ready: 'آماده اجرا',
  in_progress: 'در حال انجام',
  waiting: 'در انتظار',
  blocked: 'مسدود / نیازمند رفع مانع',
  completed: 'تکمیل‌شده',
};

const DEPARTMENT_LABELS: Record<GanttTask['department'], string> = {
  cutting: 'برش',
  sewing_internal: 'دوخت داخل',
  sewing_external: 'دوخت بیرون',
  services: 'خدمات جانبی',
  ironing: 'اتو و بسته‌بندی',
};

const STATUS_BAR_STYLES: Record<ProductionOrderStatus, string> = {
  planned: 'bg-slate-600/90 text-white border-slate-500',
  ready: 'bg-indigo-600/90 text-white border-indigo-400',
  in_progress: 'bg-blue-600/95 text-white border-blue-400',
  waiting: 'bg-amber-600/90 text-white border-amber-400',
  blocked: 'bg-red-600/90 text-white border-red-400',
  completed: 'bg-emerald-600/90 text-white border-emerald-400',
};

interface DragState {
  taskId: string;
  mode: 'move' | 'resize';
  startX: number;
  initialStartDay: number;
  initialDurationDays: number;
  timelineWidth: number;
}

export const GanttWorkspace: React.FC = () => {
  const { db, activeCalculations, updateGanttTask, commitState, pushToast } = useApp();

  const [zoom, setZoom] = useState<ZoomMode>('compact');
  const [groupMode, setGroupMode] = useState<GroupMode>('resource');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [deptFilter, setDeptFilter] = useState<string>('all');
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(
    db.ganttTasks[0]?.id ?? null
  );
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);

  // Add task form state
  const [newPlanItemId, setNewPlanItemId] = useState<string>(
    activeCalculations.componentResults[0]?.planItemId ?? ''
  );
  const [newDept, setNewDept] = useState<GanttTask['department']>('cutting');
  const [newResourceId, setNewResourceId] = useState<string>('res-cutting');
  const [newStartDay, setNewStartDay] = useState<number>(1);
  const [newDurationDays, setNewDurationDays] = useState<number>(4);

  const [dragPreview, setDragPreview] = useState<{
    taskId: string;
    startDay: number;
    durationDays: number;
  } | null>(null);
  const dragRef = useRef<DragState | null>(null);
  const timelineRef = useRef<HTMLDivElement | null>(null);

  const resourceChoices = useMemo(() => {
    const internal = db.resources
      .filter((r) => r.active)
      .map((r) => ({
        id: r.id,
        name: r.name,
        type: 'داخلی',
        department: r.department,
      }));
    const external = db.workshops
      .filter((w) => w.active)
      .map((w) => ({
        id: w.id,
        name: w.name,
        type: 'کارگاه بیرونی',
        department: w.capabilities.includes('sewing')
          ? ('sewing_external' as const)
          : ('services' as const),
      }));
    return [...internal, ...external];
  }, [db.resources, db.workshops]);

  const tasks = useMemo(() => {
    return db.ganttTasks
      .map((t) =>
        dragPreview && dragPreview.taskId === t.id
          ? {
              ...t,
              startDay: dragPreview.startDay,
              durationDays: dragPreview.durationDays,
            }
          : t
      )
      .filter((t) => {
        if (statusFilter !== 'all' && t.status !== statusFilter) return false;
        if (deptFilter !== 'all' && t.department !== deptFilter) return false;
        return true;
      });
  }, [db.ganttTasks, dragPreview, statusFilter, deptFilter]);

  const taskById = useMemo(
    () => new Map(db.ganttTasks.map((t) => [t.id, t])),
    [db.ganttTasks]
  );

  // Detect resource concurrency / overload per day across each resourceId
  const resourceOverloadMap = useMemo(() => {
    const dayMap = new Map<string, Map<number, GanttTask[]>>();
    for (const task of db.ganttTasks) {
      if (task.status === 'completed') continue;
      if (!dayMap.has(task.resourceId)) {
        dayMap.set(task.resourceId, new Map());
      }
      const resDays = dayMap.get(task.resourceId)!;
      const endDay = Math.min(TOTAL_DAYS, task.startDay + task.durationDays - 1);
      for (let d = task.startDay; d <= endDay; d++) {
        const list = resDays.get(d) ?? [];
        list.push(task);
        resDays.set(d, list);
      }
    }

    const alerts: Array<{
      resourceId: string;
      resourceName: string;
      overloadedDays: number[];
      maxConcurrent: number;
      overloadedTaskIds: Set<string>;
    }> = [];

    for (const [resourceId, resDays] of dayMap.entries()) {
      const overloadedDays: number[] = [];
      const overloadedTaskIds = new Set<string>();
      let maxConcurrent = 0;
      let resourceName = resourceId;

      for (const [day, dayTasks] of resDays.entries()) {
        if (dayTasks.length > 0) resourceName = dayTasks[0].resourceName;
        if (dayTasks.length > 1) {
          overloadedDays.push(day);
          maxConcurrent = Math.max(maxConcurrent, dayTasks.length);
          for (const dt of dayTasks) overloadedTaskIds.add(dt.id);
        }
      }

      if (overloadedDays.length > 0) {
        alerts.push({
          resourceId,
          resourceName,
          overloadedDays: overloadedDays.sort((a, b) => a - b),
          maxConcurrent,
          overloadedTaskIds,
        });
      }
    }

    const overloadedIds = new Set<string>();
    for (const a of alerts) {
      for (const id of a.overloadedTaskIds) overloadedIds.add(id);
    }

    return { alerts, overloadedIds };
  }, [db.ganttTasks]);

  // Dependency violations: starts before predecessor finishes
  const dependencyConflicts = useMemo(() => {
    const conflicts = new Set<string>();
    for (const task of db.ganttTasks) {
      if (!task.dependsOnTaskId) continue;
      const pred = taskById.get(task.dependsOnTaskId);
      if (!pred) continue;
      const predEndDay = pred.startDay + pred.durationDays - 1;
      if (task.startDay <= predEndDay) {
        conflicts.add(task.id);
      }
    }
    return conflicts;
  }, [db.ganttTasks, taskById]);

  const groupedSections = useMemo(() => {
    if (groupMode === 'flat') {
      return [{ key: 'all', title: 'همه فعالیت‌های برنامه‌ریزی‌شده', items: tasks }];
    }
    const groups = new Map<string, { key: string; title: string; items: GanttTask[] }>();
    for (const t of tasks) {
      const key = groupMode === 'resource' ? t.resourceId : t.productId;
      const product = db.products.find((p) => p.id === t.productId);
      const title =
        groupMode === 'resource'
          ? t.resourceName
          : product?.name ?? t.title;
      if (!groups.has(key)) {
        groups.set(key, { key, title, items: [] });
      }
      groups.get(key)!.items.push(t);
    }
    return Array.from(groups.values());
  }, [tasks, groupMode, db.products]);

  const selectedTask = useMemo(
    () => db.ganttTasks.find((t) => t.id === selectedTaskId) ?? null,
    [db.ganttTasks, selectedTaskId]
  );

  const minTimelineWidthPx =
    zoom === 'compact' ? 540 : zoom === 'standard' ? 840 : 1200;

  // Pointer handlers for RTL drag-to-move & drag-to-resize
  const startPointerInteraction = (
    e: React.PointerEvent,
    task: GanttTask,
    mode: 'move' | 'resize'
  ) => {
    e.stopPropagation();
    const timelineWidth = timelineRef.current?.clientWidth || minTimelineWidthPx;
    dragRef.current = {
      taskId: task.id,
      mode,
      startX: e.clientX,
      initialStartDay: task.startDay,
      initialDurationDays: task.durationDays,
      timelineWidth,
    };
    setSelectedTaskId(task.id);
    setDragPreview({
      taskId: task.id,
      startDay: task.startDay,
      durationDays: task.durationDays,
    });

    const onPointerMove = (moveEvent: PointerEvent) => {
      const current = dragRef.current;
      if (!current) return;
      const pxPerDay = current.timelineWidth / TOTAL_DAYS;
      // In RTL, moving cursor LEFT (negative dx) moves forward in day index!
      const deltaX = moveEvent.clientX - current.startX;
      const deltaDays = Math.round(-deltaX / pxPerDay);

      if (current.mode === 'move') {
        const clampedStart = Math.max(
          1,
          Math.min(
            TOTAL_DAYS - current.initialDurationDays + 1,
            current.initialStartDay + deltaDays
          )
        );
        setDragPreview({
          taskId: current.taskId,
          startDay: clampedStart,
          durationDays: current.initialDurationDays,
        });
      } else {
        const maxDuration = TOTAL_DAYS - current.initialStartDay + 1;
        const clampedDuration = Math.max(
          1,
          Math.min(maxDuration, current.initialDurationDays + deltaDays)
        );
        setDragPreview({
          taskId: current.taskId,
          startDay: current.initialStartDay,
          durationDays: clampedDuration,
        });
      }
    };

    const onPointerUp = (upEvent: PointerEvent) => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);

      const current = dragRef.current;
      dragRef.current = null;
      if (!current) {
        setDragPreview(null);
        return;
      }

      const pxPerDay = current.timelineWidth / TOTAL_DAYS;
      const deltaX = upEvent.clientX - current.startX;
      const deltaDays = Math.round(-deltaX / pxPerDay);

      let nextStart = current.initialStartDay;
      let nextDuration = current.initialDurationDays;

      if (current.mode === 'move') {
        nextStart = Math.max(
          1,
          Math.min(TOTAL_DAYS - nextDuration + 1, current.initialStartDay + deltaDays)
        );
      } else {
        nextDuration = Math.max(
          1,
          Math.min(TOTAL_DAYS - nextStart + 1, current.initialDurationDays + deltaDays)
        );
      }

      setDragPreview(null);
      if (
        nextStart !== current.initialStartDay ||
        nextDuration !== current.initialDurationDays
      ) {
        const original = db.ganttTasks.find((t) => t.id === current.taskId);
        if (original) {
          updateGanttTask({
            ...original,
            startDay: nextStart,
            durationDays: nextDuration,
          });
          pushToast(
            'info',
            `زمان‌بندی «${original.title}» به روز ${nextStart} تا ${nextStart + nextDuration - 1} تغییر یافت.`
          );
        }
      }
    };

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
  };

  const handleShiftTaskDay = (task: GanttTask, delta: number) => {
    const nextStart = Math.max(
      1,
      Math.min(TOTAL_DAYS - task.durationDays + 1, task.startDay + delta)
    );
    if (nextStart === task.startDay) return;
    updateGanttTask({ ...task, startDay: nextStart });
  };

  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    const compRes = activeCalculations.componentResults.find(
      (c) => c.planItemId === newPlanItemId
    );
    if (!compRes) return;
    const resObj = resourceChoices.find((r) => r.id === newResourceId);
    const clampedStart = Math.max(1, Math.min(TOTAL_DAYS, newStartDay));
    const clampedDur = Math.max(1, Math.min(TOTAL_DAYS - clampedStart + 1, newDurationDays));

    const newTask: GanttTask = {
      id: `gt-${Date.now()}`,
      planItemId: compRes.planItemId,
      productId: compRes.productId,
      componentId: compRes.componentId,
      operationId: `op-${newDept}`,
      title: `${DEPARTMENT_LABELS[newDept]} · ${compRes.productName}`,
      resourceId: newResourceId,
      resourceName: resObj?.name ?? 'منبع انتخابی',
      department: newDept,
      startDay: clampedStart,
      durationDays: clampedDur,
      plannedQuantity: Math.round(compRes.achievablePieces || compRes.componentTargetPieces),
      actualQuantity: 0,
      priority: 2,
      status: 'planned',
    };

    commitState(
      (prev) => ({
        ...prev,
        ganttTasks: [...prev.ganttTasks, newTask],
      }),
      `فعالیت «${newTask.title}» به جدول گانت اضافه شد.`
    );
    setSelectedTaskId(newTask.id);
    setIsAddModalOpen(false);
  };

  const handleDeleteTask = (taskId: string) => {
    commitState(
      (prev) => ({
        ...prev,
        ganttTasks: prev.ganttTasks.filter((t) => t.id !== taskId),
      }),
      'فعالیت از جدول گانت حذف شد.'
    );
    if (selectedTaskId === taskId) {
      setSelectedTaskId(null);
    }
  };

  return (
    <div className="space-y-5">
      {/* Header & Toolbar */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h1 className="text-lg font-bold text-slate-900 dark:text-slate-100">
            زمان‌بندی ماهانه و گانت تعاملی تولید (افق ۲۸ روزه / ۴ هفته)
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            کشیدن نوار برای جابه‌جایی روز شروع، کشیدن لبه چپ برای تغییر مدت، بررسی تداخل منابع و مقایسه پیشرفت واقعی
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setIsAddModalOpen(true)}
            className="h-9 px-3 flex items-center gap-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium transition-colors cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>افزودن فعالیت به گانت</span>
          </button>

          <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-200/70 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
            {(
              [
                { id: 'resource', label: 'بر اساس منبع' },
                { id: 'product', label: 'بر اساس مدل' },
                { id: 'flat', label: 'همه ردیف‌ها' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setGroupMode(opt.id)}
                className={`px-2.5 py-1 rounded text-xs font-medium cursor-pointer transition-colors whitespace-nowrap ${
                  groupMode === opt.id
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-200/70 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
            {(
              [
                { id: 'compact', label: 'نمای ۲۸ روز' },
                { id: 'standard', label: 'استاندارد' },
                { id: 'wide', label: 'باز' },
              ] as const
            ).map((z) => (
              <button
                key={z.id}
                type="button"
                onClick={() => setZoom(z.id)}
                className={`px-2.5 py-1 rounded text-xs font-medium cursor-pointer transition-colors whitespace-nowrap ${
                  zoom === z.id
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                {z.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Filters & Overload Warnings */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        <div className="lg:col-span-5 flex flex-wrap items-center gap-2 p-3 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 ml-1">
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>فیلتر:</span>
          </div>
          <select
            aria-label="فیلتر بخش تولید"
            value={deptFilter}
            onChange={(e) => setDeptFilter(e.target.value)}
            className="h-8 px-2.5 rounded-lg text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
          >
            <option value="all">همه بخش‌ها</option>
            {Object.entries(DEPARTMENT_LABELS).map(([k, lbl]) => (
              <option key={k} value={k}>
                {lbl}
              </option>
            ))}
          </select>
          <select
            aria-label="فیلتر وضعیت فعالیت"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-8 px-2.5 rounded-lg text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
          >
            <option value="all">همه وضعیت‌ها</option>
            {Object.entries(STATUS_LABELS).map(([k, lbl]) => (
              <option key={k} value={k}>
                {lbl}
              </option>
            ))}
          </select>
          <span className="text-[11px] text-slate-500 dark:text-slate-400 mr-auto font-tech tabular-nums">
            {formatNumber(tasks.length)} فعالیت نمایش داده شده
          </span>
        </div>

        {/* Overload & Dependency Alert Strip */}
        <div className="lg:col-span-7 p-3 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 flex flex-col gap-1.5">
          {resourceOverloadMap.alerts.length === 0 && dependencyConflicts.size === 0 ? (
            <div className="text-xs text-emerald-600 dark:text-emerald-400 flex items-center gap-2">
              <CalendarRange className="w-4 h-4 shrink-0" />
              <span>تداخل هم‌زمان منابع و نقض وابستگی در برنامه فعلی گانت مشاهده نشد.</span>
            </div>
          ) : (
            <>
              {resourceOverloadMap.alerts.map((al) => (
                <div
                  key={al.resourceId}
                  className="text-xs text-amber-700 dark:text-amber-300 flex items-start gap-2"
                >
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-500" />
                  <span>
                    هم‌پوشانی بار کاری در «{al.resourceName}»: {formatNumber(al.maxConcurrent)} فعالیت هم‌زمان در روزهای{' '}
                    <span className="font-tech tabular-nums">
                      {al.overloadedDays.slice(0, 6).map((d) => formatNumber(d)).join('، ')}
                      {al.overloadedDays.length > 6 ? ' ...' : ''}
                    </span>
                  </span>
                </div>
              ))}
              {dependencyConflicts.size > 0 && (
                <div className="text-xs text-red-600 dark:text-red-400 flex items-start gap-2">
                  <GitBranch className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>
                    {formatNumber(dependencyConflicts.size)} فعالیت پیش از اتمام عملیات پیش‌نیاز خود زمان‌بندی شده‌اند.
                  </span>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Main Split Area: Gantt Matrix + Task Inspector */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
        {/* Gantt Timeline Board */}
        <div className="xl:col-span-9 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 overflow-hidden">
          <div className="overflow-x-auto">
            <div style={{ minWidth: `${minTimelineWidthPx + 240}px` }}>
              {/* Week & Day Header */}
              <div className="flex border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/70">
                <div className="w-60 shrink-0 px-4 py-2.5 text-xs font-semibold text-slate-600 dark:text-slate-300 border-l border-slate-200 dark:border-slate-800">
                  فعالیت / مدل و عملیات
                </div>
                <div ref={timelineRef} className="flex-1 min-w-0">
                  {/* Week Row */}
                  <div className="grid grid-cols-4 border-b border-slate-200 dark:border-slate-800 text-[11px] font-semibold text-slate-700 dark:text-slate-200">
                    {[1, 2, 3, 4].map((w) => (
                      <div
                        key={w}
                        className="py-1.5 text-center border-l last:border-l-0 border-slate-200 dark:border-slate-800"
                      >
                        هفته {formatNumber(w)} (روز {formatNumber((w - 1) * 7 + 1)} تا {formatNumber(w * 7)})
                      </div>
                    ))}
                  </div>
                  {/* 28 Day Ticks */}
                  <div className="grid grid-cols-28 text-[10px] font-tech tabular-nums text-slate-500 dark:text-slate-400">
                    {Array.from({ length: TOTAL_DAYS }, (_, idx) => {
                      const day = idx + 1;
                      return (
                        <div
                          key={day}
                          className={`py-1 text-center border-l last:border-l-0 ${
                            day % 7 === 0
                              ? 'border-slate-300 dark:border-slate-700 font-semibold'
                              : 'border-slate-200/60 dark:border-slate-800/60'
                          }`}
                        >
                          {day}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Grouped Task Rows */}
              {groupedSections.length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-500 dark:text-slate-400">
                  هیچ فعالیتی مطابق فیلتر انتخابی یافت نشد.
                </div>
              ) : (
                groupedSections.map((group) => (
                  <div key={group.key}>
                    {groupMode !== 'flat' && (
                      <div className="px-4 py-2 bg-slate-100/80 dark:bg-slate-900/50 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-200">
                        <div className="flex items-center gap-2">
                          <Layers className="w-3.5 h-3.5 text-blue-500" />
                          <span>{group.title}</span>
                        </div>
                        <span className="text-[11px] font-normal text-slate-500 dark:text-slate-400 font-tech tabular-nums">
                          {formatNumber(group.items.length)} فعالیت
                        </span>
                      </div>
                    )}

                    {group.items.map((task) => {
                      const isSelected = selectedTaskId === task.id;
                      const isOverloaded = resourceOverloadMap.overloadedIds.has(task.id);
                      const hasDepConflict = dependencyConflicts.has(task.id);
                      const progressPct =
                        task.plannedQuantity > 0
                          ? Math.min(100, Math.round((task.actualQuantity / task.plannedQuantity) * 100))
                          : 0;
                      const rightPct = ((task.startDay - 1) / TOTAL_DAYS) * 100;
                      const widthPct = (task.durationDays / TOTAL_DAYS) * 100;

                      return (
                        <div
                          key={task.id}
                          onClick={() => setSelectedTaskId(task.id)}
                          className={`flex items-stretch border-b border-slate-200/80 dark:border-slate-800/80 transition-colors cursor-pointer ${
                            isSelected
                              ? 'bg-blue-50/70 dark:bg-blue-950/30'
                              : 'hover:bg-slate-50 dark:hover:bg-slate-900/40'
                          }`}
                        >
                          {/* Task Label Column */}
                          <div className="w-60 shrink-0 px-3 py-2.5 border-l border-slate-200 dark:border-slate-800 flex flex-col justify-center gap-1 min-w-0">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-medium text-slate-900 dark:text-slate-100 truncate">
                                {task.title}
                              </span>
                              {(isOverloaded || hasDepConflict) && (
                                <span
                                  className="inline-flex shrink-0"
                                  title={
                                    hasDepConflict
                                      ? 'تداخل با فعالیت پیش‌نیاز'
                                      : 'هم‌پوشانی بار کاری منبع'
                                  }
                                >
                                  <AlertTriangle
                                    className={`w-3.5 h-3.5 ${
                                      hasDepConflict ? 'text-red-500' : 'text-amber-500'
                                    }`}
                                  />
                                </span>
                              )}
                            </div>
                            <div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                              <span className="truncate">{task.resourceName}</span>
                              <span>·</span>
                              <span className="font-tech tabular-nums shrink-0">
                                {formatNumber(task.actualQuantity)}/{formatNumber(task.plannedQuantity)}
                              </span>
                            </div>
                          </div>

                          {/* 28-Day Timeline Lane */}
                          <div className="flex-1 min-w-0 relative min-h-[54px] flex items-center">
                            {/* Grid lines background */}
                            <div className="absolute inset-0 grid grid-cols-28 pointer-events-none">
                              {Array.from({ length: TOTAL_DAYS }, (_, idx) => (
                                <div
                                  key={idx}
                                  className={`border-l last:border-l-0 ${
                                    (idx + 1) % 7 === 0
                                      ? 'border-slate-300/80 dark:border-slate-700/80'
                                      : 'border-slate-200/40 dark:border-slate-800/40'
                                  }`}
                                />
                              ))}
                            </div>

                            {/* Draggable Task Bar (RTL right-anchored) */}
                            <div
                              role="button"
                              tabIndex={0}
                              aria-label={`${task.title}، روز ${task.startDay} تا ${task.startDay + task.durationDays - 1}`}
                              onPointerDown={(e) => startPointerInteraction(e, task, 'move')}
                              onKeyDown={(e) => {
                                if (e.key === 'ArrowLeft') {
                                  e.preventDefault();
                                  handleShiftTaskDay(task, 1);
                                } else if (e.key === 'ArrowRight') {
                                  e.preventDefault();
                                  handleShiftTaskDay(task, -1);
                                }
                              }}
                              style={{
                                right: `${rightPct}%`,
                                width: `${widthPct}%`,
                              }}
                              className={`absolute h-8 rounded-md border select-none flex items-center justify-between px-2 overflow-hidden cursor-grab active:cursor-grabbing transition-shadow ${
                                STATUS_BAR_STYLES[task.status]
                              } ${
                                isSelected ? 'ring-2 ring-blue-400 ring-offset-1 dark:ring-offset-[#111827]' : ''
                              } ${hasDepConflict ? 'outline outline-2 outline-red-400' : ''}`}
                            >
                              {/* Actual progress overlay inside bar */}
                              {progressPct > 0 && (
                                <div
                                  className="absolute inset-y-0 right-0 bg-white/20 pointer-events-none"
                                  style={{ width: `${progressPct}%` }}
                                />
                              )}

                              <span className="relative z-10 text-[11px] font-medium truncate">
                                {task.durationDays >= 6
                                  ? `${STATUS_LABELS[task.status]} · ${progressPct}%`
                                  : `${progressPct}%`}
                              </span>

                              {/* Left Resize Handle (End edge in RTL) */}
                              <div
                                onPointerDown={(e) => startPointerInteraction(e, task, 'resize')}
                                title="کشیدن برای تغییر مدت (روز)"
                                className="relative z-10 w-2.5 h-full -ml-1.5 cursor-ew-resize flex items-center justify-center hover:bg-white/25 rounded-l"
                              >
                                <span className="w-0.5 h-3.5 bg-white/70 rounded-full" />
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Contextual Inspector & Keyboard Adjustment Panel */}
        <div className="xl:col-span-3 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-4 space-y-4">
          {selectedTask ? (
            <>
              <div className="flex items-start justify-between gap-2 pb-3 border-b border-slate-200 dark:border-slate-800">
                <div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    بازرس زمان‌بندی فعالیت
                  </div>
                  <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100 mt-0.5">
                    {selectedTask.title}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => handleDeleteTask(selectedTask.id)}
                  className="text-[11px] px-2 py-1 rounded border border-red-300 dark:border-red-800 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 cursor-pointer"
                >
                  حذف از گانت
                </button>
              </div>

              {/* Quick Day Shift Controls */}
              <div className="flex items-center justify-between gap-2 p-2.5 rounded-lg bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800">
                <span className="text-xs text-slate-600 dark:text-slate-300">
                  جابه‌جایی سریع روز شروع:
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    aria-label="عقب‌بردن شروع ۱ روز"
                    onClick={() => handleShiftTaskDay(selectedTask, -1)}
                    className="p-1.5 rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-200/70 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                  <span className="text-xs font-tech tabular-nums px-2">
                    روز {formatNumber(selectedTask.startDay)} تا{' '}
                    {formatNumber(selectedTask.startDay + selectedTask.durationDays - 1)}
                  </span>
                  <button
                    type="button"
                    aria-label="جلو‌بردن شروع ۱ روز"
                    onClick={() => handleShiftTaskDay(selectedTask, 1)}
                    className="p-1.5 rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-200/70 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">
                    روز شروع (۱ تا ۲۸)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={TOTAL_DAYS - selectedTask.durationDays + 1}
                    value={selectedTask.startDay}
                    onChange={(e) => {
                      const val = Math.max(
                        1,
                        Math.min(
                          TOTAL_DAYS - selectedTask.durationDays + 1,
                          Number(e.target.value) || 1
                        )
                      );
                      updateGanttTask({ ...selectedTask, startDay: val });
                    }}
                    className="w-full h-9 px-2.5 rounded-lg text-xs font-tech tabular-nums bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">
                    مدت زمان (روز)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={TOTAL_DAYS - selectedTask.startDay + 1}
                    value={selectedTask.durationDays}
                    onChange={(e) => {
                      const val = Math.max(
                        1,
                        Math.min(TOTAL_DAYS - selectedTask.startDay + 1, Number(e.target.value) || 1)
                      );
                      updateGanttTask({ ...selectedTask, durationDays: val });
                    }}
                    className="w-full h-9 px-2.5 rounded-lg text-xs font-tech tabular-nums bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">
                  منبع داخلی یا کارگاه تخصیص‌یافته
                </label>
                <select
                  value={selectedTask.resourceId}
                  onChange={(e) => {
                    const chosen = resourceChoices.find((r) => r.id === e.target.value);
                    if (!chosen) return;
                    updateGanttTask({
                      ...selectedTask,
                      resourceId: chosen.id,
                      resourceName: chosen.name,
                    });
                  }}
                  className="w-full h-9 px-2.5 rounded-lg text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                >
                  {resourceChoices.map((rc) => (
                    <option key={rc.id} value={rc.id}>
                      {rc.name} ({rc.type})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">
                    وضعیت اجرا
                  </label>
                  <select
                    value={selectedTask.status}
                    onChange={(e) =>
                      updateGanttTask({
                        ...selectedTask,
                        status: e.target.value as ProductionOrderStatus,
                      })
                    }
                    className="w-full h-9 px-2.5 rounded-lg text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                  >
                    {Object.entries(STATUS_LABELS).map(([k, lbl]) => (
                      <option key={k} value={k}>
                        {lbl}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">
                    تیراژ واقعی تکمیل‌شده
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={selectedTask.plannedQuantity * 2}
                    value={selectedTask.actualQuantity}
                    onChange={(e) =>
                      updateGanttTask({
                        ...selectedTask,
                        actualQuantity: Math.max(0, Number(e.target.value) || 0),
                      })
                    }
                    className="w-full h-9 px-2.5 rounded-lg text-xs font-tech tabular-nums bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">
                  وابستگی به فعالیت پیش‌نیاز
                </label>
                <select
                  value={selectedTask.dependsOnTaskId ?? ''}
                  onChange={(e) =>
                    updateGanttTask({
                      ...selectedTask,
                      dependsOnTaskId: e.target.value || undefined,
                    })
                  }
                  className="w-full h-9 px-2.5 rounded-lg text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                >
                  <option value="">بدون وابستگی پیش‌نیاز</option>
                  {db.ganttTasks
                    .filter((t) => t.id !== selectedTask.id)
                    .map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.title} (روز {t.startDay}..{t.startDay + t.durationDays - 1})
                      </option>
                    ))}
                </select>
              </div>

              {dependencyConflicts.has(selectedTask.id) && (
                <div className="p-2.5 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-300">
                  هشدار وابستگی: تاریخ شروع این فعالیت هم‌پوشان یا پیش از اتمام فعالیت پیش‌نیاز است.
                </div>
              )}
            </>
          ) : (
            <div className="py-10 text-center text-xs text-slate-500 dark:text-slate-400">
              یک فعالیت را از جدول گانت انتخاب کنید تا جزئیات و کنترل زمان‌بندی نمایش داده شود.
            </div>
          )}
        </div>
      </div>

      {/* Add Task Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60">
          <div className="w-full max-w-md rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-2xl p-5 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                افزودن فعالیت جدید به جدول گانت
              </h3>
              <button
                type="button"
                aria-label="بستن پنجره"
                onClick={() => setIsAddModalOpen(false)}
                className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddTask} className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  مدل / ردیف برنامه‌ریزی‌شده
                </label>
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
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    مرحله عملیات
                  </label>
                  <select
                    value={newDept}
                    onChange={(e) => setNewDept(e.target.value as GanttTask['department'])}
                    className="w-full h-9 px-2.5 rounded-lg text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                  >
                    {Object.entries(DEPARTMENT_LABELS).map(([k, lbl]) => (
                      <option key={k} value={k}>
                        {lbl}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    منبع / کارگاه
                  </label>
                  <select
                    value={newResourceId}
                    onChange={(e) => setNewResourceId(e.target.value)}
                    className="w-full h-9 px-2.5 rounded-lg text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                  >
                    {resourceChoices.map((rc) => (
                      <option key={rc.id} value={rc.id}>
                        {rc.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    روز شروع (۱ تا ۲۸)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={28}
                    value={newStartDay}
                    onChange={(e) => setNewStartDay(Number(e.target.value) || 1)}
                    className="w-full h-9 px-2.5 rounded-lg text-xs font-tech tabular-nums bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    مدت (روز)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={28}
                    value={newDurationDays}
                    onChange={(e) => setNewDurationDays(Number(e.target.value) || 1)}
                    className="w-full h-9 px-2.5 rounded-lg text-xs font-tech tabular-nums bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="h-9 px-3 rounded-lg text-xs border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  انصراف
                </button>
                <button
                  type="submit"
                  className="h-9 px-4 rounded-lg text-xs font-medium bg-blue-600 hover:bg-blue-700 text-white cursor-pointer"
                >
                  افزودن به جدول
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
