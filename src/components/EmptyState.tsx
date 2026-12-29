import { Plus, SearchX, Sparkles } from "lucide-react";
import { useI18n } from "../i18n/useI18n";

interface EmptyStateProps {
  variant: "empty" | "no-results";
  onAdd: () => void;
  onClearFilters: () => void;
}

export function EmptyState({ variant, onAdd, onClearFilters }: EmptyStateProps) {
  const { t } = useI18n();

  if (variant === "no-results") {
    return (
      <div className="flex flex-col items-center justify-center rounded-[1.5rem] border border-dashed border-paper-line bg-paper-card/60 px-6 py-14 text-center">
        <span className="flex h-14 w-14 items-center justify-center rounded-full border border-paper-line bg-paper text-ink-soft">
          <SearchX className="h-6 w-6" aria-hidden="true" />
        </span>
        <h2 className="mt-4 font-serif text-2xl font-semibold tracking-tight text-ink">{t("empty.noResults.title")}</h2>
        <p className="mt-1 max-w-sm text-sm text-ink-soft">{t("empty.noResults.description")}</p>
        <button type="button" onClick={onClearFilters} className="btn-secondary mt-5">
          {t("empty.noResults.action")}
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center rounded-[1.5rem] border border-dashed border-paper-line bg-paper-card/60 px-6 py-16 text-center">
      <span className="flex h-16 w-16 items-center justify-center rounded-full border border-accent/25 bg-accent-soft text-accent">
        <Sparkles className="h-7 w-7" aria-hidden="true" />
      </span>
      <h2 className="mt-5 font-serif text-2xl font-semibold tracking-tight text-ink">{t("empty.list.title")}</h2>
      <p className="mt-1 max-w-sm text-sm text-ink-soft">{t("empty.list.description")}</p>
      <button type="button" onClick={onAdd} className="btn-primary mt-6">
        <Plus className="h-4 w-4" aria-hidden="true" />
        {t("empty.list.action")}
      </button>
    </div>
  );
}
