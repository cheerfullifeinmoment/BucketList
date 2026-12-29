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

const validState: PersistedState = { version: 3, lists: [list], items: [validItem], theme: "dark", language: "en" };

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
    const state = loadState(createMemoryStorage());
    expect(state).toEqual(EMPTY_STATE);
    expect(state.version).toBe(3);
    expect(["en", "zh"]).toContain(state.language);
  });

  it("falls back to the empty state when stored JSON is invalid", () => {
    const storage = createMemoryStorage();
    storage.setItem(STORAGE_KEY, "{not json");
    expect(loadState(storage)).toEqual(EMPTY_STATE);
  });

  it("round-trips state through saveState and loadState including the language", () => {
    const storage = createMemoryStorage();
    const state: PersistedState = { ...validState, language: "zh" };
    expect(saveState(state, storage)).toBe(true);
    expect(loadState(storage)).toEqual(state);
  });

  it("reports a failed save instead of throwing", () => {
    const storage = createMemoryStorage();
    storage.setItem = () => {
      throw new Error("QuotaExceededError");
    };
    expect(saveState(EMPTY_STATE, storage)).toBe(false);
  });

  it("migrate keeps valid v3 entries, drops malformed ones and falls back theme, cover and language", () => {
    const raw = {
      version: 3,
      lists: [list, { ...list, id: "list-2", cover: "neon" }, { id: "broken" }, { ...list }],
      items: [
        validItem,
        { id: "bad-item" },
        { ...validItem, id: "item-2", listId: "missing" },
        { ...validItem, title: "Duplicate id" },
      ],
      theme: "neon",
      language: "fr",
    };
    const migrated = migrate(raw, "en");

    expect(migrated.version).toBe(3);
    expect(migrated.lists.map((entry) => entry.id)).toEqual(["list-1", "list-2"]);
    expect(migrated.lists[1].cover).toBe("aurora");
    expect(migrated.items).toEqual([validItem]);
    expect(migrated.theme).toBe("system");
    expect(migrated.language).toBe("en");
  });

  it("upgrades a v2 state to v3 using the browser language by default", () => {
    const v2 = { version: 2, lists: [list], items: [validItem], theme: "light" };
    const migrated = migrate(v2);

    expect(migrated).toEqual({
      version: 3,
      lists: [list],
      items: [validItem],
      theme: "light",
      language: "en",
    });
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
    const migrated = migrate(legacy, "en");

    expect(migrated.version).toBe(3);
    expect(migrated.language).toBe("en");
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

  it("loads legacy data from the old bucketlist:v1 key when no v2/v3 state exists", () => {
    const storage = createMemoryStorage();
    storage.setItem(LEGACY_STORAGE_KEYS[0], JSON.stringify({ version: 1, items: [legacyItem], theme: "dark" }));

    const loaded = loadState(storage);
    expect(loaded.version).toBe(3);
    expect(loaded.lists.map((entry) => entry.title)).toEqual(["Travel"]);
    expect(loaded.items[0].listId).toBe("legacy-travel");
    expect(loaded.theme).toBe("dark");
  });

  it("parses valid v3 backups and defaults a missing theme", () => {
    expect(parseImportedState(validState)).toEqual(validState);
    expect(parseImportedState({ version: 3, lists: [list], items: [validItem], language: "zh" })).toEqual({
      version: 3,
      lists: [list],
      items: [validItem],
      theme: "system",
      language: "zh",
    });
    expect(parseImportedState({ version: 3, lists: [], items: [], theme: "dark", language: "en" })).toEqual({
      version: 3,
      lists: [],
      items: [],
      theme: "dark",
      language: "en",
    });
    expect(parseImportedState({ version: 3, lists: "nope", items: [], language: "en" })).toBeNull();
    expect(parseImportedState(null)).toBeNull();
  });

  it("rejects a v3 backup with a missing or invalid language", () => {
    expect(parseImportedState({ version: 3, lists: [list], items: [validItem] })).toBeNull();
    expect(parseImportedState({ version: 3, lists: [list], items: [validItem], language: "fr" })).toBeNull();
  });

  it("rejects a v3 backup when any list, item or reference is malformed", () => {
    const base = { version: 3, language: "en" };
    expect(parseImportedState({ ...base, lists: [list, { id: "broken" }], items: [] })).toBeNull();
    expect(parseImportedState({ ...base, lists: [list, { ...list, cover: "neon" }], items: [] })).toBeNull();
    expect(parseImportedState({ ...base, lists: [list], items: [validItem, { id: "broken" }] })).toBeNull();
    expect(
      parseImportedState({ ...base, lists: [list], items: [validItem, { ...validItem, listId: "missing" }] }),
    ).toBeNull();
    expect(parseImportedState({ ...base, lists: [list, { ...list }], items: [validItem] })).toBeNull();
    expect(parseImportedState({ ...base, lists: [list], items: [validItem, { ...validItem }] })).toBeNull();
  });

  it("accepts v2 backups and keeps the current UI language as fallback", () => {
    const v2 = { version: 2, theme: "dark", lists: [list], items: [validItem] };
    expect(parseImportedState(v2, "zh")).toEqual({
      version: 3,
      lists: [list],
      items: [validItem],
      theme: "dark",
      language: "zh",
    });
    expect(parseImportedState(v2, "en")?.language).toBe("en");
    expect(parseImportedState({ ...v2, items: [validItem, { id: "broken" }] }, "en")).toBeNull();
  });

  it("accepts valid legacy v1 backups and rejects malformed ones", () => {
    const migrated = parseImportedState({ version: 1, theme: "dark", items: [legacyItem] }, "zh");
    expect(migrated?.version).toBe(3);
    expect(migrated?.lists.map((entry) => entry.title)).toEqual(["Travel"]);
    expect(migrated?.items[0].listId).toBe("legacy-travel");
    expect(migrated?.theme).toBe("dark");
    expect(migrated?.language).toBe("zh");

    expect(parseImportedState({ version: 1, items: [legacyItem, { id: "broken" }] })).toBeNull();
    expect(parseImportedState({ version: 1, items: [{ ...legacyItem, category: "unknown" }] })).toBeNull();
  });

  it("serializes a pretty-printed backup that parses back to the same state", () => {
    const text = serializeBackup(validState);
    expect(text).toContain('\n  "lists"');
    expect(text).toContain('\n  "language": "en"');
    expect(text.endsWith("\n")).toBe(true);
    expect(parseImportedState(JSON.parse(text))).toEqual(validState);
  });
});
