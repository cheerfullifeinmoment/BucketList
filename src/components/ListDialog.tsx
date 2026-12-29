import { Check, X } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { COVERS, DEFAULT_COVER_ID } from "../constants/covers";
import { useI18n } from "../i18n/useI18n";
import type { CoverId, GoalList, ListDraft } from "../types";

interface ListDialogProps {
  open: boolean;
  mode: "add" | "edit";
  initialValue?: GoalList;
  onClose: () => void;
  onSubmit: (values: ListDraft) => void;
}

interface FormErrors {
  title?: string;
  description?: string;
}

function inputClass(hasError: boolean): string {
  return [
    "mt-1 block w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-slate-900 shadow-sm transition placeholder:text-slate-400 focus:outline-none focus:ring-2 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500",
    hasError
      ? "border-red-400 focus:border-red-500 focus:ring-red-500/30 dark:border-red-500"
      : "border-slate-200 focus:border-indigo-500 focus:ring-indigo-500/30 dark:border-slate-700",
  ].join(" ");
}

export function ListDialog({ open, mode, initialValue, onClose, onSubmit }: ListDialogProps) {
  const { t } = useI18n();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [coverId, setCoverId] = useState<CoverId>(DEFAULT_COVER_ID);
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
    setCoverId(initialValue?.cover ?? DEFAULT_COVER_ID);
    setErrors({});
  }, [open, initialValue]);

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

    if (!trimmedTitle) nextErrors.title = t("listDialog.nameRequired");
    else if (trimmedTitle.length > 60) nextErrors.title = t("listDialog.nameTooLong");
    if (trimmedDescription.length > 160) nextErrors.description = t("listDialog.descriptionTooLong");

    setErrors(nextErrors);
    if (nextErrors.title || nextErrors.description) return;

    onSubmit({
      title: trimmedTitle,
      description: trimmedDescription || undefined,
      cover: coverId,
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
        aria-labelledby="list-dialog-title"
        className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-3xl border border-white/60 bg-white p-6 shadow-2xl dark:border-white/10 dark:bg-slate-900"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="list-dialog-title" className="font-serif text-2xl font-semibold text-slate-900 dark:text-white">
              {mode === "edit" ? t("listDialog.editTitle") : t("listDialog.addTitle")}
            </h2>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              {mode === "edit" ? t("listDialog.editSubtitle") : t("listDialog.addSubtitle")}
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
            <label htmlFor="list-title" className="block text-sm font-medium text-slate-700 dark:text-slate-200">
              {t("listDialog.nameLabel")}
            </label>
            <input
              ref={titleRef}
              id="list-title"
              name="title"
              type="text"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              maxLength={60}
              placeholder={t("listDialog.namePlaceholder")}
              aria-invalid={Boolean(errors.title)}
              aria-describedby={errors.title ? "list-title-error" : undefined}
              className={inputClass(Boolean(errors.title))}
            />
            {errors.title && (
              <p id="list-title-error" className="mt-1 text-sm text-red-600 dark:text-red-400">
                {errors.title}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="list-description" className="block text-sm font-medium text-slate-700 dark:text-slate-200">
              {t("listDialog.descriptionLabel")}
            </label>
            <textarea
              id="list-description"
              name="description"
              rows={2}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              maxLength={160}
              placeholder={t("listDialog.descriptionPlaceholder")}
              aria-invalid={Boolean(errors.description)}
              aria-describedby={errors.description ? "list-description-error" : undefined}
              className={inputClass(Boolean(errors.description))}
            />
            {errors.description && (
              <p id="list-description-error" className="mt-1 text-sm text-red-600 dark:text-red-400">
                {errors.description}
              </p>
            )}
          </div>

          <div>
            <span id="list-cover-label" className="block text-sm font-medium text-slate-700 dark:text-slate-200">
              {t("listDialog.coverLabel")}
            </span>
            <div
              role="radiogroup"
              aria-labelledby="list-cover-label"
              className="mt-2 grid grid-cols-2 gap-3 sm:grid-cols-3"
            >
              {COVERS.map((cover) => {
                const selected = coverId === cover.id;
                return (
                  <button
                    key={cover.id}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => setCoverId(cover.id)}
                    className={[
                      "group relative overflow-hidden rounded-xl border-2 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-900",
                      selected
                        ? "border-indigo-500 shadow-md shadow-indigo-500/20"
                        : "border-transparent hover:border-slate-300 dark:hover:border-white/20",
                    ].join(" ")}
                  >
                    <img
                      src={cover.src}
                      alt=""
                      className="h-16 w-full object-cover transition duration-500 group-hover:scale-105"
                    />
                    <span className="flex items-center justify-between gap-1 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:bg-slate-900 dark:text-slate-200">
                      {t(cover.labelKey)}
                      {selected && (
                        <Check className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
                      )}
                    </span>
                  </button>
                );
              })}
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
              {mode === "edit" ? t("listDialog.submitEdit") : t("listDialog.submitAdd")}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
