import { ShieldAlert, ShieldCheck } from "lucide-react";
import { useBucketList } from "../hooks/useBucketList";
import { usePersistentStorage } from "../hooks/usePersistentStorage";

export function StorageStatus() {
  const { storageError } = useBucketList();
  const { status } = usePersistentStorage();

  if (storageError) {
    return (
      <div
        role="alert"
        className="flex items-start gap-2 rounded-2xl border border-amber-300/80 bg-amber-50/90 px-4 py-3 text-sm text-amber-900 shadow-sm backdrop-blur dark:border-amber-700/60 dark:bg-amber-950/50 dark:text-amber-200"
      >
        <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        <p>
          Changes can&apos;t be saved in this browser right now — they only live in this tab. Export a JSON backup so
          you don&apos;t lose them.
        </p>
      </div>
    );
  }

  // Persistent storage is a best-effort enhancement: Chrome decides silently
  // from site engagement and often declines on a fresh or local origin. That
  // is not a save failure, so stay quiet unless the browser actually granted it.
  if (status !== "persisted") return null;

  return (
    <div className="inline-flex max-w-full flex-wrap items-center gap-x-2 gap-y-1 rounded-full border border-white/70 bg-white/70 px-4 py-2 text-xs text-slate-600 shadow-sm shadow-slate-900/5 backdrop-blur-md dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-300">
      <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
      <span>Browser storage protected from automatic cleanup.</span>
    </div>
  );
}
