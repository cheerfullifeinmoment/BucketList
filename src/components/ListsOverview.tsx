import { ListPlus, Plus } from "lucide-react";
import { useMemo } from "react";
import type { TranslationKey } from "../i18n/translations";
import { useI18n } from "../i18n/useI18n";
import { selectListsWithStats, selectStats } from "../store/selectors";
import type { BucketItem, GoalList } from "../types";
import { ListCard } from "./ListCard";

interface ListsOverviewProps {
  lists: GoalList[];
  items: BucketItem[];
  onCreate: () => void;
  onOpen: (list: GoalList) => void;
  onEdit: (list: GoalList) => void;
  onDelete: (list: GoalList) => void;
}

const IDEA_KEYS: TranslationKey[] = ["lists.empty.idea1", "lists.empty.idea2", "lists.empty.idea3"];

export function ListsOverview({ lists, items, onCreate, onOpen, onEdit, onDelete }: ListsOverviewProps) {
  const { t, formatCount } = useI18n();
  const summaries = useMemo(() => selectListsWithStats(lists, items), [lists, items]);
  const overall = useMemo(() => selectStats(items), [items]);

  return (
    <section aria-labelledby="lists-heading" className="mt-9">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-indigo-600 dark:text-indigo-400">
            {t("list.collections")}
          </p>
          <h2
            id="lists-heading"
            className="mt-1 font-serif text-3xl font-semibold tracking-tight text-slate-900 dark:text-white"
          >
            {t("list.heading")}
          </h2>
          <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
            {t("list.summary", {
              lists: formatCount("list", lists.length),
              items: formatCount("item", overall.total),
              completed: overall.completed,
            })}
          </p>
        </div>
        {lists.length > 0 && (
          <button
            type="button"
            onClick={onCreate}
            className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-indigo-600 to-violet-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-600/25 transition hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-950"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            {t("list.new")}
          </button>
        )}
      </div>

      {lists.length === 0 ? (
        <div className="relative mt-6 overflow-hidden rounded-[2rem] border border-dashed border-indigo-200/80 bg-white/70 px-6 py-14 text-center shadow-sm backdrop-blur dark:border-indigo-400/20 dark:bg-white/[0.03]">
          <div
            className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full bg-gradient-to-br from-indigo-300/40 via-violet-300/30 to-amber-200/30 blur-3xl dark:from-indigo-500/20 dark:via-violet-500/10 dark:to-amber-400/10"
            aria-hidden="true"
          />
          <div className="relative">
            <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 via-violet-500 to-fuchsia-500 text-white shadow-lg shadow-indigo-500/30">
              <ListPlus className="h-8 w-8" aria-hidden="true" />
            </span>
            <h3 className="mt-5 font-serif text-2xl font-semibold text-slate-900 dark:text-white">
              {t("lists.empty.title")}
            </h3>
            <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              {t("lists.empty.description")}
            </p>
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
              {IDEA_KEYS.map((key) => (
                <span
                  key={key}
                  className="rounded-full border border-slate-200/80 bg-white/80 px-3 py-1 text-xs text-slate-500 dark:border-white/10 dark:bg-white/5 dark:text-slate-400"
                >
                  {t(key)}
                </span>
              ))}
            </div>
            <button
              type="button"
              onClick={onCreate}
              className="mt-6 inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-indigo-600 to-violet-600 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-600/25 transition hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-950"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              {t("lists.empty.cta")}
            </button>
          </div>
        </div>
      ) : (
        <ul className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {summaries.map(({ list, stats }) => (
            <li key={list.id} className="card-in">
              <ListCard list={list} stats={stats} onOpen={onOpen} onEdit={onEdit} onDelete={onDelete} />
            </li>
          ))}
          <li className="min-h-[16rem]">
            <button
              type="button"
              onClick={onCreate}
              className="group flex h-full min-h-[16rem] w-full flex-col items-center justify-center gap-3 rounded-3xl border border-dashed border-slate-300 bg-white/50 p-6 text-center backdrop-blur transition hover:-translate-y-1 hover:border-indigo-300 hover:bg-white/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 motion-reduce:transition-none motion-reduce:hover:translate-y-0 dark:border-white/15 dark:bg-white/[0.02] dark:hover:border-indigo-400/40 dark:hover:bg-white/[0.05]"
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-indigo-50 text-indigo-600 transition group-hover:scale-110 dark:bg-indigo-500/10 dark:text-indigo-300">
                <Plus className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="text-sm font-semibold text-slate-700 dark:text-slate-200">{t("list.new")}</span>
              <span className="max-w-[13rem] text-xs text-slate-500 dark:text-slate-400">
                {t("list.newTileDescription")}
              </span>
            </button>
          </li>
        </ul>
      )}
    </section>
  );
}
