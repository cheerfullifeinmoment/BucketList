import { Plus, SearchX, Sparkles } from "lucide-react";

interface EmptyStateProps {
  variant: "empty" | "no-results";
  onAdd: () => void;
  onClearFilters: () => void;
}

export function EmptyState({ variant, onAdd, onClearFilters }: EmptyStateProps) {
  if (variant === "no-results") {
    return (
      <div className="flex flex-col items-center justify-center rounded-[2rem] border border-dashed border-slate-300 bg-white/60 px-6 py-14 text-center backdrop-blur dark:border-white/15 dark:bg-white/[0.03]">
        <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-500 dark:bg-white/5 dark:text-slate-400">
          <SearchX className="h-7 w-7" aria-hidden="true" />
        </span>
        <h2 className="mt-4 font-serif text-xl font-semibold text-slate-900 dark:text-white">
          No items match your filters
        </h2>
        <p className="mt-1 max-w-sm text-sm text-slate-600 dark:text-slate-400">
          Try a different search or clear your filters to see everything again.
        </p>
        <button
          type="button"
          onClick={onClearFilters}
          className="mt-5 rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:border-white/10 dark:bg-white/5 dark:text-slate-200 dark:hover:bg-white/10"
        >
          Clear filters
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center rounded-[2rem] border border-dashed border-indigo-200/80 bg-white/60 px-6 py-16 text-center backdrop-blur dark:border-indigo-400/20 dark:bg-white/[0.03]">
      <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 via-violet-500 to-fuchsia-500 text-white shadow-lg shadow-indigo-500/25">
        <Sparkles className="h-8 w-8" aria-hidden="true" />
      </span>
      <h2 className="mt-5 font-serif text-xl font-semibold text-slate-900 dark:text-white">
        This list is waiting for its first item
      </h2>
      <p className="mt-1 max-w-sm text-sm text-slate-600 dark:text-slate-400">
        Add a movie, a place, or a goal you want to remember — progress starts counting as soon as it&apos;s in.
      </p>
      <button
        type="button"
        onClick={onAdd}
        className="mt-6 inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-indigo-600 to-violet-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-600/25 transition hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-950"
      >
        <Plus className="h-4 w-4" aria-hidden="true" />
        Add your first item
      </button>
    </div>
  );
}
