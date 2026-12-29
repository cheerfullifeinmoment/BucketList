import { useContext } from "react";
import { BucketListContext } from "../store/context";
import type { Language } from "../types";
import { translate, type TranslationKey } from "./translations";

export function useI18n() {
  const context = useContext(BucketListContext);
  const language: Language = context?.language ?? "en";

  const t = (key: TranslationKey, params?: Record<string, string | number>) => translate(language, key, params);

  const formatCount = (unit: "item" | "list", value: number) => {
    const key =
      unit === "item"
        ? value === 1
          ? "unit.item.one"
          : "unit.item.other"
        : value === 1
          ? "unit.list.one"
          : "unit.list.other";
    return translate(language, key, { count: value });
  };

  const setLanguage = (next: Language) => {
    context?.dispatch({ type: "SET_LANGUAGE", payload: { language: next } });
  };

  return { language, t, formatCount, setLanguage };
}
