import { Calendar, Check, Pencil, Trash2 } from "lucide-react";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { PRIORITY_BADGE, PRIORITY_LABEL_KEYS } from "../constants/priorities";
import { useI18n } from "../i18n/useI18n";
import type { BucketItem } from "../types";
import { formatDate } from "../utils/dates";
import { getItemPercent, getProgressCurrent } from "../utils/progress";

interface ItemCardProps {
  item: BucketItem;
  onToggle: (id: string) => void;
  onEdit: (item: BucketItem) => void;
  onDelete: (item: BucketItem) => void;
}

const CONFETTI_COLORS = ["#a6472c", "#d68f47", "#4c6a52", "#2f5d62", "#e8c27a", "#c66a4a"];
const CONFETTI_BURST = [
  { tx: -28, ty: -24 },
  { tx: -14, ty: -36 },
  { tx: 0, ty: -42 },
  { tx: 14, ty: -36 },
  { tx: 28, ty: -24 },
  { tx: -34, ty: -4 },
  { tx: 34, ty: -4 },
  { tx: -20, ty: 12 },
  { tx: 20, ty: 12 },
  { tx: 0, ty: -20 },
];

export function ItemCard({ item, onToggle, onEdit, onDelete }: ItemCardProps) {
  const { t, language } = useI18n();
  const [celebrating, setCelebrating] = useState(false);
  const timerRef = useRef<number | null>(null);
  const progress = item.progress;
  const progressPercent = progress ? getItemPercent(item) : 0;

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  const handleToggle = () => {
    onToggle(item.id);
    const reducedMotion =
      typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!item.completed && !reducedMotion) {
      setCelebrating(true);
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(() => setCelebrating(false), 700);
    }
  };

  return (
    <article
      aria-label={item.title}
      className={[
        "card-in group relative px-4 py-5 transition-colors duration-200 sm:px-6",
        item.completed ? "bg-moss/[0.06] dark:bg-moss/[0.08]" : "hover:bg-accent/[0.035]",
      ].join(" ")}
    >
      {celebrating && (
        <span className="pointer-events-none absolute left-7 top-7" aria-hidden="true">
          {CONFETTI_BURST.map((piece, index) => (
            <span
              key={index}
              className="confetti-piece"
              style={
                {
                  backgroundColor: CONFETTI_COLORS[index % CONFETTI_COLORS.length],
                  "--tx": `${piece.tx}px`,
                  "--ty": `${piece.ty}px`,
                  animationDelay: `${index * 12}ms`,
                } as CSSProperties
              }
            />
          ))}
        </span>
      )}

      <div className="flex items-start gap-3 sm:gap-4">
        <button
          type="button"
          role="checkbox"
          aria-checked={item.completed}
          aria-label={
            item.completed
              ? t("item.markActiveAria", { title: item.title })
              : t("item.markCompleteAria", { title: item.title })
          }
          onClick={handleToggle}
          className={[
            "mt-1 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-paper-card active:scale-90 motion-reduce:transition-none",
            item.completed
              ? "border-transparent bg-moss text-paper"
              : "border-ink/25 text-transparent hover:border-accent hover:text-accent/60",
          ].join(" ")}
        >
          <Check className="h-3.5 w-3.5" strokeWidth={3} aria-hidden="true" />
        </button>

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h3
                className={[
                  "break-words text-balance font-serif text-xl font-semibold leading-snug tracking-[-0.015em]",
                  item.completed ? "text-ink-soft line-through" : "text-ink",
                ].join(" ")}
              >
                {item.title}
              </h3>
              {item.description && (
                <p className="mt-1 break-words text-sm leading-relaxed text-ink-soft">
                  {item.description}
                </p>
              )}
            </div>
            <div className="flex shrink-0 items-center gap-1 opacity-100 transition md:opacity-0 md:group-hover:opacity-100 md:group-focus-within:opacity-100">
              <button
                type="button"
                onClick={() => onEdit(item)}
                aria-label={t("item.editAria", { title: item.title })}
                className="rounded-lg p-2 text-ink-faint transition hover:bg-accent-soft hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                <Pencil className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => onDelete(item)}
                aria-label={t("item.deleteAria", { title: item.title })}
                className="rounded-lg p-2 text-ink-faint transition hover:bg-red-50 hover:text-red-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500 dark:hover:bg-red-950/50 dark:hover:text-red-300"
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          {progress && (
            <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2">
              <span className="shrink-0 text-xs font-medium text-ink-soft tabular-nums">
                {t("item.progressValue", { current: getProgressCurrent(progress), end: progress.end })}
              </span>
              <div
                className="h-1.5 min-w-[6rem] flex-1 overflow-hidden rounded-full bg-ink/10 sm:max-w-[16rem]"
                role="progressbar"
                aria-label={t("item.progressAria", { title: item.title, percent: progressPercent })}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={progressPercent}
              >
                <div
                  className="h-full rounded-full bg-moss transition-[width] duration-500 ease-out motion-reduce:transition-none"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
              <span className="shrink-0 text-xs font-semibold text-ink tabular-nums">{progressPercent}%</span>
            </div>
          )}

          <div className="mt-3 flex flex-wrap items-center gap-2">
            {item.completed && (
              <span className="rounded-full border border-moss/30 bg-moss-soft px-2.5 py-1 text-xs font-semibold text-moss">
                {t("item.completed")}
              </span>
            )}
            <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${PRIORITY_BADGE[item.priority]}`}>
              {t(PRIORITY_LABEL_KEYS[item.priority])}
            </span>
            {item.targetDate && (
              <span className="inline-flex items-center gap-1 text-xs text-ink-soft tabular-nums">
                <Calendar className="h-3 w-3" aria-hidden="true" />
                {formatDate(item.targetDate, language)}
              </span>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
