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

  return (
    <span
      role="status"
      aria-live="polite"
      aria-label={label}
      title={label}
      className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white backdrop-blur-md"
    >
      {isProblem ? (
        <CloudOff
          className={`h-4 w-4 ${status === "offline" ? "text-amber-200" : "text-rose-200"}`}
          aria-hidden="true"
        />
      ) : (
        <Cloud className={`h-4 w-4 ${status === "synced" ? "text-emerald-200" : "animate-pulse"}`} aria-hidden="true" />
      )}
    </span>
  );
}
