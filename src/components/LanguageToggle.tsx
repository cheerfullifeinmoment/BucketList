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
      className="icon-button h-10 w-auto gap-1.5 px-3.5 text-xs font-semibold"
    >
      <Languages className="h-[18px] w-[18px]" aria-hidden="true" />
      {language === "en" ? "EN" : "中文"}
    </button>
  );
}
