import { render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { BucketListProvider } from "../store/BucketListContext";
import { StorageStatus } from "./StorageStatus";

const originalStorage = Object.getOwnPropertyDescriptor(navigator, "storage");

function stubStorageManager(
  manager: { persist?: () => Promise<boolean>; persisted?: () => Promise<boolean> } | undefined,
) {
  Object.defineProperty(navigator, "storage", { configurable: true, value: manager });
}

function renderStatus() {
  return render(
    <BucketListProvider>
      <StorageStatus />
    </BucketListProvider>,
  );
}

beforeEach(() => {
  window.localStorage.clear();
});

afterEach(() => {
  if (originalStorage) Object.defineProperty(navigator, "storage", originalStorage);
  else Reflect.deleteProperty(navigator, "storage");
  vi.restoreAllMocks();
  window.localStorage.clear();
});

describe("StorageStatus", () => {
  it("stays quiet when persistent storage is unsupported", async () => {
    stubStorageManager(undefined);
    const { container } = renderStatus();

    await waitFor(() => expect(container).toBeEmptyDOMElement());
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /try again/i })).not.toBeInTheDocument();
  });

  it("requests persistent storage on mount and reports success", async () => {
    const persist = vi.fn().mockResolvedValue(true);
    stubStorageManager({ persist, persisted: vi.fn().mockResolvedValue(false) });
    renderStatus();

    expect(await screen.findByText(/Browser storage protected from automatic cleanup/i)).toBeInTheDocument();
    expect(persist).toHaveBeenCalledOnce();
  });

  it("skips the request when storage is already persistent", async () => {
    const persist = vi.fn();
    stubStorageManager({ persist, persisted: vi.fn().mockResolvedValue(true) });
    renderStatus();

    expect(await screen.findByText(/Browser storage protected from automatic cleanup/i)).toBeInTheDocument();
    expect(persist).not.toHaveBeenCalled();
  });

  it("treats a declined request as normal and shows no warning", async () => {
    const persist = vi.fn().mockResolvedValue(false);
    stubStorageManager({ persist, persisted: vi.fn().mockResolvedValue(false) });
    const { container } = renderStatus();

    await waitFor(() => expect(persist).toHaveBeenCalledOnce());
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /try again/i })).not.toBeInTheDocument();
    expect(container).toBeEmptyDOMElement();
  });

  it("warns when changes cannot be saved to browser storage", async () => {
    stubStorageManager({ persist: vi.fn().mockResolvedValue(true), persisted: vi.fn().mockResolvedValue(false) });
    const setItem = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("QuotaExceededError");
    });
    renderStatus();

    expect(await screen.findByRole("alert")).toHaveTextContent("Export a JSON backup");
    setItem.mockRestore();
  });
});
