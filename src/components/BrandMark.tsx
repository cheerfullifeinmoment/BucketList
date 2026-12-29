import { Sparkles } from "lucide-react";
import { useI18n } from "../i18n/useI18n";

interface BrandMarkProps {
  className?: string;
}

/** Editorial wordmark shared by the overview masthead and the list-detail top bar. */
export function BrandMark({ className = "" }: BrandMarkProps) {
  const { t } = useI18n();

  return (
    <span
      className={[
        "inline-flex items-center gap-2 font-serif text-base font-semibold leading-none tracking-tight",
        className,
      ].join(" ")}
    >
      <Sparkles className="h-4 w-4 shrink-0 text-accent" strokeWidth={1.75} aria-hidden="true" />
      {t("brand.name")}
    </span>
  );
}
