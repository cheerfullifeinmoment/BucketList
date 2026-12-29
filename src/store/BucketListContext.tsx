import { useEffect, useMemo, useReducer, useRef, useState, type ReactNode } from "react";
import { DEFAULT_COLOR_THEME, isColorTheme } from "../constants/colorThemes";
import { useCloudSync } from "../hooks/useCloudSync";
import { BucketListContext, type BucketListContextValue } from "./context";
import { reducer } from "./reducer";
import { selectStats } from "./selectors";
import { loadState, saveState } from "./storage";

export function BucketListProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, undefined, () => loadState());
  const [storageError, setStorageError] = useState(false);
  const palette = isColorTheme(state.palette) ? state.palette : DEFAULT_COLOR_THEME;
  const stateRef = useRef(state);
  stateRef.current = state;
  const { status: cloudStatus, conflict: cloudConflict, resolveConflict } = useCloudSync(state, dispatch);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setStorageError(!saveState(state));
    }, 150);
    return () => window.clearTimeout(timer);
  }, [state]);

  useEffect(() => {
    // Flush the pending debounced write before the tab is hidden or closed.
    const flush = () => {
      saveState(stateRef.current);
    };
    const handleVisibilityChange = () => {
      if (document.visibilityState === "hidden") flush();
    };

    window.addEventListener("pagehide", flush);
    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => {
      window.removeEventListener("pagehide", flush);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, []);

  const value = useMemo<BucketListContextValue>(
    () => ({
      lists: state.lists,
      items: state.items,
      theme: state.theme,
      palette,
      language: state.language,
      stats: selectStats(state.items),
      storageError,
      cloudSync: { status: cloudStatus, conflict: cloudConflict, resolveConflict },
      dispatch,
    }),
    [
      state.lists,
      state.items,
      state.theme,
      palette,
      state.language,
      storageError,
      cloudStatus,
      cloudConflict,
      resolveConflict,
    ],
  );

  return <BucketListContext.Provider value={value}>{children}</BucketListContext.Provider>;
}
