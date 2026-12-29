import { useRef, useState, type ChangeEvent } from "react";
import { Download, Upload, X } from "lucide-react";
import { useBucketList } from "../hooks/useBucketList";
import { translate, type TranslationKey } from "../i18n/translations";
import { useI18n } from "../i18n/useI18n";
import { parseImportedState, serializeBackup } from "../store/storage";
import type { PersistedState } from "../types";
import { ConfirmDialog } from "./ConfirmDialog";

interface DataActionsProps {
  onAnnounce: (message: string) => void;
  /** Called after a backup has replaced the current data, e.g. to reset the view. */
  onImported?: () => void;
}

// Comfortably above what localStorage can hold (~5 MB), so any backup this app
// can export (pretty-printed) fits; still guards against pathological files.
const MAX_BACKUP_BYTES = 20 * 1024 * 1024;

const buttonClass =
  "inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white backdrop-blur-md transition hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80";

export function DataActions({ onAnnounce, onImported }: DataActionsProps) {
  const { lists, items, theme, language, dispatch } = useBucketList();
  const { t, formatCount } = useI18n();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [pendingImport, setPendingImport] = useState<PersistedState | null>(null);
  const [errorKey, setErrorKey] = useState<TranslationKey | null>(null);

  const handleExport = () => {
    try {
      const state: PersistedState = { version: 4, lists, items, theme, language };
      const blob = new Blob([serializeBackup(state)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `bucketlist-${new Date().toISOString().slice(0, 10)}.json`;
      link.style.display = "none";
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      onAnnounce(
        t("data.exportAnnounce", {
          items: formatCount("item", items.length),
          lists: formatCount("list", lists.length),
        }),
      );
    } catch {
      setErrorKey("data.exportError");
    }
  };

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setErrorKey(null);
    if (typeof file.size === "number" && file.size > MAX_BACKUP_BYTES) {
      setErrorKey("data.tooLarge");
      return;
    }

    try {
      // v1/v2 backups have no language field, so they keep the current UI language.
      const imported = parseImportedState(JSON.parse(await file.text()), language);
      if (!imported) {
        setErrorKey("data.invalidBackup");
        return;
      }
      setPendingImport(imported);
    } catch {
      setErrorKey("data.invalidBackup");
    }
  };

  const confirmImport = () => {
    if (!pendingImport) return;
    // A newer backup may carry a different language; announce the result in the
    // language the UI is about to switch to.
    const nextLanguage = pendingImport.language;
    const countIn = (unit: "item" | "list", value: number) => {
      const key =
        unit === "item"
          ? value === 1
            ? "unit.item.one"
            : "unit.item.other"
          : value === 1
            ? "unit.list.one"
            : "unit.list.other";
      return translate(nextLanguage, key, { count: value });
    };
    const importedItems = countIn("item", pendingImport.items.length);
    const importedLists = countIn("list", pendingImport.lists.length);
    dispatch({ type: "IMPORT_STATE", payload: pendingImport });
    setPendingImport(null);
    onImported?.();
    onAnnounce(translate(nextLanguage, "data.importAnnounce", { items: importedItems, lists: importedLists }));
  };

  const buildImportMessage = (): string => {
    if (!pendingImport) return "";
    const incoming = `${formatCount("list", pendingImport.lists.length)} (${formatCount("item", pendingImport.items.length)})`;
    if (lists.length === 0 && items.length === 0) {
      return t("data.importMessageEmpty", { incoming });
    }
    return t("data.importMessage", {
      lists: formatCount("list", lists.length),
      items: formatCount("item", items.length),
      incoming,
    });
  };

  return (
    <>
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={handleExport}
          aria-label={t("data.exportAria")}
          title={t("data.exportTitle")}
          className={buttonClass}
        >
          <Download className="h-5 w-5" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          aria-label={t("data.importAria")}
          title={t("data.importTitle")}
          className={buttonClass}
        >
          <Upload className="h-5 w-5" aria-hidden="true" />
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept="application/json,.json"
          onChange={handleFileChange}
          className="hidden"
          data-testid="import-file-input"
        />
      </div>

      {errorKey && (
        <div
          role="alert"
          className="fixed bottom-4 right-4 z-50 flex max-w-sm items-center gap-3 rounded-2xl border border-red-200 bg-red-50/95 px-4 py-3 text-sm text-red-800 shadow-xl backdrop-blur dark:border-red-900 dark:bg-red-950/95 dark:text-red-200"
        >
          <span>{t(errorKey)}</span>
          <button
            type="button"
            onClick={() => setErrorKey(null)}
            aria-label={t("common.dismissError")}
            className="rounded-lg p-1 hover:bg-red-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500 dark:hover:bg-red-900"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}

      <ConfirmDialog
        open={pendingImport !== null}
        title={t("confirm.import.title")}
        message={buildImportMessage()}
        confirmLabel={t("confirm.import.confirm")}
        onConfirm={confirmImport}
        onCancel={() => setPendingImport(null)}
      />
    </>
  );
}
