import type { SortKey, StatusFilter } from "../types";

interface StatusSortControlsProps {
  status: StatusFilter;
  sort: SortKey;
  onStatusChange: (status: StatusFilter) => void;
  onSortChange: (sort: SortKey) => void;
}

const STATUS_OPTIONS: { value: StatusFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "active", label: "Active" },
  { value: "completed", label: "Completed" },
];

const SORT_OPTIONS: { value: SortKey; label: string }[] = [
  { value: "newest", label: "Newest first" },
  { value: "oldest", label: "Oldest first" },
  { value: "targetDate", label: "Target date" },
  { value: "priority", label: "Priority" },
  { value: "title", label: "Title A–Z" },
];

export function StatusSortControls({ status, sort, onStatusChange, onSortChange }: StatusSortControlsProps) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <div
        className="inline-flex rounded-full border border-slate-200/80 bg-white/80 p-1 shadow-sm dark:border-white/10 dark:bg-slate-900/70"
        role="group"
        aria-label="Filter by status"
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
            {option.label}
          </button>
        ))}
      </div>
      <label className="sr-only" htmlFor="sort-select">
        Sort by
      </label>
      <select
        id="sort-select"
        value={sort}
        onChange={(event) => onSortChange(event.target.value as SortKey)}
        className="rounded-full border border-slate-200/80 bg-white/80 px-3.5 py-2 text-sm text-slate-700 shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 dark:border-white/10 dark:bg-slate-900/70 dark:text-slate-200"
      >
        {SORT_OPTIONS.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );
}
