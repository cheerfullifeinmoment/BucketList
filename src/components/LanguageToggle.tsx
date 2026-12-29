import { Languages } from "lucide-react";
import { useI18n } from "../i18n/useI18n";

export function LanguageToggle() {
  const { language, setLanguage, t } = useI18n();
  const next = language === "en" ? "zh" : "en";
  const label = t("language.switchAria");

  return (
    <button
      type="button"
      onClick={() => setLanguage(next)}
      aria-label={label}
      title={label}
      className="inline-flex h-10 items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3.5 text-xs font-semibold text-white backdrop-blur-md transition hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80"
    >
      <Languages className="h-4 w-4" aria-hidden="true" />
      {language === "en" ? "EN" : "中文"}
    </button>
  );
}
