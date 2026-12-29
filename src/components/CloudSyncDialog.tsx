import { useBucketList } from "../hooks/useBucketList";
import { useI18n } from "../i18n/useI18n";

export function CloudSyncDialog() {
  const { lists, items, cloudSync } = useBucketList();
  const { t, formatCount } = useI18n();
  const { conflict, resolveConflict } = cloudSync;
  if (!conflict) return null;

  const remote = conflict.remote.state;
  const isFirstSync = conflict.kind === "first-sync";

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="cloud-conflict-title"
        aria-describedby="cloud-conflict-message"
        className="w-full max-w-lg rounded-3xl border border-white/60 bg-white p-6 shadow-2xl dark:border-white/10 dark:bg-slate-900"
      >
        <h2 id="cloud-conflict-title" className="font-serif text-xl font-semibold text-slate-900 dark:text-white">
          {t(isFirstSync ? "cloud.conflict.firstTitle" : "cloud.conflict.updateTitle")}
        </h2>
        <p id="cloud-conflict-message" className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
          {t(isFirstSync ? "cloud.conflict.firstMessage" : "cloud.conflict.updateMessage")}
        </p>
        <p className="mt-4 rounded-xl bg-slate-50 px-3 py-2.5 text-xs leading-relaxed text-slate-600 dark:bg-white/5 dark:text-slate-300">
          {t("cloud.conflict.detail", {
            cloudLists: formatCount("list", remote.lists.length),
            cloudItems: formatCount("item", remote.items.length),
            localLists: formatCount("list", lists.length),
            localItems: formatCount("item", items.length),
          })}
        </p>
        <div className="mt-6 flex flex-wrap justify-end gap-3">
          <button
            type="button"
            autoFocus
            onClick={() => resolveConflict("cloud")}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            {t("cloud.conflict.keepCloud")}
          </button>
          <button
            type="button"
            onClick={() => resolveConflict("local")}
            className="rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-900"
          >
            {t("cloud.conflict.keepLocal")}
          </button>
        </div>
      </div>
    </div>
  );
}
