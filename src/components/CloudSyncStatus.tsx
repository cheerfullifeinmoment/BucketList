import { Check, Cloud, CloudAlert, CloudOff, CloudUpload } from "lucide-react";
import { useBucketList } from "../hooks/useBucketList";
import type { CloudSyncStatus as CloudSyncStatusValue } from "../store/cloudSync";
import type { TranslationKey } from "../i18n/translations";
import { useI18n } from "../i18n/useI18n";

interface CloudSyncStatusProps {
  /** Show the short status text even on narrow screens, where space allows. */
  showTextOnMobile?: boolean;
}

const LABEL_KEYS: Record<CloudSyncStatusValue, TranslationKey> = {
  checking: "cloud.status.checking",
  unavailable: "cloud.status.unavailable",
  synced: "cloud.status.synced",
  syncing: "cloud.status.syncing",
  offline: "cloud.status.offline",
  conflict: "cloud.status.conflict",
  error: "cloud.status.error",
};

const SHORT_LABEL_KEYS: Record<CloudSyncStatusValue, TranslationKey> = {
  checking: "cloud.status.short.checking",
  unavailable: "cloud.status.short.unavailable",
  synced: "cloud.status.short.synced",
  syncing: "cloud.status.short.syncing",
  offline: "cloud.status.short.offline",
  conflict: "cloud.status.short.conflict",
  error: "cloud.status.short.error",
};

const TONE_CLASSES: Record<CloudSyncStatusValue, string> = {
  checking: "border-paper-line bg-paper-card/80 text-ink-soft",
  unavailable: "border-paper-line bg-paper-card/80 text-ink-soft",
  synced: "border-moss/30 bg-moss-soft/70 text-moss",
  syncing: "border-accent/30 bg-accent-soft/70 text-accent-strong",
  offline:
    "border-amber-300/80 bg-amber-50/85 text-amber-800 dark:border-amber-700/60 dark:bg-amber-950/45 dark:text-amber-200",
  conflict: "border-accent/40 bg-accent-soft/80 text-accent-strong",
  error: "border-red-300 bg-red-50/90 text-red-700 dark:border-red-800 dark:bg-red-950/45 dark:text-red-300",
};

function StatusIcon({ status }: { status: CloudSyncStatusValue }) {
  const iconClass = "h-[18px] w-[18px]";

  if (status === "synced") {
    return (
      <span className="relative inline-flex h-[18px] w-[18px] shrink-0" aria-hidden="true">
        <Cloud className={iconClass} />
        <span className="absolute -bottom-1 -right-1 inline-flex h-3.5 w-3.5 items-center justify-center rounded-full bg-moss text-paper">
          <Check className="h-2.5 w-2.5" strokeWidth={3} />
        </span>
      </span>
    );
  }

  if (status === "syncing" || status === "checking") {
    return <CloudUpload className={`${iconClass} shrink-0 animate-pulse`} aria-hidden="true" />;
  }

  if (status === "offline" || status === "unavailable") {
    return <CloudOff className={`${iconClass} shrink-0`} aria-hidden="true" />;
  }

  return <CloudAlert className={`${iconClass} shrink-0`} aria-hidden="true" />;
}

export function CloudSyncStatus({ showTextOnMobile = false }: CloudSyncStatusProps) {
  const { cloudSync } = useBucketList();
  const { t } = useI18n();
  const { status } = cloudSync;
  const label = t(LABEL_KEYS[status]);

  return (
    <span
      role="status"
      aria-live="polite"
      aria-label={label}
      title={label}
      className={[
        "inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-full border text-xs font-semibold transition-colors duration-200 sm:w-auto sm:min-w-[7.5rem] sm:px-3.5",
        showTextOnMobile ? "w-auto px-3.5" : "w-10 px-0",
        TONE_CLASSES[status],
      ].join(" ")}
    >
      <StatusIcon status={status} />
      <span className={showTextOnMobile ? "inline" : "hidden sm:inline"}>{t(SHORT_LABEL_KEYS[status])}</span>
    </span>
  );
}
