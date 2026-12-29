import type { BucketItem, ItemProgress } from "../types";

function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

/**
 * Validates an optional progress range.
 *
 * - `start` and `end` must be finite numbers with `end > start`.
 * - `current` is optional; when omitted it defaults to `start` at read time.
 * - Out-of-range `current` values are rejected, or clamped when `clampCurrent`
 *   is true (used for lenient local loading).
 */
export function normalizeProgress(value: unknown, clampCurrent = false): ItemProgress | undefined {
  if (typeof value !== "object" || value === null) return undefined;
  const { start, end, current } = value as Record<string, unknown>;
  if (!isFiniteNumber(start) || !isFiniteNumber(end) || end <= start) return undefined;

  const normalized: ItemProgress = { start, end };
  if (current !== undefined && current !== null) {
    if (!isFiniteNumber(current)) return undefined;
    if (current < start || current > end) {
      if (!clampCurrent) return undefined;
      normalized.current = Math.min(end, Math.max(start, current));
    } else {
      normalized.current = current;
    }
  }
  return normalized;
}

export function getProgressCurrent(progress: ItemProgress): number {
  return isFiniteNumber(progress.current) ? progress.current : progress.start;
}

/** 0..1 fraction of the range that has been completed. */
export function getRangeFraction(progress: ItemProgress): number {
  const { start, end } = progress;
  if (!isFiniteNumber(start) || !isFiniteNumber(end) || end <= start) return 0;
  const current = getProgressCurrent(progress);
  return Math.min(1, Math.max(0, (current - start) / (end - start)));
}

/** 0..1 progress contributed by one item: completed = 1, ranged = fraction, otherwise 0. */
export function getItemProgress(item: Pick<BucketItem, "completed" | "progress">): number {
  if (item.completed) return 1;
  return item.progress ? getRangeFraction(item.progress) : 0;
}

export function getItemPercent(item: Pick<BucketItem, "completed" | "progress">): number {
  return Math.round(getItemProgress(item) * 100);
}

export function isRangeComplete(progress: ItemProgress): boolean {
  return getProgressCurrent(progress) >= progress.end;
}
