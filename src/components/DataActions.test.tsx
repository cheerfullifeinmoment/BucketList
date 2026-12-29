import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useBucketList } from "../hooks/useBucketList";
import { BucketListProvider } from "../store/BucketListContext";
import { STORAGE_KEY } from "../store/storage";
import type { PersistedState } from "../types";
import { DataActions } from "./DataActions";

function DataSnapshot() {
  const { lists, items } = useBucketList();
  return (
    <>
      <ul aria-label="Lists">
        {lists.map((list) => (
          <li key={list.id}>{list.title}</li>
        ))}
      </ul>
      <ul aria-label="Items">
        {items.map((item) => (
          <li key={item.id}>{item.title}</li>
        ))}
      </ul>
    </>
  );
}

const existing: PersistedState = {
  version: 4,
  theme: "light",
  palette: "terracotta",
  language: "en",
  lists: [
    {
      id: "list-existing",
      title: "Travel",
      cover: "lagoon",
      createdAt: "2026-01-01T00:00:00.000Z",
      updatedAt: "2026-01-01T00:00:00.000Z",
    },
  ],
  items: [
    {
      id: "existing-1",
      listId: "list-existing",
      title: "Existing dream",
      priority: "high",
      completed: false,
      createdAt: "2026-01-01T00:00:00.000Z",
      updatedAt: "2026-01-01T00:00:00.000Z",
    },
  ],
};

const backup: PersistedState = {
  version: 4,
  theme: "dark",
  palette: "indigo",
  language: "en",
  lists: [
    {
      id: "list-imported",
      title: "豆瓣电影 250",
      cover: "cosmos",
      createdAt: "2026-01-01T00:00:00.000Z",
      updatedAt: "2026-01-01T00:00:00.000Z",
    },
  ],
  items: [
    {
      id: "imported-1",
      listId: "list-imported",
      title: "Run a marathon",
      priority: "medium",
      completed: false,
      progress: { start: 0, end: 42, current: 10 },
      createdAt: "2026-01-01T00:00:00.000Z",
      updatedAt: "2026-01-01T00:00:00.000Z",
    },
  ],
};

const legacyBackup = {
  version: 1,
  theme: "light",
  items: [
    {
      id: "old-1",
      title: "Old dream",
      category: "travel",
      priority: "medium",
      completed: false,
      createdAt: "2026-01-01T00:00:00.000Z",
      updatedAt: "2026-01-01T00:00:00.000Z",
    },
  ],
};

function mockFile(text: string, size?: number): File {
  return { text: () => Promise.resolve(text), size } as unknown as File;
}

function chooseFile(file: File) {
  const input = screen.getByTestId("import-file-input");
  Object.defineProperty(input, "files", { value: [file], configurable: true });
  fireEvent.change(input);
}

function seedStorage(state: PersistedState) {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function readBlob(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsText(blob);
  });
}

function renderActions() {
  const onAnnounce = vi.fn();
  const onImported = vi.fn();
  render(
    <BucketListProvider>
      <DataActions onAnnounce={onAnnounce} onImported={onImported} />
      <DataSnapshot />
    </BucketListProvider>,
  );
  return { onAnnounce, onImported };
}

beforeEach(() => {
  window.localStorage.clear();
});

afterEach(() => {
  vi.restoreAllMocks();
  Reflect.deleteProperty(URL, "createObjectURL");
  Reflect.deleteProperty(URL, "revokeObjectURL");
  window.localStorage.clear();
});

describe("DataActions", () => {
  it("shows an error and keeps existing data for invalid backup files", async () => {
    seedStorage(existing);
    renderActions();
    chooseFile(mockFile("{not json"));

    expect(await screen.findByRole("alert")).toHaveTextContent("isn't a valid BucketList backup");
    expect(screen.getByText("Existing dream")).toBeInTheDocument();
    expect(screen.getByText("Travel")).toBeInTheDocument();
  });

  it("rejects a backup containing an invalid item instead of silently dropping it", async () => {
    seedStorage(existing);
    renderActions();
    const broken = {
      version: 2,
      lists: backup.lists,
      items: [backup.items[0], { ...backup.items[0], id: "broken", title: "   " }],
    };
    chooseFile(mockFile(JSON.stringify(broken)));

    expect(await screen.findByRole("alert")).toHaveTextContent("isn't a valid BucketList backup");
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
    expect(screen.getByText("Existing dream")).toBeInTheDocument();
  });

  it("rejects backup files above the size limit", async () => {
    renderActions();
    chooseFile(mockFile("{}", 21 * 1024 * 1024));

    expect(await screen.findByRole("alert")).toHaveTextContent("too large to import");
  });

  it("explains what will be replaced and swaps lists and items after confirmation", async () => {
    seedStorage(existing);
    const { onAnnounce, onImported } = renderActions();
    chooseFile(mockFile(JSON.stringify(backup)));

    expect(await screen.findByRole("alertdialog")).toHaveTextContent(
      "replace your current 1 list (1 item) with 1 list (1 item) from the backup",
    );
    fireEvent.click(screen.getByRole("button", { name: "Import" }));

    expect(await screen.findByText("Run a marathon")).toBeInTheDocument();
    expect(screen.getByText("豆瓣电影 250")).toBeInTheDocument();
    expect(screen.queryByText("Existing dream")).not.toBeInTheDocument();
    expect(screen.queryByText("Travel")).not.toBeInTheDocument();
    expect(onImported).toHaveBeenCalledOnce();
    expect(onAnnounce).toHaveBeenCalledWith("Imported 1 item in 1 list from backup.");
  });

  it("upgrades a legacy v1 backup into lists on import", async () => {
    seedStorage(existing);
    const { onAnnounce } = renderActions();
    chooseFile(mockFile(JSON.stringify(legacyBackup)));

    expect(await screen.findByRole("alertdialog")).toHaveTextContent("1 list (1 item)");
    fireEvent.click(screen.getByRole("button", { name: "Import" }));

    expect(await screen.findByText("Old dream")).toBeInTheDocument();
    expect(screen.getByText("Travel")).toBeInTheDocument();
    expect(onAnnounce).toHaveBeenCalledWith("Imported 1 item in 1 list from backup.");
  });

  it("keeps the current data when the import is cancelled", async () => {
    seedStorage(existing);
    const { onAnnounce, onImported } = renderActions();
    chooseFile(mockFile(JSON.stringify(backup)));

    expect(await screen.findByRole("alertdialog")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));

    expect(screen.getByText("Existing dream")).toBeInTheDocument();
    expect(screen.queryByText("Run a marathon")).not.toBeInTheDocument();
    expect(onImported).not.toHaveBeenCalled();
    expect(onAnnounce).not.toHaveBeenCalled();
  });

  it("downloads lists, items and theme as a JSON backup", async () => {
    seedStorage(existing);
    const createObjectURL = vi.fn<(blob: Blob) => string>(() => "blob:mock-backup");
    const revokeObjectURL = vi.fn();
    Object.defineProperty(URL, "createObjectURL", { configurable: true, writable: true, value: createObjectURL });
    Object.defineProperty(URL, "revokeObjectURL", { configurable: true, writable: true, value: revokeObjectURL });
    let downloadName = "";
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (
      this: HTMLAnchorElement,
    ) {
      downloadName = this.download;
    });

    const { onAnnounce } = renderActions();
    fireEvent.click(screen.getByRole("button", { name: "Export data as JSON" }));

    const blob = createObjectURL.mock.calls[0][0];
    expect(JSON.parse(await readBlob(blob))).toEqual(existing);
    expect(downloadName).toMatch(/^bucketlist-\d{4}-\d{2}-\d{2}\.json$/);
    expect(clickSpy).toHaveBeenCalledOnce();
    expect(onAnnounce).toHaveBeenCalledWith("Exported 1 item in 1 list to a backup file.");
    expect(document.querySelector("a[download]")).toBeNull();
  });

  it("adopts the language carried by a v4 backup", async () => {
    seedStorage(existing);
    const chineseBackup: PersistedState = { ...backup, language: "zh" };
    const { onAnnounce } = renderActions();
    chooseFile(mockFile(JSON.stringify(chineseBackup)));

    expect(await screen.findByRole("alertdialog")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Import" }));

    expect(await screen.findByRole("button", { name: "导出 JSON 数据" })).toBeInTheDocument();
    expect(onAnnounce).toHaveBeenCalledWith("已从备份导入 1 个条目，共 1 个列表。");
  });
});
