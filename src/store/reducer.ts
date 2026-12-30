import type {
  BucketItem,
  ColorTheme,
  GoalList,
  ItemDraft,
  ItemPatch,
  Language,
  ListDraft,
  ListPatch,
  PersistedState,
  Theme,
} from "../types";
import { createId } from "../utils/ids";
import { isRangeComplete, normalizeProgress } from "../utils/progress";
import { normalizeHttpUrl } from "../utils/url";

export type BucketListAction =
  | { type: "ADD_ITEM"; payload: ItemDraft }
  | { type: "UPDATE_ITEM"; payload: { id: string; patch: ItemPatch } }
  | { type: "DELETE_ITEM"; payload: { id: string } }
  | { type: "TOGGLE_COMPLETE"; payload: { id: string } }
  | { type: "ADD_LIST"; payload: ListDraft }
  | { type: "UPDATE_LIST"; payload: { id: string; patch: ListPatch } }
  | { type: "DELETE_LIST"; payload: { id: string } }
  | { type: "IMPORT_STATE"; payload: PersistedState }
  | { type: "RESET" }
  | { type: "SET_THEME"; payload: { theme: Theme } }
  | { type: "SET_PALETTE"; payload: { palette: ColorTheme } }
  | { type: "SET_LANGUAGE"; payload: { language: Language } };

function nowIso(): string {
  return new Date().toISOString();
}

export function reducer(state: PersistedState, action: BucketListAction): PersistedState {
  switch (action.type) {
    case "ADD_LIST": {
      const timestamp = nowIso();
      const { title, description, cover } = action.payload;
      const list: GoalList = {
        id: createId(),
        title: title.trim(),
        cover,
        createdAt: timestamp,
        updatedAt: timestamp,
        ...(description?.trim() ? { description: description.trim() } : {}),
      };
      return { ...state, lists: [list, ...state.lists] };
    }

    case "UPDATE_LIST": {
      const timestamp = nowIso();
      const { id, patch } = action.payload;
      return {
        ...state,
        lists: state.lists.map((list) => {
          if (list.id !== id) return list;
          const updated: GoalList = { ...list, updatedAt: timestamp };
          if (patch.title !== undefined) updated.title = patch.title.trim();
          if (patch.cover !== undefined) updated.cover = patch.cover;
          if (patch.description !== undefined) {
            const trimmed = patch.description.trim();
            if (trimmed) updated.description = trimmed;
            else delete updated.description;
          }
          return updated;
        }),
      };
    }

    case "DELETE_LIST": {
      const { id } = action.payload;
      return {
        ...state,
        lists: state.lists.filter((list) => list.id !== id),
        items: state.items.filter((item) => item.listId !== id),
      };
    }

    case "ADD_ITEM": {
      const { listId, title, description, url, priority, targetDate, progress: rawProgress } = action.payload;
      if (!state.lists.some((list) => list.id === listId)) return state;
      const timestamp = nowIso();
      const progress = rawProgress ? normalizeProgress(rawProgress, true) : undefined;
      const completed = progress ? isRangeComplete(progress) : false;
      const normalizedUrl = normalizeHttpUrl(url);
      const item: BucketItem = {
        id: createId(),
        listId,
        title: title.trim(),
        priority,
        completed,
        createdAt: timestamp,
        updatedAt: timestamp,
        ...(completed ? { completedAt: timestamp } : {}),
        ...(description?.trim() ? { description: description.trim() } : {}),
        ...(normalizedUrl ? { url: normalizedUrl } : {}),
        ...(targetDate ? { targetDate } : {}),
        ...(progress ? { progress } : {}),
      };
      return { ...state, items: [item, ...state.items] };
    }

    case "UPDATE_ITEM": {
      const timestamp = nowIso();
      const { id, patch } = action.payload;
      return {
        ...state,
        items: state.items.map((item) => {
          if (item.id !== id) return item;
          const updated: BucketItem = { ...item, updatedAt: timestamp };
          if (patch.listId !== undefined && state.lists.some((list) => list.id === patch.listId)) {
            updated.listId = patch.listId;
          }
          if (patch.title !== undefined) updated.title = patch.title.trim();
          if (patch.priority !== undefined) updated.priority = patch.priority;
          if (patch.description !== undefined) {
            const trimmed = patch.description.trim();
            if (trimmed) updated.description = trimmed;
            else delete updated.description;
          }
          if (patch.url !== undefined) {
            if (!patch.url.trim()) delete updated.url;
            else {
              const normalizedUrl = normalizeHttpUrl(patch.url);
              if (normalizedUrl) updated.url = normalizedUrl;
            }
          }
          if (patch.targetDate !== undefined) {
            if (patch.targetDate) updated.targetDate = patch.targetDate;
            else delete updated.targetDate;
          }
          if (patch.progress !== undefined) {
            if (patch.progress === null) {
              delete updated.progress;
            } else {
              const normalized = normalizeProgress(patch.progress, true);
              if (normalized) updated.progress = normalized;
            }
          }
          if (updated.progress) {
            // Items with a numeric range derive completion from current vs end.
            const rangeComplete = isRangeComplete(updated.progress);
            if (rangeComplete && !updated.completed) updated.completedAt = timestamp;
            if (!rangeComplete) delete updated.completedAt;
            updated.completed = rangeComplete;
          }
          return updated;
        }),
      };
    }

    case "DELETE_ITEM":
      return { ...state, items: state.items.filter((item) => item.id !== action.payload.id) };

    case "TOGGLE_COMPLETE": {
      const timestamp = nowIso();
      return {
        ...state,
        items: state.items.map((item) => {
          if (item.id !== action.payload.id) return item;
          const completed = !item.completed;
          const updated: BucketItem = { ...item, completed, updatedAt: timestamp };
          if (item.progress) {
            // Completing a ranged item moves current to end; un-completing resets to start.
            const current = completed ? item.progress.end : item.progress.start;
            updated.progress = { ...item.progress, current };
          }
          if (completed) updated.completedAt = timestamp;
          else delete updated.completedAt;
          return updated;
        }),
      };
    }

    case "IMPORT_STATE":
      return action.payload;

    case "RESET":
      return { ...state, lists: [], items: [] };

    case "SET_THEME":
      return { ...state, theme: action.payload.theme };

    case "SET_PALETTE":
      return { ...state, palette: action.payload.palette };

    case "SET_LANGUAGE":
      return { ...state, language: action.payload.language };

    default:
      return state;
  }
}
