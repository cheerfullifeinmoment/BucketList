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
    <div
      className="flex w-full items-center gap-5 rounded-3xl border border-white/15 bg-white/10 px-5 py-4 shadow-lg shadow-slate-950/10 backdrop-blur-md md:w-auto md:shrink-0"
      aria-live="polite"
    >
      <ProgressRing percent={stats.percent} size={72} strokeWidth={7} tone="inverse" />
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-white/65">{t("progress.overall")}</p>
        <p className="mt-0.5 text-3xl font-semibold tracking-tight text-white">{stats.percent}%</p>
        <p className="text-xs text-white/75">{summary}</p>
      </div>
    </div>
  );
}
