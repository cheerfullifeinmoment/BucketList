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
    <div className="flex items-center gap-4" aria-live="polite">
      <ProgressRing percent={stats.percent} size={64} strokeWidth={5} />
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-ink-soft">{t("progress.overall")}</p>
        <p className="mt-1 font-serif text-3xl font-semibold leading-none tracking-tight text-ink tabular-nums sm:text-4xl">
          {stats.percent}%
        </p>
        <p className="mt-1.5 text-sm text-ink-soft tabular-nums">{summary}</p>
      </div>
    </div>
  );
}
