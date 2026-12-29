import { useEffect, useState } from "react";
import { DEFAULT_COLOR_THEME, isColorTheme } from "../constants/colorThemes";
import type { ColorTheme, Theme } from "../types";
import { useBucketList } from "./useBucketList";

function getSystemTheme(): "light" | "dark" {
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

export function useTheme() {
  const { theme, palette: storedPalette, dispatch } = useBucketList();
  const [systemTheme, setSystemTheme] = useState<"light" | "dark">(getSystemTheme);
  const palette = isColorTheme(storedPalette) ? storedPalette : DEFAULT_COLOR_THEME;

  useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const handleChange = (event: MediaQueryListEvent) => {
      setSystemTheme(event.matches ? "dark" : "light");
    };
    media.addEventListener("change", handleChange);
    return () => media.removeEventListener("change", handleChange);
  }, []);

  const resolvedTheme: "light" | "dark" = theme === "system" ? systemTheme : theme;

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle("dark", resolvedTheme === "dark");
    root.dataset.palette = palette;
  }, [resolvedTheme, palette]);

  const setTheme = (next: Theme) => dispatch({ type: "SET_THEME", payload: { theme: next } });
  const setPalette = (next: ColorTheme) => dispatch({ type: "SET_PALETTE", payload: { palette: next } });

  return { theme, resolvedTheme, palette, setTheme, setPalette };
}
