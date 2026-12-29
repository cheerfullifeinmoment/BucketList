import { DEFAULT_COVER_ID, isCoverId } from "../constants/covers";
import type { BucketItem, CoverId, GoalList, PersistedState, Priority, Theme } from "../types";

export const STORAGE_KEY = "bucketlist:state";
/** Earlier releases stored a v1 state under this key; it is read once and never written. */
export const LEGACY_STORAGE_KEYS = ["bucketlist:v1"] as const;

export const EMPTY_STATE: PersistedState = {
  version: 2,
  lists: [],
  items: [],
  theme: "system",
};

const PRIORITY_IDS = new Set<string>(["low", "medium", "high"]);
const THEMES = new Set<string>(["light", "dark", "system"]);

type LegacyCategory = "travel" | "career" | "adventure" | "skills" | "personal";

const LEGACY_CATEGORY_META: Record<LegacyCategory, { title: string; cover: CoverId }> = {
  travel: { title: "Travel", cover: "lagoon" },
  career: { title: "Career", cover: "cosmos" },
  adventure: { title: "Adventure", cover: "forest" },
  skills: { title: "Skills", cover: "sunrise" },
  personal: { title: "Personal", cover: "blossom" },
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function normalizeTheme(value: unknown): Theme {
  return typeof value === "string" && THEMES.has(value) ? (value as Theme) : "system";
}

function normalizeList(raw: unknown, strict: boolean): GoalList | null {
  if (!isRecord(raw)) return null;
  const { id, title, description, cover, createdAt, updatedAt } = raw;
  if (typeof id !== "string" || !id) return null;
  if (typeof title !== "string" || !title.trim()) return null;
  if (typeof createdAt !== "string" || typeof updatedAt !== "string") return null;

  let normalizedCover: CoverId;
  if (isCoverId(cover)) normalizedCover = cover;
  else if (strict) return null;
  else normalizedCover = DEFAULT_COVER_ID;

  return {
    id,
    title,
    cover: normalizedCover,
    createdAt,
    updatedAt,
    ...(typeof description === "string" && description.trim() ? { description } : {}),
  };
}

function normalizeItem(raw: unknown): BucketItem | null {
  if (!isRecord(raw)) return null;
  const { id, listId, title, priority, completed, createdAt, updatedAt, description, completedAt, targetDate } = raw;

  if (typeof id !== "string" || !id) return null;
  if (typeof listId !== "string" || !listId) return null;
  if (typeof title !== "string" || !title.trim()) return null;
  if (typeof priority !== "string" || !PRIORITY_IDS.has(priority)) return null;
  if (typeof completed !== "boolean") return null;
  if (typeof createdAt !== "string" || typeof updatedAt !== "string") return null;

  return {
    id,
    listId,
    title,
    priority: priority as Priority,
    completed,
    createdAt,
    updatedAt,
    ...(typeof description === "string" ? { description } : {}),
    ...(typeof completedAt === "string" ? { completedAt } : {}),
    ...(typeof targetDate === "string" ? { targetDate } : {}),
  };
}

/**
 * Validate a v2 payload. In strict mode (backup import) the whole payload is
 * rejected if anything is invalid; in lenient mode (local load) bad entries are
 * dropped so one corrupt record cannot take the rest down.
 */
function normalizeStateV2(raw: Record<string, unknown>, strict: boolean): PersistedState | null {
  if (!Array.isArray(raw.lists) || !Array.isArray(raw.items)) return null;

  const lists: GoalList[] = [];
  const listIds = new Set<string>();
  for (const entry of raw.lists) {
    const list = normalizeList(entry, strict);
    if (!list) {
      if (strict) return null;
      continue;
    }
    if (listIds.has(list.id)) {
      if (strict) return null;
      continue;
    }
    listIds.add(list.id);
    lists.push(list);
  }

  const items: BucketItem[] = [];
  const itemIds = new Set<string>();
  for (const entry of raw.items) {
    const item = normalizeItem(entry);
    if (!item) {
      if (strict) return null;
      continue;
    }
    if (!listIds.has(item.listId) || itemIds.has(item.id)) {
      if (strict) return null;
      continue;
    }
    itemIds.add(item.id);
    items.push(item);
  }

  return { version: 2, lists, items, theme: normalizeTheme(raw.theme) };
}

interface LegacyItem extends Omit<BucketItem, "listId"> {
  category: LegacyCategory;
}

function normalizeLegacyItem(raw: unknown): LegacyItem | null {
  if (!isRecord(raw)) return null;
  const { id, title, category, priority, completed, createdAt, updatedAt, description, completedAt, targetDate } = raw;

  if (typeof id !== "string" || !id) return null;
  if (typeof title !== "string" || !title.trim()) return null;
  if (typeof category !== "string" || !(category in LEGACY_CATEGORY_META)) return null;
  if (typeof priority !== "string" || !PRIORITY_IDS.has(priority)) return null;
  if (typeof completed !== "boolean") return null;
  if (typeof createdAt !== "string" || typeof updatedAt !== "string") return null;

  return {
    id,
    title,
    category: category as LegacyCategory,
    priority: priority as Priority,
    completed,
    createdAt,
    updatedAt,
    ...(typeof description === "string" ? { description } : {}),
    ...(typeof completedAt === "string" ? { completedAt } : {}),
    ...(typeof targetDate === "string" ? { targetDate } : {}),
  };
}

/**
 * v1 grouped items by a fixed category. Each category that actually has items
 * becomes a list, so old data keeps its grouping and is never discarded.
 */
function migrateV1(raw: Record<string, unknown>, strict: boolean): PersistedState | null {
  if (!Array.isArray(raw.items)) return null;

  const items: BucketItem[] = [];
  const usedCategories = new Set<LegacyCategory>();
  const seenItemIds = new Set<string>();
  let earliest = "";
  let latest = "";

  for (const entry of raw.items) {
    const legacy = normalizeLegacyItem(entry);
    if (!legacy) {
      if (strict) return null;
      continue;
    }
    if (seenItemIds.has(legacy.id)) {
      if (strict) return null;
      continue;
    }
    seenItemIds.add(legacy.id);
    usedCategories.add(legacy.category);
    if (!earliest || legacy.createdAt < earliest) earliest = legacy.createdAt;
    if (!latest || legacy.updatedAt > latest) latest = legacy.updatedAt;

    const { category, ...rest } = legacy;
    items.push({ ...rest, listId: `legacy-${category}` });
  }

  const fallbackTimestamp = new Date().toISOString();
  const lists: GoalList[] = (Object.keys(LEGACY_CATEGORY_META) as LegacyCategory[])
    .filter((category) => usedCategories.has(category))
    .map((category) => ({
      id: `legacy-${category}`,
      title: LEGACY_CATEGORY_META[category].title,
      cover: LEGACY_CATEGORY_META[category].cover,
      createdAt: earliest || fallbackTimestamp,
      updatedAt: latest || earliest || fallbackTimestamp,
    }));

  return { version: 2, lists, items, theme: normalizeTheme(raw.theme) };
}

/** Lenient conversion used when loading local state. Unknown shapes become the empty state. */
export function migrate(raw: unknown): PersistedState {
  if (!isRecord(raw)) return EMPTY_STATE;
  if (raw.version === 2) return normalizeStateV2(raw, false) ?? EMPTY_STATE;
  if (raw.version === 1) return migrateV1(raw, false) ?? EMPTY_STATE;
  return EMPTY_STATE;
}

/**
 * Strict parser for backup files. v2 backups must be fully valid; legacy v1
 * backups are accepted and upgraded to lists.
 */
export function parseImportedState(raw: unknown): PersistedState | null {
  if (!isRecord(raw)) return null;
  if (raw.version === 2) return normalizeStateV2(raw, true);
  if (raw.version === 1) return migrateV1(raw, true);
  return null;
}

export function serializeBackup(state: PersistedState): string {
  return `${JSON.stringify(state, null, 2)}\n`;
}

export function loadState(storage: Storage = window.localStorage): PersistedState {
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (raw) return migrate(JSON.parse(raw));
    for (const key of LEGACY_STORAGE_KEYS) {
      const legacy = storage.getItem(key);
      if (legacy) return migrate(JSON.parse(legacy));
    }
    return EMPTY_STATE;
  } catch {
    return EMPTY_STATE;
  }
}

export function saveState(state: PersistedState, storage: Storage = window.localStorage): boolean {
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch {
    // Storage unavailable or quota exceeded — the caller decides how to warn the user.
    return false;
  }
}
