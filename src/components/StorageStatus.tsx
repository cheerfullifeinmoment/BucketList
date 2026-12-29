import { ShieldAlert, ShieldCheck } from "lucide-react";
import { useBucketList } from "../hooks/useBucketList";
import { usePersistentStorage } from "../hooks/usePersistentStorage";
import { useI18n } from "../i18n/useI18n";

export function StorageStatus() {
  const { storageError } = useBucketList();
  const { status } = usePersistentStorage();
  const { t } = useI18n();

  if (storageError) {
    return (
      <div
        role="alert"
        className="flex items-start gap-2 rounded-2xl border border-amber-300/80 bg-amber-50/90 px-4 py-3 text-sm text-amber-900 shadow-sm backdrop-blur dark:border-amber-700/60 dark:bg-amber-950/50 dark:text-amber-200"
      >
        <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        <p>{t("storage.saveError")}</p>
      </div>
    );
  }

  // Persistent storage is a best-effort enhancement: Chrome decides silently
  // from site engagement and often declines on a fresh or local origin. That
  // is not a save failure, so stay quiet unless the browser actually granted it.
  if (status !== "persisted") return null;

  return (
    <div className="inline-flex max-w-full flex-wrap items-center gap-x-2 gap-y-1 rounded-full border border-paper-line bg-paper-card/80 px-4 py-2 text-xs text-ink-soft">
      <ShieldCheck className="h-4 w-4 shrink-0 text-moss" aria-hidden="true" />
      <span>{t("storage.protected")}</span>
    </div>
  );
}
