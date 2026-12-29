import { Plus } from "lucide-react";
import { useI18n } from "../i18n/useI18n";
import type { FilterState } from "../types";
import { SearchInput } from "./SearchInput";
import { StatusSortControls } from "./StatusSortControls";

interface ToolbarProps {
  filters: FilterState;
  onFiltersChange: (patch: Partial<FilterState>) => void;
  onAdd: () => void;
}

export function Toolbar({ filters, onFiltersChange, onAdd }: ToolbarProps) {
  const { t } = useI18n();

  return (
    <section className="mt-6" aria-label={t("toolbar.sectionAria")}>
      <div className="flex flex-col gap-3 rounded-3xl border border-white/70 bg-white/70 p-3 shadow-sm shadow-slate-900/5 backdrop-blur-md dark:border-white/10 dark:bg-white/[0.04] md:flex-row md:items-center">
        <SearchInput value={filters.search} onChange={(search) => onFiltersChange({ search })} />
        <StatusSortControls
          status={filters.status}
          sort={filters.sort}
          onStatusChange={(status) => onFiltersChange({ status })}
          onSortChange={(sort) => onFiltersChange({ sort })}
        />
        <button
          type="button"
          onClick={onAdd}
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-gradient-to-r from-indigo-600 to-violet-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-600/25 transition hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-950"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          {t("toolbar.addItem")}
        </button>
      </div>
    </section>
  );
}
