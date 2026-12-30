export type Priority = "low" | "medium" | "high";

export type Theme = "light" | "dark" | "system";

export type ColorTheme = "terracotta" | "indigo" | "plum" | "pine";

export type Language = "en" | "zh";

export type CoverId =
  | "aurora"
  | "sunrise"
  | "lagoon"
  | "forest"
  | "blossom"
  | "cosmos"
  | "desert"
  | "alpine"
  | "city"
  | "meadow"
  | "lighthouse"
  | "library";

export interface GoalList {
  id: string;
  title: string;
  description?: string;
  cover: CoverId;
  createdAt: string;
  updatedAt: string;
}

/** Optional numeric range progress, e.g. reading pages 0 → 100, currently at 23. */
export interface ItemProgress {
  start: number;
  end: number;
  current?: number;
}

export interface BucketItem {
  id: string;
  listId: string;
  title: string;
  description?: string;
  /** Optional external link, always stored as a validated http(s) URL. */
  url?: string;
  priority: Priority;
  completed: boolean;
  completedAt?: string;
  targetDate?: string;
  progress?: ItemProgress;
  createdAt: string;
  updatedAt: string;
}

export interface ItemDraft {
  listId: string;
  title: string;
  description?: string;
  url?: string;
  priority: Priority;
  targetDate?: string;
  progress?: ItemProgress;
}

export interface ItemPatch {
  listId?: string;
  title?: string;
  description?: string;
  url?: string;
  priority?: Priority;
  targetDate?: string;
  /** `null` clears the numeric progress range. */
  progress?: ItemProgress | null;
}

export interface ListDraft {
  title: string;
  description?: string;
  cover: CoverId;
}

export interface ListPatch {
  title?: string;
  description?: string;
  cover?: CoverId;
}

export type StatusFilter = "all" | "active" | "completed";

export type SortKey = "newest" | "oldest" | "targetDate" | "priority" | "title";

export interface FilterState {
  search: string;
  status: StatusFilter;
  sort: SortKey;
}

export interface PersistedState {
  version: 4;
  lists: GoalList[];
  items: BucketItem[];
  theme: Theme;
  palette: ColorTheme;
  language: Language;
}
