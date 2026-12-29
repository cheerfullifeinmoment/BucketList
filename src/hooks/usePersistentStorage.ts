import { useCallback, useEffect, useRef, useState } from "react";
import {
  isPersistentStorageSupported,
  isStoragePersisted,
  requestPersistentStorage,
  type PersistResult,
} from "../store/persistence";

export type PersistentStorageStatus = "checking" | "persisted" | "denied" | "unsupported";

export function usePersistentStorage() {
  const [status, setStatus] = useState<PersistentStorageStatus>("checking");
  const startedRef = useRef(false);

  const request = useCallback(async (): Promise<PersistResult> => {
    const result = await requestPersistentStorage();
    setStatus(result === "granted" ? "persisted" : result === "unsupported" ? "unsupported" : "denied");
    return result;
  }, []);

  useEffect(() => {
    if (startedRef.current) return;
    startedRef.current = true;

    void (async () => {
      if (!isPersistentStorageSupported()) {
        setStatus("unsupported");
        return;
      }
      if (await isStoragePersisted()) {
        setStatus("persisted");
        return;
      }
      await request();
    })();
  }, [request]);

  return { status, request };
}
