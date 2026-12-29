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
      className="icon-button"
    >
      <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
    </button>
  );
}
