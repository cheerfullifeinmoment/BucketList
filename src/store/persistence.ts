export type PersistResult = "granted" | "denied" | "unsupported";

interface StorageManagerLike {
  persist?: () => Promise<boolean>;
  persisted?: () => Promise<boolean>;
}

function getStorageManager(): StorageManagerLike | null {
  try {
    if (typeof navigator === "undefined") return null;
    const storage = (navigator as unknown as { storage?: StorageManagerLike }).storage;
    if (!storage || typeof storage.persist !== "function") return null;
    return storage;
  } catch {
    return null;
  }
}

/** Whether this browser exposes the Persistent Storage API. */
export function isPersistentStorageSupported(): boolean {
  return getStorageManager() !== null;
}

/** Ask the browser whether our origin is already protected from eviction. */
export async function isStoragePersisted(): Promise<boolean> {
  const storage = getStorageManager();
  if (!storage || typeof storage.persisted !== "function") return false;
  try {
    return await storage.persisted();
  } catch {
    return false;
  }
}

/**
 * Ask the browser to mark this site's storage as persistent so it is not
 * evicted under storage pressure. The browser may grant or deny the request.
 */
export async function requestPersistentStorage(): Promise<PersistResult> {
  const storage = getStorageManager();
  if (!storage || typeof storage.persist !== "function") return "unsupported";
  try {
    return (await storage.persist()) ? "granted" : "denied";
  } catch {
    return "denied";
  }
}
