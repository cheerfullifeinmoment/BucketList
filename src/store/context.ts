import { createContext, type Dispatch } from "react";
import type { BucketItem, GoalList, Language, Theme } from "../types";
import type { BucketListAction } from "./reducer";
import type { BucketStats } from "./selectors";

export interface BucketListContextValue {
  lists: GoalList[];
  items: BucketItem[];
  theme: Theme;
  language: Language;
  stats: BucketStats;
  /** True when the last attempt to persist state to localStorage failed. */
  storageError: boolean;
  dispatch: Dispatch<BucketListAction>;
}

export const BucketListContext = createContext<BucketListContextValue | null>(null);
