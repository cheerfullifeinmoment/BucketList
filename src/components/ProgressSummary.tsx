import { useBucketList } from "../hooks/useBucketList";
import { useI18n } from "../i18n/useI18n";
import { ProgressRing } from "./ProgressRing";

export function ProgressSummary() {
  const { stats, lists } = useBucketList();
  const { t, formatCount } = useI18n();
  const hasItems = stats.total > 0;
  const summary = hasItems
    ? t(stats.total === 1 ? "progress.summary.one" : "progress.summary.other", {
        completed: stats.completed,
        total: stats.total,
        lists: formatCount("list", lists.length),
      })
    : t("progress.empty");

  return (
    <div className="flex items-center gap-3" aria-live="polite">
      <ProgressRing percent={stats.percent} size={40} strokeWidth={4} />
      <div className="leading-tight">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-ink-soft">{t("progress.overall")}</p>
        <p className="mt-0.5 flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
          <span className="font-serif text-2xl font-semibold leading-none tracking-tight text-ink tabular-nums">
            {stats.percent}%
          </span>
          <span className="text-xs text-ink-soft tabular-nums">{summary}</span>
        </p>
      </div>
    </div>
  );
}
