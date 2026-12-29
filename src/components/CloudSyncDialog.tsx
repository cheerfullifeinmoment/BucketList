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
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm">
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="cloud-conflict-title"
        aria-describedby="cloud-conflict-message"
        className="w-full max-w-lg rounded-[1.5rem] border border-paper-line/80 bg-paper-card p-6 shadow-modal  "
      >
        <h2 id="cloud-conflict-title" className="text-balance font-serif text-xl font-semibold text-ink ">
          {t(isFirstSync ? "cloud.conflict.firstTitle" : "cloud.conflict.updateTitle")}
        </h2>
        <p id="cloud-conflict-message" className="mt-2 text-sm leading-relaxed text-ink-soft ">
          {t(isFirstSync ? "cloud.conflict.firstMessage" : "cloud.conflict.updateMessage")}
        </p>
        <p className="mt-4 whitespace-pre-line rounded-2xl border border-paper-line/70 bg-paper-card/70 px-3.5 py-3 text-xs leading-relaxed text-ink-soft   ">
          {t("cloud.conflict.detail", {
            cloudLists: formatCount("list", remote.lists.length),
            cloudItems: formatCount("item", remote.items.length),
            localLists: formatCount("list", lists.length),
            localItems: formatCount("item", items.length),
          })}
        </p>
        <div className="mt-6 flex flex-wrap justify-end gap-3">
          <button type="button" autoFocus onClick={() => resolveConflict("cloud")} className="btn-secondary">
            {t("cloud.conflict.keepCloud")}
          </button>
          <button type="button" onClick={() => resolveConflict("local")} className="btn-primary px-4 py-2">
            {t("cloud.conflict.keepLocal")}
          </button>
        </div>
      </div>
    </div>
  );
}
