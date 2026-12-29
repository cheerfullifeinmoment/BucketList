import { useRef, useState, type ChangeEvent } from "react";
import { Download, Upload, X } from "lucide-react";
import { useBucketList } from "../hooks/useBucketList";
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
const INVALID_BACKUP_MESSAGE = "That file isn't a valid BucketList backup.";

const buttonClass =
  "inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white backdrop-blur-md transition hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80";

function itemsLabel(count: number): string {
  return `${count} ${count === 1 ? "item" : "items"}`;
}

function listsLabel(count: number): string {
  return `${count} ${count === 1 ? "list" : "lists"}`;
}

function buildImportMessage(
  currentLists: number,
  currentItems: number,
  importedLists: number,
  importedItems: number,
): string {
  const incoming = `${listsLabel(importedLists)} (${itemsLabel(importedItems)})`;
  if (currentLists === 0 && currentItems === 0) {
    return `This will replace your current data with ${incoming} from the backup.`;
  }
  return `This will replace your current ${listsLabel(currentLists)} (${itemsLabel(currentItems)}) with ${incoming} from the backup.`;
}

export function DataActions({ onAnnounce, onImported }: DataActionsProps) {
  const { lists, items, theme, dispatch } = useBucketList();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [pendingImport, setPendingImport] = useState<PersistedState | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleExport = () => {
    try {
      const state: PersistedState = { version: 2, lists, items, theme };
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
      onAnnounce(`Exported ${itemsLabel(items.length)} in ${listsLabel(lists.length)} to a backup file.`);
    } catch {
      setError("Couldn't export a backup. Please try again.");
    }
  };

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setError(null);
    if (typeof file.size === "number" && file.size > MAX_BACKUP_BYTES) {
      setError("That backup file is too large to import.");
      return;
    }

    try {
      const imported = parseImportedState(JSON.parse(await file.text()));
      if (!imported) {
        setError(INVALID_BACKUP_MESSAGE);
        return;
      }
      setPendingImport(imported);
    } catch {
      setError(INVALID_BACKUP_MESSAGE);
    }
  };

  const confirmImport = () => {
    if (!pendingImport) return;
    const importedItems = pendingImport.items.length;
    const importedLists = pendingImport.lists.length;
    dispatch({ type: "IMPORT_STATE", payload: pendingImport });
    setPendingImport(null);
    onImported?.();
    onAnnounce(`Imported ${itemsLabel(importedItems)} in ${listsLabel(importedLists)} from backup.`);
  };

  return (
    <>
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={handleExport}
          aria-label="Export data as JSON"
          title="Export backup"
          className={buttonClass}
        >
          <Download className="h-5 w-5" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          aria-label="Import data from JSON"
          title="Import backup"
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

      {error && (
        <div
          role="alert"
          className="fixed bottom-4 right-4 z-50 flex max-w-sm items-center gap-3 rounded-2xl border border-red-200 bg-red-50/95 px-4 py-3 text-sm text-red-800 shadow-xl backdrop-blur dark:border-red-900 dark:bg-red-950/95 dark:text-red-200"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={() => setError(null)}
            aria-label="Dismiss error"
            className="rounded-lg p-1 hover:bg-red-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500 dark:hover:bg-red-900"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}

      <ConfirmDialog
        open={pendingImport !== null}
        title="Import this backup?"
        message={
          pendingImport
            ? buildImportMessage(lists.length, items.length, pendingImport.lists.length, pendingImport.items.length)
            : ""
        }
        confirmLabel="Import"
        onConfirm={confirmImport}
        onCancel={() => setPendingImport(null)}
      />
    </>
  );
}
