import React from 'react';

export const PerformanceDashboardsEmpty: React.FC = () => {
  const plannedIndicators = [
    'نرخ تحقق برنامه هفتگی و ماهانه',
    'بهره‌وری خطوط دوخت داخل و کارگاه‌های برون‌سپاری',
    'تحلیل انحراف هزینه واقعی پارچه و خرج‌کار',
    'نرخ ضایعات، برگشتی و توقفات عملیاتی',
  ];

  return (
    <div className="min-h-[70vh] flex items-center justify-center p-4">
      <div className="max-w-xl w-full rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-8 text-center space-y-5">
        {/* Minimal Custom Architectural Empty State SVG (no fake chart values) */}
        <div className="mx-auto w-24 h-24 flex items-center justify-center rounded-2xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <svg
            width="56"
            height="56"
            viewBox="0 0 56 56"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
            className="text-slate-400 dark:text-slate-500"
          >
            <rect
              x="6"
              y="8"
              width="44"
              height="40"
              rx="4"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeDasharray="4 3"
            />
            <line x1="14" y1="38" x2="42" y2="38" stroke="currentColor" strokeWidth="1.5" />
            <line x1="14" y1="18" x2="14" y2="38" stroke="currentColor" strokeWidth="1.5" />
            <rect
              x="20"
              y="28"
              width="4"
              height="10"
              rx="1"
              stroke="currentColor"
              strokeWidth="1.2"
              strokeOpacity="0.45"
            />
            <rect
              x="28"
              y="24"
              width="4"
              height="14"
              rx="1"
              stroke="currentColor"
              strokeWidth="1.2"
              strokeOpacity="0.45"
            />
            <rect
              x="36"
              y="20"
              width="4"
              height="18"
              rx="1"
              stroke="currentColor"
              strokeWidth="1.2"
              strokeOpacity="0.45"
            />
          </svg>
        </div>

        <div className="space-y-2">
          <h1 className="text-lg font-bold text-slate-900 dark:text-slate-100">
            داشبوردهای تحلیلی عملکرد در این نسخه غیرفعال است
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
            این بخش به صورت عمدی خالی نگه داشته شده است تا هیچ نمودار، شاخص کلیدی یا عدد ساختگی نمایش داده نشود. با تکمیل داده‌های اجرایی در دوره‌های بعدی، پایش شاخص‌های عملکرد در همین فضا فعال خواهد شد.
          </p>
        </div>

        <div className="pt-3 border-t border-slate-200 dark:border-slate-800">
          <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-3">
            شاخص‌های برنامه‌ریزی‌شده برای فازهای آتی (غیرفعال در نسخه فعلی):
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-right">
            {plannedIndicators.map((label) => (
              <div
                key={label}
                aria-disabled="true"
                className="px-3 py-2 rounded-lg border border-dashed border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 text-xs text-slate-400 dark:text-slate-500"
              >
                {label}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
