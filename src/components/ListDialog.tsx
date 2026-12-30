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
    "mt-1 block w-full rounded-xl border bg-paper-card px-3.5 py-2.5 text-base text-ink shadow-sm transition placeholder:text-ink-faint focus:outline-none focus:ring-2 sm:text-sm   ",
    hasError
      ? "border-red-400 focus:border-red-500 focus:ring-red-500/30 dark:border-red-500"
      : "border-paper-line focus:border-accent focus:ring-accent/20 ",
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
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="list-dialog-title"
        className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-[1.5rem] border border-paper-line/80 bg-paper-card p-6 shadow-modal  "
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="list-dialog-title" className="text-balance font-serif text-2xl font-semibold text-ink ">
              {mode === "edit" ? t("listDialog.editTitle") : t("listDialog.addTitle")}
            </h2>
            <p className="mt-1 text-sm text-ink-soft ">
              {mode === "edit" ? t("listDialog.editSubtitle") : t("listDialog.addSubtitle")}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t("common.closeDialog")}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-ink-faint transition hover:bg-paper hover:text-ink-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent  "
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
          <div>
            <label htmlFor="list-title" className="block text-sm font-medium text-ink ">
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
            <label htmlFor="list-description" className="block text-sm font-medium text-ink ">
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
            <span id="list-cover-label" className="block text-sm font-medium text-ink ">
              {t("listDialog.coverLabel")}
            </span>
            <div
              role="radiogroup"
              aria-labelledby="list-cover-label"
              className="mt-2 grid grid-cols-2 gap-3 min-[380px]:grid-cols-3 sm:grid-cols-4"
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
                      "group relative overflow-hidden rounded-xl border-2 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 ",
                      selected ? "border-accent shadow-md shadow-accent/20" : "border-transparent hover:border-ink/25 ",
                    ].join(" ")}
                  >
                    <img
                      src={cover.src}
                      alt=""
                      className="h-16 w-full object-cover transition duration-500 group-hover:scale-105"
                    />
                    <span className="flex items-center justify-between gap-1 bg-paper-card px-2.5 py-1.5 text-xs font-medium text-ink  ">
                      {t(cover.labelKey)}
                      {selected && <Check className="h-3.5 w-3.5 text-accent " aria-hidden="true" />}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={onClose} className="btn-secondary">
              {t("common.cancel")}
            </button>
            <button type="submit" className="btn-primary px-4 py-2">
              {mode === "edit" ? t("listDialog.submitEdit") : t("listDialog.submitAdd")}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
