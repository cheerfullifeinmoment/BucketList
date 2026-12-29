import heroImage from "../assets/hero.svg";
import { getCover } from "../constants/covers";
import { useI18n } from "../i18n/useI18n";
import { AuthMenu } from "./AuthMenu";
import { BrandMark } from "./BrandMark";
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
  const tagline = t("header.tagline");
  const separator = language === "en" ? ", " : "，";
  const separatorIndex = tagline.indexOf(separator);
  const taglineLead =
    separatorIndex >= 0 ? `${tagline.slice(0, separatorIndex)}${language === "en" ? "," : "，"}` : tagline;
  const taglineTail = separatorIndex >= 0 ? tagline.slice(separatorIndex + separator.length) : "";

  return (
    <header className="relative">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-paper-line pb-4">
        <BrandMark />
        <div className="flex flex-wrap items-center gap-2">
          <DataActions onAnnounce={onAnnounce} onImported={onImported} />
          <LanguageToggle />
          <CloudSyncStatus />
          <ThemeToggle />
          <AuthMenu />
        </div>
      </div>

      <div className="grid gap-8 pb-0 pt-6 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:items-center lg:gap-12 lg:pb-2 lg:pt-8">
        <div className="min-w-0 max-w-2xl">
          <h1
            className={[
              "font-serif text-4xl font-semibold text-ink sm:text-5xl",
              language === "en"
                ? "leading-[0.95] tracking-[-0.04em]"
                : "leading-[1.16] tracking-[-0.02em] sm:leading-[1.08]",
            ].join(" ")}
          >
            {t("header.titleLead")}
            <span
              className={["block whitespace-nowrap", language === "en" ? "italic text-accent" : "text-accent"].join(
                " ",
              )}
            >
              {t("header.titleAccent")}
            </span>
          </h1>
          <p className="mt-4 max-w-xl text-base leading-relaxed text-ink-soft">
            {taglineLead}
            {taglineTail && (
              <>
                <br />
                {taglineTail}
              </>
            )}
          </p>
          <div className="mt-5 border-t border-paper-line pt-4">
            <ProgressSummary />
          </div>
        </div>

        <div
          className="relative mx-auto w-full max-w-[22rem] pb-4 pl-4 pr-1 sm:max-w-[25rem] sm:pb-5 sm:pl-8"
          aria-hidden="true"
        >
          <div className="absolute left-0 top-8 hidden w-32 -rotate-[9deg] overflow-hidden rounded-[1rem] border-[5px] border-paper-card bg-paper-card shadow-paper sm:block sm:w-36">
            <img src={getCover("lagoon").src} alt="" className="aspect-[4/3] w-full object-cover" />
          </div>
          <div className="relative z-10 ml-auto w-[86%] rotate-[1.4deg] overflow-hidden rounded-[1.35rem] border-[6px] border-paper-card bg-paper-card shadow-paper-lg">
            <img src={heroImage} alt="" className="aspect-[16/10] w-full rounded-[0.95rem] object-cover" />
          </div>
          <div className="absolute bottom-0 right-0 z-20 w-24 rotate-[7deg] overflow-hidden rounded-[0.9rem] border-[4px] border-paper-card bg-paper-card shadow-print sm:w-32">
            <img src={getCover("cosmos").src} alt="" className="aspect-[4/3] w-full object-cover" />
          </div>
        </div>
      </div>
    </header>
  );
}
