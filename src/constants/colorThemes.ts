import type { TranslationKey } from "../i18n/translations";
import type { ColorTheme } from "../types";

interface ColorThemePreview {
  lightPaper: string;
  lightAccent: string;
  darkPaper: string;
  darkAccent: string;
}

export interface ColorThemeOption {
  id: ColorTheme;
  labelKey: TranslationKey;
  preview: ColorThemePreview;
}

export const COLOR_THEMES: readonly ColorThemeOption[] = [
  {
    id: "terracotta",
    labelKey: "theme.palette.terracotta",
    preview: { lightPaper: "#f4eee3", lightAccent: "#a6472c", darkPaper: "#14110e", darkAccent: "#e28d63" },
  },
  {
    id: "indigo",
    labelKey: "theme.palette.indigo",
    preview: { lightPaper: "#eef0f2", lightAccent: "#3d5f8a", darkPaper: "#10161d", darkAccent: "#7ea6d8" },
  },
  {
    id: "plum",
    labelKey: "theme.palette.plum",
    preview: { lightPaper: "#f5eef0", lightAccent: "#8d3f5d", darkPaper: "#171114", darkAccent: "#d88fa9" },
  },
  {
    id: "pine",
    labelKey: "theme.palette.pine",
    preview: { lightPaper: "#eef1eb", lightAccent: "#2f6b5a", darkPaper: "#101715", darkAccent: "#7db8a3" },
  },
];

export const DEFAULT_COLOR_THEME: ColorTheme = "terracotta";

export function isColorTheme(value: unknown): value is ColorTheme {
  return COLOR_THEMES.some((theme) => theme.id === value);
}
