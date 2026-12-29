import type { TranslationKey } from "../i18n/translations";
import type { Priority } from "../types";

export const PRIORITIES: Priority[] = ["low", "medium", "high"];

export const PRIORITY_LABEL_KEYS: Record<Priority, TranslationKey> = {
  low: "priority.low",
  medium: "priority.medium",
  high: "priority.high",
};

export const PRIORITY_BADGE: Record<Priority, string> = {
  low: "border border-moss/30 bg-moss-soft text-moss",
  medium:
    "border border-amber-700/25 bg-amber-50 text-amber-800 dark:border-amber-300/25 dark:bg-amber-400/10 dark:text-amber-200",
  high: "border border-accent/30 bg-accent-soft text-accent-strong",
};

export const PRIORITY_RANK: Record<Priority, number> = {
  high: 0,
  medium: 1,
  low: 2,
};
