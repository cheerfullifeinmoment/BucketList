import { useBucketList } from "../hooks/useBucketList";
import { ProgressRing } from "./ProgressRing";

export function ProgressSummary() {
  const { stats, lists } = useBucketList();
  const hasItems = stats.total > 0;

  return (
    <div
      className="flex w-full items-center gap-5 rounded-3xl border border-white/15 bg-white/10 px-5 py-4 shadow-lg shadow-slate-950/10 backdrop-blur-md md:w-auto md:shrink-0"
      aria-live="polite"
    >
      <ProgressRing percent={stats.percent} size={72} strokeWidth={7} tone="inverse" />
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-white/65">Overall progress</p>
        <p className="mt-0.5 text-3xl font-semibold tracking-tight text-white">{stats.percent}%</p>
        <p className="text-xs text-white/75">
          {hasItems
            ? `${stats.completed} of ${stats.total} items done · ${lists.length} ${lists.length === 1 ? "list" : "lists"}`
            : "No items yet — create a list to begin"}
        </p>
      </div>
    </div>
  );
}
