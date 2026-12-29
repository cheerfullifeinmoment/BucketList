import { PRIORITY_RANK } from "../constants/priorities";
import type { BucketItem, FilterState, GoalList } from "../types";
import { getItemProgress } from "../utils/progress";

export interface BucketStats {
  total: number;
  completed: number;
  active: number;
  percent: number;
}

export interface ListSummary {
  list: GoalList;
  stats: BucketStats;
}

function compareTargetDate(a: BucketItem, b: BucketItem): number {
  if (a.targetDate && b.targetDate) return a.targetDate.localeCompare(b.targetDate);
  if (a.targetDate) return -1;
  if (b.targetDate) return 1;
  return b.createdAt.localeCompare(a.createdAt);
}

export function selectVisibleItems(items: BucketItem[], filters: FilterState): BucketItem[] {
  const query = filters.search.trim().toLowerCase();

  const filtered = items.filter((item) => {
    if (filters.status === "active" && item.completed) return false;
    if (filters.status === "completed" && !item.completed) return false;
    if (query) {
      const haystack = `${item.title} ${item.description ?? ""}`.toLowerCase();
      if (!haystack.includes(query)) return false;
    }
    return true;
  });

  const sorted = [...filtered];
  switch (filters.sort) {
    case "newest":
      sorted.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      break;
    case "oldest":
      sorted.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
      break;
    case "targetDate":
      sorted.sort(compareTargetDate);
      break;
    case "priority":
      sorted.sort(
        (a, b) => PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority] || b.createdAt.localeCompare(a.createdAt),
      );
      break;
    case "title":
      sorted.sort((a, b) => a.title.localeCompare(b.title));
      break;
  }
  return sorted;
}

/**
 * Progress for a set of items. `percent` is the rounded average of each item's
 * progress fraction, so items with a numeric range contribute partial progress
 * while plain items contribute 0 or 1. Completed/active remain item counts.
 */
export function selectStats(items: BucketItem[]): BucketStats {
  let completed = 0;
  let progressSum = 0;
  for (const item of items) {
    if (item.completed) completed += 1;
    progressSum += getItemProgress(item);
  }
  const total = items.length;
  return {
    total,
    completed,
    active: total - completed,
    percent: total === 0 ? 0 : Math.round((progressSum / total) * 100),
  };
}

/**
 * Summaries for every list. Each list's progress is computed from the items
 * that live inside it, so the overview never has to store counters separately.
 */
export function selectListsWithStats(lists: GoalList[], items: BucketItem[]): ListSummary[] {
  const itemsByList = new Map<string, BucketItem[]>();
  for (const item of items) {
    const existing = itemsByList.get(item.listId);
    if (existing) existing.push(item);
    else itemsByList.set(item.listId, [item]);
  }
  return lists.map((list) => ({ list, stats: selectStats(itemsByList.get(list.id) ?? []) }));
}
