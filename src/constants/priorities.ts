import type { TranslationKey } from "../i18n/translations";
import type { Priority } from "../types";

export const PRIORITIES: Priority[] = ["low", "medium", "high"];

export const PRIORITY_LABEL_KEYS: Record<Priority, TranslationKey> = {
  low: "priority.low",
  medium: "priority.medium",
  high: "priority.high",
};

export const PRIORITY_BADGE: Record<Priority, string> = {
  low: "bg-sky-100 text-sky-700 dark:bg-sky-500/10 dark:text-sky-300",
  medium: "bg-amber-100 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300",
  high: "bg-rose-100 text-rose-700 dark:bg-rose-500/10 dark:text-rose-300",
};

export const PRIORITY_RANK: Record<Priority, number> = {
  high: 0,
  medium: 1,
  low: 2,
};
