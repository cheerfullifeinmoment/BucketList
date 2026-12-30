import { createContext, type Dispatch } from "react";
import type { BucketItem, ColorTheme, GoalList, Language, Theme } from "../types";
import type { CloudSyncState } from "./cloudSync";
import type { BucketListAction } from "./reducer";
import type { BucketStats } from "./selectors";

export interface BucketListContextValue {
  lists: GoalList[];
  items: BucketItem[];
  theme: Theme;
  palette: ColorTheme;
  language: Language;
  stats: BucketStats;
  /** True when the last attempt to persist state to localStorage failed. */
  storageError: boolean;
  /** Optional cloud sync state, shown in the header and list-detail top bar. */
  cloudSync: CloudSyncState;
  dispatch: Dispatch<BucketListAction>;
}

export const BucketListContext = createContext<BucketListContextValue | null>(null);
