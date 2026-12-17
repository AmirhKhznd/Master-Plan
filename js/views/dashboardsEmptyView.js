(function (root) {
  'use strict';

  var MP = root.MP;

  function renderPerformanceDashboardsEmpty() {
    return (
      '<section class="min-h-[58vh] flex items-center justify-center p-6">' +
        '<div class="max-w-md w-full bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-2xl p-8 text-center space-y-5">' +
          '<div class="mx-auto w-24 h-16 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-center" aria-hidden="true">' +
            '<svg viewBox="0 0 96 56" class="w-20 h-12 text-slate-300 dark:text-slate-700" fill="none">' +
              '<rect x="10" y="34" width="12" height="14" rx="2" stroke="currentColor" stroke-width="1.75" />' +
              '<rect x="30" y="24" width="12" height="24" rx="2" stroke="currentColor" stroke-width="1.75" />' +
              '<rect x="50" y="16" width="12" height="32" rx="2" stroke="currentColor" stroke-width="1.75" />' +
              '<rect x="70" y="28" width="12" height="20" rx="2" stroke="currentColor" stroke-width="1.75" />' +
              '<path d="M14 18 L36 12 L56 8 L78 14" stroke="#3B82F6" stroke-width="1.75" stroke-dasharray="3 3" stroke-linecap="round" />' +
            '</svg>' +
          '</div>' +
          '<div class="space-y-2">' +
            '<h2 class="text-base font-bold text-slate-900 dark:text-slate-100">هنوز داشبوردهای عملکردی تعریف نشده‌اند</h2>' +
            '<p class="text-xs leading-relaxed text-slate-500 dark:text-slate-400">این بخش برای شاخص‌های مدیریتی، نمودارهای راندمان دوره و گزارش‌های تحلیلی سفارشی آماده شده است و عمداً پیش از نهایی‌سازی شاخص‌های کارخانه بدون داده‌های ساختگی نگهداری می‌شود.</p>' +
          '</div>' +
          '<div class="pt-1">' +
            '<button type="button" data-action="set-workspace" data-workspace="planning" class="px-4 py-2 rounded-lg text-xs font-medium bg-blue-600 hover:bg-blue-700 text-white cursor-pointer">بازگشت به استودیوی برنامه‌ریزی تولید</button>' +
          '</div>' +
        '</div>' +
      '</section>'
    );
  }

  MP.renderPerformanceDashboardsEmpty = renderPerformanceDashboardsEmpty;
})(typeof window !== 'undefined' ? window : globalThis);
