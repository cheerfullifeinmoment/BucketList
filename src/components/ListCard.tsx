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
    <article className="group relative overflow-hidden rounded-[1.5rem] border border-paper-line bg-paper-card p-3 shadow-paper transition duration-300 hover:-translate-y-1 hover:shadow-paper-lg motion-reduce:transition-none motion-reduce:hover:translate-y-0">
      <div className="relative aspect-[16/10] overflow-hidden rounded-[1.05rem] bg-paper-deep">
        <img
          src={cover.src}
          alt=""
          className="absolute inset-0 h-full w-full object-cover transition duration-700 group-hover:scale-[1.04] motion-reduce:transition-none"
        />
        <div className="pointer-events-none absolute inset-0 ring-1 ring-inset ring-ink/10" aria-hidden="true" />
        <span className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full border border-paper-line/70 bg-paper-card/90 px-2.5 py-1 text-xs font-medium text-ink shadow-sm backdrop-blur-sm">
          <ListChecks className="h-3.5 w-3.5" aria-hidden="true" />
          {formatCount("item", stats.total)}
        </span>
      </div>

      <div className="px-2 pb-2 pt-4">
        <div className="flex items-start justify-between gap-4">
          <h3 className="min-w-0 break-words text-balance font-serif text-2xl font-semibold leading-tight tracking-[-0.02em] text-ink">
            {list.title}
          </h3>
          <span className="shrink-0 font-serif text-2xl font-semibold leading-tight text-accent tabular-nums">
            {stats.percent}%
          </span>
        </div>
        {list.description && (
          <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-ink-soft">{list.description}</p>
        )}

        <div className="mt-4 space-y-2">
          <div className="text-xs font-medium text-ink-soft">{progressText}</div>
          <div
            className="h-1.5 overflow-hidden rounded-full bg-ink/10"
            role="progressbar"
            aria-label={t("list.progressAria", { title: list.title })}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={stats.percent}
          >
            <div
              className="h-full rounded-full bg-accent transition-[width] duration-700 ease-out motion-reduce:transition-none"
              style={{ width: `${stats.percent}%` }}
            />
          </div>
        </div>
      </div>

      <button
        type="button"
        onClick={() => onOpen(list)}
        aria-label={t("list.openAria", { title: list.title })}
        className="absolute inset-0 z-10 rounded-[1.5rem] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-paper"
      />

      <div className="absolute right-5 top-5 z-20 flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => onEdit(list)}
          aria-label={t("list.editAria", { title: list.title })}
          title={t("list.edit")}
          className="icon-button h-8 w-8 bg-paper-card/90 backdrop-blur-sm active:scale-95"
        >
          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => onDelete(list)}
          aria-label={t("list.deleteAria", { title: list.title })}
          title={t("list.delete")}
          className="icon-button h-8 w-8 bg-paper-card/90 backdrop-blur-sm hover:border-red-700/30 hover:bg-red-50 hover:text-red-700 active:scale-95 dark:hover:bg-red-950/60 dark:hover:text-red-300"
        >
          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>
    </article>
  );
}
