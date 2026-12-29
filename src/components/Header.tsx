import { Sparkles } from "lucide-react";
import heroImage from "../assets/hero.svg";
import { useI18n } from "../i18n/useI18n";
import { AuthMenu } from "./AuthMenu";
import { CloudSyncStatus } from "./CloudSyncStatus";
import { DataActions } from "./DataActions";
import { LanguageToggle } from "./LanguageToggle";
import { ProgressSummary } from "./ProgressSummary";
import { ThemeToggle } from "./ThemeToggle";

interface HeaderProps {
  onAnnounce: (message: string) => void;
  onImported: () => void;
}

export function Header({ onAnnounce, onImported }: HeaderProps) {
  const { language, t } = useI18n();

  return (
    <header className="relative overflow-hidden rounded-[2rem] border border-white/10 shadow-[0_30px_80px_-40px_rgba(30,27,75,0.85)] sm:rounded-[2.5rem]">
      <img src={heroImage} alt="" className="absolute inset-0 h-full w-full object-cover" />
      <div className="absolute inset-0 bg-slate-950/35" aria-hidden="true" />
      <div
        className="absolute inset-0 bg-gradient-to-tr from-slate-950/90 via-slate-950/45 to-transparent"
        aria-hidden="true"
      />

      <div className="relative flex min-h-[21rem] flex-col justify-between gap-10 p-6 sm:min-h-[24rem] sm:p-8 lg:p-10">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.22em] text-white/90 backdrop-blur-md">
            <Sparkles className="h-3.5 w-3.5 text-amber-200" aria-hidden="true" />
            {t("brand.name")}
          </span>
          <div className="flex items-center gap-2">
            <DataActions onAnnounce={onAnnounce} onImported={onImported} />
            <LanguageToggle />
            <CloudSyncStatus />
            <ThemeToggle />
            <AuthMenu />
          </div>
        </div>

        <div className="flex flex-col gap-7 md:flex-row md:items-end md:justify-between">
          <div className="max-w-xl">
            <h1 className="font-serif text-4xl font-semibold leading-[1.05] tracking-tight text-white sm:text-5xl lg:text-6xl">
              {t("header.titleLead")}
              {language === "en" ? " " : ""}
              <span className="whitespace-nowrap italic text-amber-200">{t("header.titleAccent")}</span>
            </h1>
            <p className="mt-4 max-w-md text-sm leading-relaxed text-white/80 sm:text-base">{t("header.tagline")}</p>
          </div>
          <ProgressSummary />
        </div>
      </div>
    </header>
  );
}
