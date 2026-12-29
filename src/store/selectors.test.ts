import { describe, expect, it } from "vitest";
import type { BucketItem, FilterState, GoalList } from "../types";
import { selectListsWithStats, selectStats, selectVisibleItems } from "./selectors";

function makeItem(overrides: Partial<BucketItem> & Pick<BucketItem, "id" | "title">): BucketItem {
  const timestamp = overrides.createdAt ?? "2026-01-01T00:00:00.000Z";
  return {
    listId: "movies",
    priority: "medium",
    completed: false,
    createdAt: timestamp,
    updatedAt: timestamp,
    ...overrides,
  };
}

const items: BucketItem[] = [
  makeItem({
    id: "1",
    title: "Spirited Away",
    description: "Studio Ghibli",
    priority: "high",
    targetDate: "2027-04-01",
    createdAt: "2026-01-01T00:00:00.000Z",
  }),
  makeItem({
    id: "2",
    title: "Launch side project",
    listId: "movies",
    priority: "medium",
    completed: true,
    completedAt: "2026-02-15T00:00:00.000Z",
    createdAt: "2026-02-01T00:00:00.000Z",
  }),
  makeItem({
    id: "3",
    title: "Hike Patagonia",
    listId: "books",
    priority: "low",
    targetDate: "2027-01-15",
    createdAt: "2026-03-01T00:00:00.000Z",
  }),
];

const lists: GoalList[] = [
  {
    id: "movies",
    title: "豆瓣电影 250",
    cover: "cosmos",
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
  },
  {
    id: "books",
    title: "Books to read",
    cover: "forest",
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
  },
  {
    id: "empty",
    title: "Someday",
    cover: "aurora",
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
  },
];

const baseFilters: FilterState = { search: "", status: "all", sort: "newest" };

describe("selectVisibleItems", () => {
  it("sorts newest first by default", () => {
    expect(selectVisibleItems(items, baseFilters).map((item) => item.id)).toEqual(["3", "2", "1"]);
  });

  it("matches search case-insensitively across title and description", () => {
    expect(selectVisibleItems(items, { ...baseFilters, search: "GHIBLI" }).map((item) => item.id)).toEqual(["1"]);
    expect(selectVisibleItems(items, { ...baseFilters, search: "patagonia" }).map((item) => item.id)).toEqual(["3"]);
    expect(selectVisibleItems(items, { ...baseFilters, search: "zzz" })).toEqual([]);
  });

  it("filters by status", () => {
    expect(selectVisibleItems(items, { ...baseFilters, status: "active" }).map((item) => item.id)).toEqual(["3", "1"]);
    expect(selectVisibleItems(items, { ...baseFilters, status: "completed" }).map((item) => item.id)).toEqual(["2"]);
  });

  it("sorts by oldest, priority, target date and title", () => {
    expect(selectVisibleItems(items, { ...baseFilters, sort: "oldest" }).map((item) => item.id)).toEqual([
      "1",
      "2",
      "3",
    ]);
    expect(selectVisibleItems(items, { ...baseFilters, sort: "priority" }).map((item) => item.id)).toEqual([
      "1",
      "2",
      "3",
    ]);
    expect(selectVisibleItems(items, { ...baseFilters, sort: "targetDate" }).map((item) => item.id)).toEqual([
      "3",
      "1",
      "2",
    ]);
    expect(selectVisibleItems(items, { ...baseFilters, sort: "title" }).map((item) => item.id)).toEqual([
      "3",
      "2",
      "1",
    ]);
  });
});

describe("selectStats", () => {
  it("computes totals, completed count and percent", () => {
    const stats = selectStats(items);
    expect(stats).toEqual({ total: 3, completed: 1, active: 2, percent: 33 });
  });

  it("returns zero percent for an empty list", () => {
    expect(selectStats([])).toEqual({ total: 0, completed: 0, active: 0, percent: 0 });
  });

  it("weights partial numeric progress in stats", () => {
    const partial = makeItem({
      id: "p1",
      title: "Read Dune",
      listId: "books",
      progress: { start: 0, end: 100, current: 23 },
    });
    const completed = makeItem({ id: "p2", title: "Done", listId: "books", completed: true });
    expect(selectStats([partial, completed])).toEqual({ total: 2, completed: 1, active: 1, percent: 62 });
  });

  it("supports non-zero start values and defaults current to start", () => {
    const inProgress = makeItem({
      id: "p1",
      title: "Level up",
      progress: { start: 50, end: 150, current: 75 },
    });
    expect(selectStats([inProgress]).percent).toBe(25);

    const notStarted = makeItem({ id: "p2", title: "Not started", progress: { start: 50, end: 150 } });
    expect(selectStats([notStarted]).percent).toBe(0);
  });
});

describe("selectListsWithStats", () => {
  it("derives each list's progress from the items that belong to it", () => {
    const orphan = makeItem({ id: "orphan", listId: "missing", title: "Orphan" });
    const summaries = selectListsWithStats(lists, [...items, orphan]);

    expect(summaries.map(({ list, stats }) => [list.id, stats.total, stats.completed, stats.percent])).toEqual([
      ["movies", 2, 1, 50],
      ["books", 1, 0, 0],
      ["empty", 0, 0, 0],
    ]);
  });

  it("keeps the given list order", () => {
    const summaries = selectListsWithStats([...lists].reverse(), items);
    expect(summaries.map(({ list }) => list.id)).toEqual(["empty", "books", "movies"]);
  });

  it("uses partial item progress when summarizing a list", () => {
    const reading = { ...lists[0], id: "reading", title: "Reading" };
    const book = makeItem({
      id: "book",
      listId: "reading",
      title: "Dune",
      progress: { start: 0, end: 100, current: 23 },
    });
    const [summary] = selectListsWithStats([reading], [book]);
    expect(summary.stats).toEqual({ total: 1, completed: 0, active: 1, percent: 23 });
  });
});
