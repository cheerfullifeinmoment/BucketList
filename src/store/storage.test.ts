import { describe, expect, it } from "vitest";
import type { BucketItem, GoalList, PersistedState } from "../types";
import {
  EMPTY_STATE,
  LEGACY_STORAGE_KEYS,
  STORAGE_KEY,
  loadState,
  migrate,
  parseImportedState,
  saveState,
  serializeBackup,
} from "./storage";

function createMemoryStorage(): Storage {
  const data = new Map<string, string>();
  return {
    get length() {
      return data.size;
    },
    clear: () => data.clear(),
    getItem: (key) => data.get(key) ?? null,
    key: (index) => [...data.keys()][index] ?? null,
    removeItem: (key) => {
      data.delete(key);
    },
    setItem: (key, value) => {
      data.set(key, value);
    },
  };
}

const list: GoalList = {
  id: "list-1",
  title: "豆瓣电影 250",
  cover: "cosmos",
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
};

const validItem: BucketItem = {
  id: "item-1",
  listId: "list-1",
  title: "Spirited Away",
  priority: "high",
  completed: false,
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
};

const validState: PersistedState = { version: 2, lists: [list], items: [validItem], theme: "dark" };

const legacyItem = {
  id: "legacy-1",
  title: "Fly to Japan",
  category: "travel",
  priority: "high",
  completed: true,
  completedAt: "2026-02-01T00:00:00.000Z",
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-02-01T00:00:00.000Z",
};

describe("storage", () => {
  it("returns the empty state when nothing is stored", () => {
    expect(loadState(createMemoryStorage())).toEqual(EMPTY_STATE);
  });

  it("falls back to the empty state when stored JSON is invalid", () => {
    const storage = createMemoryStorage();
    storage.setItem(STORAGE_KEY, "{not json");
    expect(loadState(storage)).toEqual(EMPTY_STATE);
  });

  it("round-trips state through saveState and loadState", () => {
    const storage = createMemoryStorage();
    expect(saveState(validState, storage)).toBe(true);
    expect(loadState(storage)).toEqual(validState);
  });

  it("reports a failed save instead of throwing", () => {
    const storage = createMemoryStorage();
    storage.setItem = () => {
      throw new Error("QuotaExceededError");
    };
    expect(saveState(EMPTY_STATE, storage)).toBe(false);
  });

  it("migrate keeps valid v2 entries, drops malformed ones and falls back theme and cover", () => {
    const raw = {
      version: 2,
      lists: [list, { ...list, id: "list-2", cover: "neon" }, { id: "broken" }, { ...list }],
      items: [
        validItem,
        { id: "bad-item" },
        { ...validItem, id: "item-2", listId: "missing" },
        { ...validItem, title: "Duplicate id" },
      ],
      theme: "neon",
    };
    const migrated = migrate(raw);

    expect(migrated.version).toBe(2);
    expect(migrated.lists.map((entry) => entry.id)).toEqual(["list-1", "list-2"]);
    expect(migrated.lists[1].cover).toBe("aurora");
    expect(migrated.items).toEqual([validItem]);
    expect(migrated.theme).toBe("system");
  });

  it("migrate rejects unknown versions and non-objects", () => {
    expect(migrate({ version: 99, lists: [], items: [] })).toEqual(EMPTY_STATE);
    expect(migrate(null)).toEqual(EMPTY_STATE);
    expect(migrate("nope")).toEqual(EMPTY_STATE);
  });

  it("upgrades v1 categories into lists for the categories that actually have items", () => {
    const legacy = {
      version: 1,
      theme: "light",
      items: [
        legacyItem,
        { ...legacyItem, id: "legacy-2", title: "Learn piano", category: "skills", completed: false },
      ],
    };
    const migrated = migrate(legacy);

    expect(migrated.version).toBe(2);
    expect(migrated.lists.map((entry) => entry.title)).toEqual(["Travel", "Skills"]);
    expect(migrated.lists.map((entry) => entry.cover)).toEqual(["lagoon", "sunrise"]);
    expect(migrated.theme).toBe("light");

    const travelItem = migrated.items.find((item) => item.id === "legacy-1");
    expect(travelItem).toMatchObject({
      listId: "legacy-travel",
      title: "Fly to Japan",
      completed: true,
      priority: "high",
    });
    expect(travelItem).not.toHaveProperty("category");
    expect(migrated.items.find((item) => item.id === "legacy-2")?.listId).toBe("legacy-skills");
  });

  it("loads legacy data from the old bucketlist:v1 key when no v2 state exists", () => {
    const storage = createMemoryStorage();
    storage.setItem(LEGACY_STORAGE_KEYS[0], JSON.stringify({ version: 1, items: [legacyItem], theme: "dark" }));

    const loaded = loadState(storage);
    expect(loaded.version).toBe(2);
    expect(loaded.lists.map((entry) => entry.title)).toEqual(["Travel"]);
    expect(loaded.items[0].listId).toBe("legacy-travel");
    expect(loaded.theme).toBe("dark");
  });

  it("parses valid v2 backups and defaults a missing theme", () => {
    expect(parseImportedState(validState)).toEqual(validState);
    expect(parseImportedState({ version: 2, lists: [list], items: [validItem] })).toEqual({
      version: 2,
      lists: [list],
      items: [validItem],
      theme: "system",
    });
    expect(parseImportedState({ version: 2, lists: [], items: [], theme: "dark" })).toEqual({
      version: 2,
      lists: [],
      items: [],
      theme: "dark",
    });
    expect(parseImportedState({ version: 3, lists: [], items: [] })).toBeNull();
    expect(parseImportedState({ version: 2, lists: "nope", items: [] })).toBeNull();
    expect(parseImportedState(null)).toBeNull();
  });

  it("rejects a v2 backup when any list, item or reference is malformed", () => {
    expect(parseImportedState({ version: 2, lists: [list, { id: "broken" }], items: [] })).toBeNull();
    expect(parseImportedState({ version: 2, lists: [list, { ...list, cover: "neon" }], items: [] })).toBeNull();
    expect(parseImportedState({ version: 2, lists: [list], items: [validItem, { id: "broken" }] })).toBeNull();
    expect(
      parseImportedState({ version: 2, lists: [list], items: [validItem, { ...validItem, listId: "missing" }] }),
    ).toBeNull();
    expect(parseImportedState({ version: 2, lists: [list, { ...list }], items: [validItem] })).toBeNull();
    expect(parseImportedState({ version: 2, lists: [list], items: [validItem, { ...validItem }] })).toBeNull();
  });

  it("accepts valid legacy v1 backups and rejects malformed ones", () => {
    const migrated = parseImportedState({ version: 1, theme: "dark", items: [legacyItem] });
    expect(migrated?.version).toBe(2);
    expect(migrated?.lists.map((entry) => entry.title)).toEqual(["Travel"]);
    expect(migrated?.items[0].listId).toBe("legacy-travel");
    expect(migrated?.theme).toBe("dark");

    expect(parseImportedState({ version: 1, items: [legacyItem, { id: "broken" }] })).toBeNull();
    expect(parseImportedState({ version: 1, items: [{ ...legacyItem, category: "unknown" }] })).toBeNull();
  });

  it("serializes a pretty-printed backup that parses back to the same state", () => {
    const text = serializeBackup(validState);
    expect(text).toContain('\n  "lists"');
    expect(text.endsWith("\n")).toBe(true);
    expect(parseImportedState(JSON.parse(text))).toEqual(validState);
  });
});
