import { Cloud, CloudOff } from "lucide-react";
import { useBucketList } from "../hooks/useBucketList";
import type { CloudSyncStatus as CloudSyncStatusValue } from "../store/cloudSync";
import type { TranslationKey } from "../i18n/translations";
import { useI18n } from "../i18n/useI18n";

const LABEL_KEYS: Record<Exclude<CloudSyncStatusValue, "checking" | "unavailable">, TranslationKey> = {
  synced: "cloud.status.synced",
  syncing: "cloud.status.syncing",
  offline: "cloud.status.offline",
  conflict: "cloud.status.conflict",
  error: "cloud.status.error",
};

export function CloudSyncStatus() {
  const { cloudSync } = useBucketList();
  const { t } = useI18n();
  const { status } = cloudSync;
  if (status === "unavailable" || status === "checking") return null;

  const label = t(LABEL_KEYS[status]);
  const isProblem = status === "offline" || status === "conflict" || status === "error";
  const problemTone =
    status === "offline"
      ? "text-amber-700 dark:text-amber-300"
      : status === "conflict"
        ? "text-accent"
        : "text-red-600 dark:text-red-400";

  return (
    <span role="status" aria-live="polite" aria-label={label} title={label} className="icon-button">
      {isProblem ? (
        <CloudOff className={`h-[18px] w-[18px] ${problemTone}`} aria-hidden="true" />
      ) : (
        <Cloud
          className={`h-[18px] w-[18px] ${status === "synced" ? "text-moss" : "animate-pulse text-ink-faint"}`}
          aria-hidden="true"
        />
      )}
    </span>
  );
}
