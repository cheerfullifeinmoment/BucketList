import type { TranslationKey } from "../i18n/translations";
import { useI18n } from "../i18n/useI18n";
import type { SortKey, StatusFilter } from "../types";

interface StatusSortControlsProps {
  status: StatusFilter;
  sort: SortKey;
  onStatusChange: (status: StatusFilter) => void;
  onSortChange: (sort: SortKey) => void;
}

const STATUS_OPTIONS: { value: StatusFilter; labelKey: TranslationKey }[] = [
  { value: "all", labelKey: "status.all" },
  { value: "active", labelKey: "status.active" },
  { value: "completed", labelKey: "status.completed" },
];

const SORT_OPTIONS: { value: SortKey; labelKey: TranslationKey }[] = [
  { value: "newest", labelKey: "sort.newest" },
  { value: "oldest", labelKey: "sort.oldest" },
  { value: "targetDate", labelKey: "sort.targetDate" },
  { value: "priority", labelKey: "sort.priority" },
  { value: "title", labelKey: "sort.title" },
];

export function StatusSortControls({ status, sort, onStatusChange, onSortChange }: StatusSortControlsProps) {
  const { t } = useI18n();

  return (
    <div className="flex flex-wrap items-center gap-2">
      <div
        className="inline-flex rounded-full border border-slate-200/80 bg-white/80 p-1 shadow-sm dark:border-white/10 dark:bg-slate-900/70"
        role="group"
        aria-label={t("status.groupAria")}
      >
        {STATUS_OPTIONS.map((option) => (
          <button
            key={option.value}
            type="button"
            aria-pressed={status === option.value}
            onClick={() => onStatusChange(option.value)}
            className={[
              "rounded-full px-3.5 py-1.5 text-sm font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500",
              status === option.value
                ? "bg-indigo-600 text-white shadow-sm"
                : "text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white",
            ].join(" ")}
          >
            {t(option.labelKey)}
          </button>
        ))}
      </div>
      <label className="sr-only" htmlFor="sort-select">
        {t("sort.label")}
      </label>
      <select
        id="sort-select"
        value={sort}
        onChange={(event) => onSortChange(event.target.value as SortKey)}
        className="rounded-full border border-slate-200/80 bg-white/80 px-3.5 py-2 text-sm text-slate-700 shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 dark:border-white/10 dark:bg-slate-900/70 dark:text-slate-200"
      >
        {SORT_OPTIONS.map((option) => (
          <option key={option.value} value={option.value}>
            {t(option.labelKey)}
          </option>
        ))}
      </select>
    </div>
  );
}
