import { ListChecks, Pencil, Trash2 } from "lucide-react";
import { getCover } from "../constants/covers";
import { useI18n } from "../i18n/useI18n";
import type { BucketStats } from "../store/selectors";
import type { GoalList } from "../types";

interface ListCardProps {
  list: GoalList;
  stats: BucketStats;
  onOpen: (list: GoalList) => void;
  onEdit: (list: GoalList) => void;
  onDelete: (list: GoalList) => void;
}

export function ListCard({ list, stats, onOpen, onEdit, onDelete }: ListCardProps) {
  const { t, formatCount } = useI18n();
  const cover = getCover(list.cover);
  const progressText =
    stats.total === 0 ? t("list.noItems") : t("progress.counts", { completed: stats.completed, total: stats.total });

  return (
    <article className="group relative overflow-hidden rounded-3xl border border-slate-200/70 bg-white/85 shadow-[0_10px_40px_-24px_rgba(15,23,42,0.35)] backdrop-blur transition duration-300 hover:-translate-y-1 hover:shadow-[0_24px_60px_-28px_rgba(15,23,42,0.5)] motion-reduce:transition-none motion-reduce:hover:translate-y-0 dark:border-white/10 dark:bg-slate-900/70 dark:shadow-black/40">
      <div className="relative h-44 overflow-hidden sm:h-48">
        <img
          src={cover.src}
          alt=""
          className="h-full w-full object-cover transition duration-700 group-hover:scale-[1.06] motion-reduce:transition-none"
        />
        <div
          className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/15 to-transparent"
          aria-hidden="true"
        />
        <span className="absolute left-4 top-4 inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-slate-950/35 px-2.5 py-1 text-[11px] font-medium text-white backdrop-blur">
          <ListChecks className="h-3.5 w-3.5" aria-hidden="true" />
          {formatCount("item", stats.total)}
        </span>
        <div className="absolute bottom-4 left-5 right-5">
          <h3 className="break-words font-serif text-xl font-semibold tracking-tight text-white drop-shadow-sm sm:text-2xl">
            {list.title}
          </h3>
          {list.description && <p className="mt-1 line-clamp-1 text-sm text-white/75">{list.description}</p>}
        </div>
      </div>

      <div className="space-y-2.5 p-5">
        <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
          <span>{progressText}</span>
          <span className="font-semibold text-slate-700 dark:text-slate-200">{stats.percent}%</span>
        </div>
        <div
          className="h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-white/10"
          role="progressbar"
          aria-label={t("list.progressAria", { title: list.title })}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={stats.percent}
        >
          <div
            className="h-full rounded-full bg-gradient-to-r from-indigo-500 via-violet-500 to-fuchsia-500 transition-[width] duration-700 ease-out motion-reduce:transition-none"
            style={{ width: `${stats.percent}%` }}
          />
        </div>
      </div>

      <button
        type="button"
        onClick={() => onOpen(list)}
        aria-label={t("list.openAria", { title: list.title })}
        className="absolute inset-0 z-10 rounded-3xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-950"
      />

      <div className="absolute right-3 top-3 z-20 flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => onEdit(list)}
          aria-label={t("list.editAria", { title: list.title })}
          title={t("list.edit")}
          className="flex h-8 w-8 items-center justify-center rounded-full border border-white/20 bg-slate-950/35 text-white backdrop-blur transition hover:bg-slate-950/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80"
        >
          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => onDelete(list)}
          aria-label={t("list.deleteAria", { title: list.title })}
          title={t("list.delete")}
          className="flex h-8 w-8 items-center justify-center rounded-full border border-white/20 bg-slate-950/35 text-white backdrop-blur transition hover:bg-rose-600/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80"
        >
          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>
    </article>
  );
}
