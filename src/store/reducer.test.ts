import { describe, expect, it } from "vitest";
import type { GoalList, PersistedState } from "../types";
import { reducer } from "./reducer";

const list: GoalList = {
  id: "list-1",
  title: "豆瓣电影 250",
  cover: "cosmos",
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
};

const secondList: GoalList = {
  ...list,
  id: "list-2",
  title: "Books to read",
  cover: "forest",
};

const baseState: PersistedState = { version: 3, lists: [list], items: [], theme: "system", language: "en" };

const draft = {
  listId: "list-1",
  title: "  Fly to Japan  ",
  priority: "high" as const,
};

describe("reducer", () => {
  it("adds an item to the selected list with a trimmed title and defaults", () => {
    const state = reducer(baseState, { type: "ADD_ITEM", payload: draft });
    expect(state.items).toHaveLength(1);
    const [item] = state.items;
    expect(item.listId).toBe("list-1");
    expect(item.title).toBe("Fly to Japan");
    expect(item.completed).toBe(false);
    expect(item.id).toBeTruthy();
    expect(item.createdAt).toBe(item.updatedAt);
    expect(item.description).toBeUndefined();
    expect(item.targetDate).toBeUndefined();
  });

  it("ignores new items aimed at a list that does not exist", () => {
    const state = reducer(baseState, { type: "ADD_ITEM", payload: { ...draft, listId: "missing" } });
    expect(state.items).toEqual([]);
  });

  it("prepends new items", () => {
    const first = reducer(baseState, { type: "ADD_ITEM", payload: draft });
    const second = reducer(first, { type: "ADD_ITEM", payload: { ...draft, title: "Hike Patagonia" } });
    expect(second.items.map((item) => item.title)).toEqual(["Hike Patagonia", "Fly to Japan"]);
  });

  it("toggles completion and sets or clears completedAt", () => {
    const withItem = reducer(baseState, { type: "ADD_ITEM", payload: draft });
    const id = withItem.items[0].id;

    const completed = reducer(withItem, { type: "TOGGLE_COMPLETE", payload: { id } });
    expect(completed.items[0].completed).toBe(true);
    expect(completed.items[0].completedAt).toBeTruthy();

    const reverted = reducer(completed, { type: "TOGGLE_COMPLETE", payload: { id } });
    expect(reverted.items[0].completed).toBe(false);
    expect(reverted.items[0].completedAt).toBeUndefined();
  });

  it("updates fields, trims description, clears optional values and moves between lists", () => {
    const base = reducer(
      { ...baseState, lists: [list, secondList] },
      {
        type: "ADD_ITEM",
        payload: { ...draft, description: "See cherry blossoms", targetDate: "2027-04-01" },
      },
    );
    const id = base.items[0].id;

    const updated = reducer(base, {
      type: "UPDATE_ITEM",
      payload: { id, patch: { title: "Visit Japan", description: "  ", targetDate: "", listId: "list-2" } },
    });
    const item = updated.items[0];
    expect(item.id).toBe(id);
    expect(item.title).toBe("Visit Japan");
    expect(item.listId).toBe("list-2");
    expect(item.description).toBeUndefined();
    expect(item.targetDate).toBeUndefined();
    expect(item.priority).toBe("high");
  });

  it("does not move an item to an unknown list", () => {
    const withItem = reducer(baseState, { type: "ADD_ITEM", payload: draft });
    const updated = reducer(withItem, {
      type: "UPDATE_ITEM",
      payload: { id: withItem.items[0].id, patch: { listId: "missing" } },
    });
    expect(updated.items[0].listId).toBe("list-1");
  });

  it("deletes an item by id", () => {
    const first = reducer(baseState, { type: "ADD_ITEM", payload: draft });
    const withTwo = reducer(first, { type: "ADD_ITEM", payload: { ...draft, title: "Learn piano" } });
    const removed = reducer(withTwo, { type: "DELETE_ITEM", payload: { id: withTwo.items[0].id } });
    expect(removed.items.map((item) => item.title)).toEqual(["Fly to Japan"]);
  });

  it("adds a list to the top with trimmed values and defaults", () => {
    const state = reducer(baseState, {
      type: "ADD_LIST",
      payload: { title: "  Books to read  ", description: "  ", cover: "forest" },
    });
    expect(state.lists).toHaveLength(2);
    expect(state.lists[0]).toMatchObject({ title: "Books to read", cover: "forest" });
    expect(state.lists[0].id).toBeTruthy();
    expect(state.lists[0].description).toBeUndefined();
    expect(state.items).toEqual([]);
  });

  it("updates list fields and clears an empty description", () => {
    const state = reducer(baseState, {
      type: "UPDATE_LIST",
      payload: { id: "list-1", patch: { title: "  Movies  ", description: "  ", cover: "sunrise" } },
    });
    const updated = state.lists.find((candidate) => candidate.id === "list-1");
    expect(updated?.title).toBe("Movies");
    expect(updated?.cover).toBe("sunrise");
    expect(updated?.description).toBeUndefined();
  });

  it("deleting a list removes its items but leaves other lists untouched", () => {
    let state: PersistedState = { ...baseState, lists: [list, secondList] };
    state = reducer(state, { type: "ADD_ITEM", payload: draft });
    state = reducer(state, { type: "ADD_ITEM", payload: { ...draft, listId: "list-2", title: "Read a book" } });
    state = reducer(state, { type: "DELETE_LIST", payload: { id: "list-1" } });

    expect(state.lists.map((candidate) => candidate.id)).toEqual(["list-2"]);
    expect(state.items.map((item) => item.title)).toEqual(["Read a book"]);
  });

  it("imports state, sets theme and resets lists and items while keeping the theme", () => {
    const withTheme = reducer(baseState, { type: "SET_THEME", payload: { theme: "dark" } });
    const withItem = reducer(withTheme, { type: "ADD_ITEM", payload: draft });
    const reset = reducer(withItem, { type: "RESET" });
    expect(reset.lists).toHaveLength(0);
    expect(reset.items).toHaveLength(0);
    expect(reset.theme).toBe("dark");

    const imported = reducer(baseState, {
      type: "IMPORT_STATE",
      payload: { version: 3, lists: [secondList], items: withItem.items, theme: "light", language: "zh" },
    });
    expect(imported.lists).toHaveLength(1);
    expect(imported.lists[0].id).toBe("list-2");
    expect(imported.items).toHaveLength(1);
    expect(imported.theme).toBe("light");
    expect(imported.language).toBe("zh");
  });

  it("updates the language preference without touching lists or items", () => {
    const withItem = reducer(baseState, { type: "ADD_ITEM", payload: draft });
    const translated = reducer(withItem, { type: "SET_LANGUAGE", payload: { language: "zh" } });

    expect(translated.language).toBe("zh");
    expect(translated.lists).toEqual(withItem.lists);
    expect(translated.items).toEqual(withItem.items);
    expect(translated.theme).toBe(withItem.theme);
  });
});
