"use client";

import {
  WatchEditorSection,
  WatchHealthReport,
} from '../../../services/catalog/productHealth';

export function WatchReadinessCard({
  health,
  isFa,
  locale,
  onSelectSection,
}: {
  health: WatchHealthReport;
  isFa: boolean;
  locale: string;
  onSelectSection: (section: WatchEditorSection) => void;
}) {
  const actionableIssues = health.issues.filter((issue) => issue.severity !== 'info');

  return (
    <div className="bg-white border border-gray-200 rounded-lg p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-xs font-bold text-ariwatch-black">
          {isFa ? 'وضعیت تکمیل و اصلاح محصول' : 'Product readiness check'}
        </h3>
        <span
          className={`text-xs font-bold ${
            health.score === 100
              ? 'text-emerald-700'
              : health.errorCount > 0
                ? 'text-red-700'
                : 'text-amber-700'
          }`}
        >
          {health.score.toLocaleString(locale)}%
        </span>
      </div>

      <div className="w-full h-1.5 bg-gray-100 rounded-full overflow-hidden">
        <div
          className={`h-full transition-all ${
            health.errorCount > 0
              ? 'bg-ariwatch-red'
              : health.warningCount > 0
                ? 'bg-amber-500'
                : 'bg-emerald-600'
          }`}
          style={{ width: `${health.score}%` }}
        />
      </div>

      {actionableIssues.length === 0 ? (
        <p className="text-xs text-emerald-700 bg-emerald-50 border border-emerald-200 rounded px-3 py-2">
          {isFa
            ? 'تمام اطلاعات ضروری و تکمیلی آماده انتشار است ✓'
            : 'All essential and recommended details look ready ✓'}
        </p>
      ) : (
        <div className="space-y-1.5">
          <p className="text-[11px] text-gray-500">
            {isFa
              ? 'برای اصلاح هر مورد، روی آن کلیک کنید تا مستقیم به بخش مربوطه بروید:'
              : 'Click any item to jump straight to that section:'}
          </p>
          <div className="flex flex-wrap gap-1.5">
            {actionableIssues.map((issue) => (
              <button
                key={issue.code}
                type="button"
                onClick={() => onSelectSection(issue.section)}
                title={isFa ? issue.detailFa : issue.detailEn}
                className={`px-2.5 py-1 rounded text-[11px] font-medium border transition ${
                  issue.severity === 'error'
                    ? 'bg-red-50 text-red-700 border-red-200 hover:bg-red-100'
                    : 'bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100'
                }`}
              >
                {isFa ? issue.labelFa : issue.labelEn}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
