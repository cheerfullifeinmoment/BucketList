import { X } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { PRIORITIES, PRIORITY_LABEL_KEYS } from "../constants/priorities";
import { useI18n } from "../i18n/useI18n";
import type { BucketItem, ItemDraft, ItemProgress, Priority } from "../types";

interface ListOption {
  id: string;
  title: string;
}

interface AddItemDialogProps {
  open: boolean;
  mode: "add" | "edit";
  initialValue?: BucketItem;
  lists: ListOption[];
  defaultListId?: string;
  onClose: () => void;
  onSubmit: (values: ItemDraft) => void;
}

interface FormErrors {
  title?: string;
  description?: string;
  listId?: string;
  progress?: string;
}

function inputClass(hasError: boolean): string {
  return [
    "mt-1 block w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-slate-900 shadow-sm transition placeholder:text-slate-400 focus:outline-none focus:ring-2 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500",
    hasError
      ? "border-red-400 focus:border-red-500 focus:ring-red-500/30 dark:border-red-500"
      : "border-slate-200 focus:border-indigo-500 focus:ring-indigo-500/30 dark:border-slate-700",
  ].join(" ");
}

function parseOptionalNumber(value: string): number | undefined {
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  const parsed = Number(trimmed);
  return Number.isFinite(parsed) ? parsed : Number.NaN;
}

export function AddItemDialog({
  open,
  mode,
  initialValue,
  lists,
  defaultListId,
  onClose,
  onSubmit,
}: AddItemDialogProps) {
  const { t } = useI18n();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [listId, setListId] = useState("");
  const [priority, setPriority] = useState<Priority>("medium");
  const [targetDate, setTargetDate] = useState("");
  const [startValue, setStartValue] = useState("");
  const [endValue, setEndValue] = useState("");
  const [currentValue, setCurrentValue] = useState("");
  const [errors, setErrors] = useState<FormErrors>({});

  const dialogRef = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLInputElement>(null);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  });

  useEffect(() => {
    if (!open) return;
    setTitle(initialValue?.title ?? "");
    setDescription(initialValue?.description ?? "");
    setListId(initialValue?.listId ?? defaultListId ?? lists[0]?.id ?? "");
    setPriority(initialValue?.priority ?? "medium");
    setTargetDate(initialValue?.targetDate ?? "");
    const progress = initialValue?.progress;
    setStartValue(progress ? String(progress.start) : "");
    setEndValue(progress ? String(progress.end) : "");
    setCurrentValue(progress?.current !== undefined ? String(progress.current) : "");
    setErrors({});
  }, [open, initialValue, defaultListId, lists]);

  useEffect(() => {
    if (!open) return;
    const previouslyFocused = document.activeElement as HTMLElement | null;
    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden";
    titleRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.stopPropagation();
        onCloseRef.current();
        return;
      }
      if (event.key !== "Tab") return;
      const dialog = dialogRef.current;
      if (!dialog) return;
      const focusable = dialog.querySelectorAll<HTMLElement>(
        'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
      );
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = overflow;
      previouslyFocused?.focus();
    };
  }, [open]);

  if (!open) return null;

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmedTitle = title.trim();
    const trimmedDescription = description.trim();
    const nextErrors: FormErrors = {};

    if (!trimmedTitle) nextErrors.title = t("itemDialog.titleRequired");
    else if (trimmedTitle.length > 80) nextErrors.title = t("itemDialog.titleTooLong");
    if (trimmedDescription.length > 280) nextErrors.description = t("itemDialog.descriptionTooLong");
    if (!lists.some((list) => list.id === listId)) nextErrors.listId = t("itemDialog.listRequired");

    let progress: ItemProgress | undefined;
    const startNum = parseOptionalNumber(startValue);
    const endNum = parseOptionalNumber(endValue);
    const currentNum = parseOptionalNumber(currentValue);
    if (startNum !== undefined || endNum !== undefined || currentNum !== undefined) {
      if (startNum === undefined || endNum === undefined) {
        nextErrors.progress = t("itemDialog.progressRangeRequired");
      } else if (
        !Number.isFinite(startNum) ||
        !Number.isFinite(endNum) ||
        (currentNum !== undefined && !Number.isFinite(currentNum))
      ) {
        nextErrors.progress = t("itemDialog.progressInvalidNumber");
      } else if (endNum <= startNum) {
        nextErrors.progress = t("itemDialog.progressEndAfterStart");
      } else if (currentNum !== undefined && (currentNum < startNum || currentNum > endNum)) {
        nextErrors.progress = t("itemDialog.progressCurrentInRange");
      } else {
        progress = { start: startNum, end: endNum, ...(currentNum !== undefined ? { current: currentNum } : {}) };
      }
    }

    setErrors(nextErrors);
    if (nextErrors.title || nextErrors.description || nextErrors.listId || nextErrors.progress) return;

    onSubmit({
      listId,
      title: trimmedTitle,
      description: trimmedDescription || undefined,
      priority,
      targetDate: targetDate || undefined,
      ...(progress ? { progress } : {}),
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="item-dialog-title"
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl border border-white/60 bg-white p-6 shadow-2xl dark:border-white/10 dark:bg-slate-900"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="item-dialog-title" className="font-serif text-2xl font-semibold text-slate-900 dark:text-white">
              {mode === "edit" ? t("itemDialog.editTitle") : t("itemDialog.addTitle")}
            </h2>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              {mode === "edit" ? t("itemDialog.editSubtitle") : t("itemDialog.addSubtitle")}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t("common.closeDialog")}
            className="rounded-lg p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
          <div>
            <label htmlFor="item-title" className="block text-sm font-medium text-slate-700 dark:text-slate-200">
              {t("itemDialog.titleLabel")}
            </label>
            <input
              ref={titleRef}
              id="item-title"
              name="title"
              type="text"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              maxLength={80}
              placeholder={t("itemDialog.titlePlaceholder")}
              aria-invalid={Boolean(errors.title)}
              aria-describedby={errors.title ? "item-title-error" : undefined}
              className={inputClass(Boolean(errors.title))}
            />
            {errors.title && (
              <p id="item-title-error" className="mt-1 text-sm text-red-600 dark:text-red-400">
                {errors.title}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="item-description" className="block text-sm font-medium text-slate-700 dark:text-slate-200">
              {t("itemDialog.descriptionLabel")}
            </label>
            <textarea
              id="item-description"
              name="description"
              rows={3}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              maxLength={280}
              placeholder={t("itemDialog.descriptionPlaceholder")}
              aria-invalid={Boolean(errors.description)}
              aria-describedby={errors.description ? "item-description-error" : undefined}
              className={inputClass(Boolean(errors.description))}
            />
            {errors.description && (
              <p id="item-description-error" className="mt-1 text-sm text-red-600 dark:text-red-400">
                {errors.description}
              </p>
            )}
            <p className="mt-1 text-right text-xs text-slate-400">{description.length}/280</p>
          </div>

          <fieldset
            aria-describedby="item-progress-help"
            className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-700 dark:bg-slate-800/40"
          >
            <legend className="px-1 text-sm font-medium text-slate-700 dark:text-slate-200">
              {t("itemDialog.progressLabel")}
            </legend>
            <p id="item-progress-help" className="text-xs leading-relaxed text-slate-500 dark:text-slate-400">
              {t("itemDialog.progressHelp")}
            </p>
            <div className="mt-3 grid grid-cols-3 gap-2">
              <div>
                <label
                  htmlFor="item-progress-start"
                  className="block text-xs font-medium text-slate-600 dark:text-slate-300"
                >
                  {t("itemDialog.progressStart")}
                </label>
                <input
                  id="item-progress-start"
                  name="progressStart"
                  type="number"
                  step="any"
                  inputMode="decimal"
                  value={startValue}
                  onChange={(event) => setStartValue(event.target.value)}
                  placeholder="0"
                  aria-invalid={Boolean(errors.progress)}
                  aria-describedby={errors.progress ? "item-progress-error" : undefined}
                  className={inputClass(Boolean(errors.progress))}
                />
              </div>
              <div>
                <label
                  htmlFor="item-progress-end"
                  className="block text-xs font-medium text-slate-600 dark:text-slate-300"
                >
                  {t("itemDialog.progressEnd")}
                </label>
                <input
                  id="item-progress-end"
                  name="progressEnd"
                  type="number"
                  step="any"
                  inputMode="decimal"
                  value={endValue}
                  onChange={(event) => setEndValue(event.target.value)}
                  placeholder="100"
                  aria-invalid={Boolean(errors.progress)}
                  aria-describedby={errors.progress ? "item-progress-error" : undefined}
                  className={inputClass(Boolean(errors.progress))}
                />
              </div>
              <div>
                <label
                  htmlFor="item-progress-current"
                  className="block text-xs font-medium text-slate-600 dark:text-slate-300"
                >
                  {t("itemDialog.progressCurrent")}
                </label>
                <input
                  id="item-progress-current"
                  name="progressCurrent"
                  type="number"
                  step="any"
                  inputMode="decimal"
                  value={currentValue}
                  onChange={(event) => setCurrentValue(event.target.value)}
                  placeholder="23"
                  aria-invalid={Boolean(errors.progress)}
                  aria-describedby={errors.progress ? "item-progress-error" : undefined}
                  className={inputClass(Boolean(errors.progress))}
                />
              </div>
            </div>
            {errors.progress && (
              <p id="item-progress-error" className="mt-1 text-sm text-red-600 dark:text-red-400">
                {errors.progress}
              </p>
            )}
          </fieldset>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="item-list" className="block text-sm font-medium text-slate-700 dark:text-slate-200">
                {t("itemDialog.listLabel")}
              </label>
              <select
                id="item-list"
                name="listId"
                value={listId}
                onChange={(event) => setListId(event.target.value)}
                aria-invalid={Boolean(errors.listId)}
                aria-describedby={errors.listId ? "item-list-error" : undefined}
                className={inputClass(Boolean(errors.listId))}
              >
                {lists.map((list) => (
                  <option key={list.id} value={list.id}>
                    {list.title}
                  </option>
                ))}
              </select>
              {errors.listId && (
                <p id="item-list-error" className="mt-1 text-sm text-red-600 dark:text-red-400">
                  {errors.listId}
                </p>
              )}
            </div>
            <div>
              <label
                htmlFor="item-target-date"
                className="block text-sm font-medium text-slate-700 dark:text-slate-200"
              >
                {t("itemDialog.targetDateLabel")}
              </label>
              <input
                id="item-target-date"
                name="targetDate"
                type="date"
                value={targetDate}
                onChange={(event) => setTargetDate(event.target.value)}
                className={inputClass(false)}
              />
            </div>
          </div>

          <div>
            <span id="priority-label" className="block text-sm font-medium text-slate-700 dark:text-slate-200">
              {t("itemDialog.priorityLabel")}
            </span>
            <div
              role="radiogroup"
              aria-labelledby="priority-label"
              className="mt-1.5 inline-flex w-full rounded-xl border border-slate-200 bg-slate-100 p-1 dark:border-slate-700 dark:bg-slate-800"
            >
              {PRIORITIES.map((value) => (
                <button
                  key={value}
                  type="button"
                  role="radio"
                  aria-checked={priority === value}
                  onClick={() => setPriority(value)}
                  className={[
                    "flex-1 rounded-lg px-3 py-1.5 text-sm font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500",
                    priority === value
                      ? "bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-white"
                      : "text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white",
                  ].join(" ")}
                >
                  {t(PRIORITY_LABEL_KEYS[value])}
                </button>
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              {t("common.cancel")}
            </button>
            <button
              type="submit"
              className="rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-900"
            >
              {mode === "edit" ? t("itemDialog.submitEdit") : t("itemDialog.submitAdd")}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
