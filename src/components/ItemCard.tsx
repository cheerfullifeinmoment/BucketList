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

const CONFETTI_COLORS = ["#6366f1", "#f59e0b", "#10b981", "#ef4444", "#8b5cf6", "#0ea5e9"];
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
        "card-in group relative flex flex-col rounded-2xl border p-5 shadow-[0_8px_30px_-20px_rgba(15,23,42,0.35)] transition duration-200 hover:-translate-y-0.5 hover:shadow-[0_18px_40px_-22px_rgba(15,23,42,0.45)] motion-reduce:transition-none motion-reduce:hover:translate-y-0",
        item.completed
          ? "border-slate-200/60 bg-white/55 dark:border-white/5 dark:bg-white/[0.03]"
          : "border-white/70 bg-white/85 backdrop-blur dark:border-white/10 dark:bg-slate-900/70",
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

      <div className="flex items-start gap-3">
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
            "mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-900",
            item.completed
              ? "border-transparent bg-gradient-to-br from-indigo-500 to-violet-500 text-white shadow-sm shadow-indigo-500/30"
              : "border-slate-300 bg-white/80 text-transparent hover:border-indigo-400 hover:text-indigo-200 dark:border-slate-600 dark:bg-slate-900",
          ].join(" ")}
        >
          <Check className="h-3 w-3" strokeWidth={3} aria-hidden="true" />
        </button>

        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex items-start justify-between gap-2">
            <h3
              className={[
                "break-words text-base font-semibold",
                item.completed ? "text-slate-400 line-through dark:text-slate-500" : "text-slate-900 dark:text-white",
              ].join(" ")}
            >
              {item.title}
            </h3>
            <div className="flex shrink-0 items-center gap-1 opacity-100 transition md:opacity-0 md:group-hover:opacity-100 md:group-focus-within:opacity-100">
              <button
                type="button"
                onClick={() => onEdit(item)}
                aria-label={t("item.editAria", { title: item.title })}
                className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:hover:bg-slate-800 dark:hover:text-slate-200"
              >
                <Pencil className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => onDelete(item)}
                aria-label={t("item.deleteAria", { title: item.title })}
                className="rounded-lg p-1.5 text-slate-400 transition hover:bg-red-50 hover:text-red-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500 dark:hover:bg-red-950 dark:hover:text-red-400"
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          {item.description && (
            <p
              className={[
                "break-words text-sm leading-relaxed",
                item.completed ? "text-slate-400 dark:text-slate-500" : "text-slate-600 dark:text-slate-400",
              ].join(" ")}
            >
              {item.description}
            </p>
          )}

          {progress && (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
                <span>{t("item.progressValue", { current: getProgressCurrent(progress), end: progress.end })}</span>
                <span className="font-semibold text-slate-700 dark:text-slate-200">{progressPercent}%</span>
              </div>
              <div
                className="h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-white/10"
                role="progressbar"
                aria-label={t("item.progressAria", { title: item.title, percent: progressPercent })}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={progressPercent}
              >
                <div
                  className="h-full rounded-full bg-gradient-to-r from-emerald-400 via-teal-500 to-sky-500 transition-[width] duration-500 ease-out motion-reduce:transition-none"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2 pt-1">
            {item.completed && (
              <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300">
                {t("item.completed")}
              </span>
            )}
            <span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${PRIORITY_BADGE[item.priority]}`}>
              {t(PRIORITY_LABEL_KEYS[item.priority])}
            </span>
            {item.targetDate && (
              <span className="inline-flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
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
