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
        className="fixed bottom-4 right-4 z-50 flex w-[calc(100%-2rem)] max-w-sm items-start gap-2 rounded-2xl border border-amber-300/80 bg-amber-50/95 px-4 py-3 text-sm text-amber-900 shadow-modal backdrop-blur dark:border-amber-700/60 dark:bg-amber-950/95 dark:text-amber-200"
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

  const label = t("storage.protected");

  return (
    <span className="icon-button" role="status" aria-live="polite" aria-label={label} title={label}>
      <ShieldCheck className="h-[18px] w-[18px] text-moss" aria-hidden="true" />
      <span className="sr-only">{label}</span>
    </span>
  );
}
