import { Monitor, Moon, Sun } from "lucide-react";
import { useTheme } from "../hooks/useTheme";
import type { TranslationKey } from "../i18n/translations";
import { useI18n } from "../i18n/useI18n";
import type { Theme } from "../types";

const ICONS = { light: Sun, dark: Moon, system: Monitor } as const;
const LABEL_KEYS: Record<Theme, TranslationKey> = {
  light: "theme.light",
  dark: "theme.dark",
  system: "theme.system",
};

export function ThemeToggle() {
  const { theme, cycleTheme } = useTheme();
  const { t } = useI18n();
  const Icon = ICONS[theme];
  const label = t(LABEL_KEYS[theme]);

  return (
    <button
      type="button"
      onClick={cycleTheme}
      aria-label={t("theme.aria", { label })}
      title={label}
      className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white backdrop-blur-md transition hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80"
    >
      <Icon className="h-5 w-5" aria-hidden="true" />
    </button>
  );
}
