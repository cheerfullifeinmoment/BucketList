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
    <div className="flex flex-wrap items-center gap-3">
      <div
        className="inline-flex items-center gap-1 border-b border-paper-line"
        role="group"
        aria-label={t("status.groupAria")}
      >
        {STATUS_OPTIONS.map((option) => {
          const active = status === option.value;
          return (
            <button
              key={option.value}
              type="button"
              aria-pressed={active}
              onClick={() => onStatusChange(option.value)}
              className={[
                "relative -mb-px border-b-2 px-3 pb-2 pt-1 text-sm font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent",
                active ? "border-accent text-accent" : "border-transparent text-ink-soft hover:text-ink",
              ].join(" ")}
            >
              {t(option.labelKey)}
            </button>
          );
        })}
      </div>
      <label className="sr-only" htmlFor="sort-select">
        {t("sort.label")}
      </label>
      <select
        id="sort-select"
        value={sort}
        onChange={(event) => onSortChange(event.target.value as SortKey)}
        className="rounded-[0.75rem] border border-paper-line bg-paper-card px-3 py-2 text-base text-ink transition hover:border-ink/25 focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20 sm:text-sm"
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
