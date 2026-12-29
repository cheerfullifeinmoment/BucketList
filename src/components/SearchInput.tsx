import { Search, X } from "lucide-react";
import { useI18n } from "../i18n/useI18n";

interface SearchInputProps {
  value: string;
  onChange: (value: string) => void;
}

export function SearchInput({ value, onChange }: SearchInputProps) {
  const { t } = useI18n();

  return (
    <div className="relative min-w-[200px] flex-1">
      <Search
        className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-faint"
        aria-hidden="true"
      />
      <input
        type="text"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={t("search.placeholder")}
        aria-label={t("search.aria")}
        className="w-full rounded-[0.9rem] border border-paper-line bg-paper-card py-2.5 pl-11 pr-10 text-base text-ink transition placeholder:text-ink-faint hover:border-ink/25 focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20 sm:text-sm"
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange("")}
          aria-label={t("search.clear")}
          className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-ink-faint transition hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
