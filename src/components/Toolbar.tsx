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
    <section className="mt-9" aria-label={t("toolbar.sectionAria")}>
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center">
        <SearchInput value={filters.search} onChange={(search) => onFiltersChange({ search })} />
        <StatusSortControls
          status={filters.status}
          sort={filters.sort}
          onStatusChange={(status) => onFiltersChange({ status })}
          onSortChange={(sort) => onFiltersChange({ sort })}
        />
        <button type="button" onClick={onAdd} className="btn-primary shrink-0">
          <Plus className="h-4 w-4" aria-hidden="true" />
          {t("toolbar.addItem")}
        </button>
      </div>
    </section>
  );
}
