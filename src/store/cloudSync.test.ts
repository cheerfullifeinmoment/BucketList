import { beforeEach, describe, expect, it } from "vitest";
import type { BucketItem, GoalList, PersistedState } from "../types";
import {
  SYNC_META_KEY,
  decideSync,
  hashState,
  readSyncMeta,
  writeSyncMeta,
  type CloudDocument,
  type SyncMeta,
} from "./cloudSync";

const list: GoalList = {
  id: "list-1",
  title: "Reading",
  cover: "aurora",
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
};

const item: BucketItem = {
  id: "item-1",
  listId: "list-1",
  title: "Dune",
  priority: "medium",
  completed: false,
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
};

const base: PersistedState = {
  version: 4,
  lists: [list],
  items: [item],
  theme: "light",
  palette: "terracotta",
  language: "en",
};

const empty: PersistedState = {
  version: 4,
  lists: [],
  items: [],
  theme: "light",
  palette: "terracotta",
  language: "en",
};

function remoteDoc(state: PersistedState, etag = '"etag-1"'): CloudDocument {
  return { state, etag };
}

describe("hashState", () => {
  it("is stable regardless of object key order", () => {
    const reordered = {
      items: [item],
      lists: [list],
      language: base.language,
      theme: base.theme,
      palette: base.palette,
      version: base.version,
    } as PersistedState;
    expect(hashState(base)).toBe(hashState(reordered));
  });

  it("changes when the content changes", () => {
    expect(hashState({ ...base, theme: "dark" })).not.toBe(hashState(base));
    expect(hashState({ ...base, palette: "indigo" })).not.toBe(hashState(base));
  });
});

describe("sync metadata", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("round-trips the last synced etag and hash", () => {
    const meta: SyncMeta = { etag: '"etag-1"', hash: "abc" };
    expect(writeSyncMeta(meta)).toBe(true);
    expect(readSyncMeta()).toEqual(meta);
  });

  it("ignores missing or malformed metadata", () => {
    expect(readSyncMeta()).toBeNull();
    window.localStorage.setItem(SYNC_META_KEY, "{not json");
    expect(readSyncMeta()).toBeNull();
    window.localStorage.setItem(SYNC_META_KEY, JSON.stringify({ etag: 5, hash: "abc" }));
    expect(readSyncMeta()).toBeNull();
  });
});

describe("decideSync", () => {
  it("pushes local state when the cloud has no document", () => {
    expect(decideSync(base, null, null)).toEqual({ type: "push", etag: null, state: base });
  });

  it("adopts an existing cloud document when this browser is new and empty", () => {
    const remote = remoteDoc(base);
    expect(decideSync(empty, null, remote)).toEqual({ type: "adopt", remote });
  });

  it("marks identical local and remote states as synced with the remote etag", () => {
    const remote = remoteDoc(base);
    expect(decideSync(base, null, remote)).toEqual({
      type: "synced",
      meta: { etag: remote.etag, hash: hashState(base) },
    });
  });

  it("asks for a first-sync decision when both local and remote have different data", () => {
    const remote = remoteDoc({ ...base, theme: "dark" });
    expect(decideSync(base, null, remote)).toEqual({
      type: "conflict",
      conflict: { kind: "first-sync", remote },
    });
  });

  it("stays in sync when neither side changed", () => {
    const meta: SyncMeta = { etag: '"etag-1"', hash: hashState(base) };
    expect(decideSync(base, meta, remoteDoc(base))).toEqual({ type: "synced", meta });
  });

  it("pushes local edits when the remote etag has not changed", () => {
    const meta: SyncMeta = { etag: '"etag-1"', hash: hashState(base) };
    const changed: PersistedState = { ...base, theme: "dark" };
    expect(decideSync(changed, meta, remoteDoc(base))).toEqual({
      type: "push",
      etag: '"etag-1"',
      state: changed,
    });
  });

  it("adopts remote changes when local is clean", () => {
    const meta: SyncMeta = { etag: '"etag-1"', hash: hashState(base) };
    const remote = remoteDoc({ ...base, theme: "dark" }, '"etag-2"');
    expect(decideSync(base, meta, remote)).toEqual({ type: "adopt", remote });
  });

  it("reports a conflict when both local and remote changed", () => {
    const meta: SyncMeta = { etag: '"etag-1"', hash: hashState(base) };
    const localChanged: PersistedState = { ...base, theme: "dark" };
    const remote = remoteDoc({ ...base, language: "zh" }, '"etag-2"');
    expect(decideSync(localChanged, meta, remote)).toEqual({
      type: "conflict",
      conflict: { kind: "update", remote },
    });
  });

  it("re-uploads local data if the cloud document disappeared", () => {
    const meta: SyncMeta = { etag: '"etag-1"', hash: hashState(base) };
    expect(decideSync(base, meta, null)).toEqual({ type: "push", etag: null, state: base });
  });

  it("treats identical content with a new etag as synced", () => {
    const meta: SyncMeta = { etag: '"etag-1"', hash: "stale" };
    const remote = remoteDoc(base, '"etag-2"');
    expect(decideSync(base, meta, remote)).toEqual({
      type: "synced",
      meta: { etag: '"etag-2"', hash: hashState(base) },
    });
  });
});
