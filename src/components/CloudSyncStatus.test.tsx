import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { CloudSyncStatus as CloudSyncStatusValue } from "../store/cloudSync";
import { BucketListContext, type BucketListContextValue } from "../store/context";
import { CloudSyncStatus } from "./CloudSyncStatus";

function renderStatus(status: CloudSyncStatusValue, language: "en" | "zh" = "en") {
  const value: BucketListContextValue = {
    lists: [],
    items: [],
    theme: "light",
    palette: "terracotta",
    language,
    stats: { total: 0, completed: 0, active: 0, percent: 0 },
    storageError: false,
    cloudSync: { status, conflict: null, resolveConflict: vi.fn() },
    dispatch: vi.fn(),
  };
  return render(
    <BucketListContext.Provider value={value}>
      <CloudSyncStatus />
    </BucketListContext.Provider>,
  );
}

describe("CloudSyncStatus", () => {
  it("shows a visible short label for every sync state", () => {
    const cases: [CloudSyncStatusValue, string, string][] = [
      ["checking", "Checking cloud sync…", "Checking…"],
      ["synced", "Synced to cloud", "Synced"],
      ["syncing", "Saving to cloud…", "Saving…"],
      ["unavailable", "Cloud sync is not available — changes are saved in this browser", "Local only"],
      ["offline", "Cloud offline — changes are saved in this browser", "Offline"],
      ["conflict", "Cloud data needs your decision", "Check sync"],
      ["error", "Cloud sync error", "Sync failed"],
    ];

    for (const [status, fullLabel, shortLabel] of cases) {
      const { unmount } = renderStatus(status);
      const badge = screen.getByRole("status", { name: fullLabel });
      expect(badge).toHaveTextContent(shortLabel);
      unmount();
    }
  });

  it("uses the Chinese status copy when the interface language is Chinese", () => {
    renderStatus("syncing", "zh");
    const badge = screen.getByRole("status", { name: "正在保存到云端…" });
    expect(badge).toHaveTextContent("保存中…");
  });
});
