import { afterEach, describe, expect, it, vi } from "vitest";
import { isPersistentStorageSupported, isStoragePersisted, requestPersistentStorage } from "./persistence";

const originalStorage = Object.getOwnPropertyDescriptor(navigator, "storage");

function stubStorage(manager: { persist?: () => Promise<boolean>; persisted?: () => Promise<boolean> } | undefined) {
  Object.defineProperty(navigator, "storage", { configurable: true, value: manager });
}

afterEach(() => {
  if (originalStorage) Object.defineProperty(navigator, "storage", originalStorage);
  else Reflect.deleteProperty(navigator, "storage");
});

describe("persistent storage helpers", () => {
  it("reports unsupported when the API is missing", async () => {
    stubStorage(undefined);
    expect(isPersistentStorageSupported()).toBe(false);
    expect(await isStoragePersisted()).toBe(false);
    expect(await requestPersistentStorage()).toBe("unsupported");
  });

  it("maps persist results to granted or denied", async () => {
    stubStorage({ persist: vi.fn().mockResolvedValue(true), persisted: vi.fn().mockResolvedValue(false) });
    expect(isPersistentStorageSupported()).toBe(true);
    expect(await isStoragePersisted()).toBe(false);
    expect(await requestPersistentStorage()).toBe("granted");
  });

  it("treats false or rejected persist calls as denied", async () => {
    stubStorage({ persist: vi.fn().mockResolvedValue(false) });
    expect(await requestPersistentStorage()).toBe("denied");

    stubStorage({ persist: vi.fn().mockRejectedValue(new Error("nope")) });
    expect(await requestPersistentStorage()).toBe("denied");
  });

  it("treats a rejected persisted check as not persisted", async () => {
    stubStorage({ persist: vi.fn(), persisted: vi.fn().mockRejectedValue(new Error("nope")) });
    expect(await isStoragePersisted()).toBe(false);
  });
});
