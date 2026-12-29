import { Check, Monitor, Moon, Sun, X } from "lucide-react";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { COLOR_THEMES } from "../constants/colorThemes";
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
const MODE_OPTIONS: readonly { id: Theme; labelKey: TranslationKey }[] = [
  { id: "light", labelKey: "theme.mode.light" },
  { id: "dark", labelKey: "theme.mode.dark" },
  { id: "system", labelKey: "theme.mode.system" },
];

const PANEL_WIDTH = 288;
const PANEL_GAP = 8;
const VIEWPORT_MARGIN = 16;

interface MenuPosition {
  top: number;
  left: number;
  width: number;
}

export function ThemeToggle() {
  const { theme, palette, setTheme, setPalette } = useTheme();
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [menuPosition, setMenuPosition] = useState<MenuPosition>({
    top: 0,
    left: VIEWPORT_MARGIN,
    width: PANEL_WIDTH,
  });
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const headingId = useId();
  const panelId = useId();

  const Icon = ICONS[theme];
  const paletteOption = COLOR_THEMES.find((option) => option.id === palette) ?? COLOR_THEMES[0];
  const label = `${t(LABEL_KEYS[theme])} · ${t(paletteOption.labelKey)}`;

  const updatePosition = useCallback(() => {
    const trigger = triggerRef.current;
    if (!trigger) return;
    const rect = trigger.getBoundingClientRect();
    const width = Math.min(PANEL_WIDTH, window.innerWidth - VIEWPORT_MARGIN * 2);
    const left = Math.min(
      Math.max(VIEWPORT_MARGIN, rect.right - width),
      Math.max(VIEWPORT_MARGIN, window.innerWidth - width - VIEWPORT_MARGIN),
    );
    setMenuPosition({ top: rect.bottom + PANEL_GAP, left, width });
  }, []);

  useEffect(() => {
    if (!open) return;
    updatePosition();

    const handleResize = () => updatePosition();
    const handleScroll = () => updatePosition();
    const handlePointerDown = (event: PointerEvent) => {
      if (rootRef.current?.contains(event.target as Node)) return;
      setOpen(false);
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      triggerRef.current?.focus();
    };

    window.addEventListener("resize", handleResize);
    window.addEventListener("scroll", handleScroll, true);
    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("resize", handleResize);
      window.removeEventListener("scroll", handleScroll, true);
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, updatePosition]);

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={triggerRef}
        type="button"
        onClick={() => {
          if (!open) updatePosition();
          setOpen((current) => !current);
        }}
        aria-label={t("theme.aria", { label })}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        title={label}
        className={`icon-button ${open ? "border-ink/25 text-ink" : ""}`}
      >
        <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
      </button>

      {open && (
        <div
          id={panelId}
          role="dialog"
          aria-labelledby={headingId}
          className="fixed z-50 rounded-[1.1rem] border border-paper-line bg-paper-card p-4 text-ink shadow-modal"
          style={{ top: menuPosition.top, left: menuPosition.left, width: menuPosition.width }}
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 id={headingId} className="font-serif text-base font-semibold leading-tight text-ink">
                {t("theme.menuTitle")}
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-ink-soft">{t("theme.menuSubtitle")}</p>
            </div>
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                triggerRef.current?.focus();
              }}
              aria-label={t("theme.close")}
              className="-mr-1 -mt-1 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-ink-faint transition hover:bg-paper hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <p className="mt-4 text-xs font-semibold uppercase tracking-[0.16em] text-ink-soft">
            {t("theme.paletteTitle")}
          </p>
          <div className="mt-2 grid grid-cols-2 gap-2">
            {COLOR_THEMES.map((option) => {
              const selected = option.id === palette;
              return (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => setPalette(option.id)}
                  aria-pressed={selected}
                  className={[
                    "rounded-xl border p-2 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent",
                    selected
                      ? "border-accent bg-accent-soft/60"
                      : "border-paper-line bg-paper/35 hover:border-ink/25 hover:bg-paper",
                  ].join(" ")}
                >
                  <span className="flex h-8 overflow-hidden rounded-lg border border-paper-line/80" aria-hidden="true">
                    <span
                      className="flex flex-1 items-center justify-center"
                      style={{ backgroundColor: option.preview.lightPaper }}
                    >
                      <span
                        className="h-3.5 w-3.5 rounded-full"
                        style={{ backgroundColor: option.preview.lightAccent }}
                      />
                    </span>
                    <span
                      className="flex flex-1 items-center justify-center"
                      style={{ backgroundColor: option.preview.darkPaper }}
                    >
                      <span
                        className="h-3.5 w-3.5 rounded-full"
                        style={{ backgroundColor: option.preview.darkAccent }}
                      />
                    </span>
                  </span>
                  <span className="mt-1.5 flex items-center justify-between gap-1 text-xs font-semibold text-ink">
                    {t(option.labelKey)}
                    {selected && <Check className="h-3.5 w-3.5 shrink-0 text-accent" aria-hidden="true" />}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="mt-4 border-t border-paper-line pt-3">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-ink-soft">
              {t("theme.appearanceTitle")}
            </p>
            <div className="mt-2 grid grid-cols-3 gap-1 rounded-xl border border-paper-line bg-paper/60 p-1">
              {MODE_OPTIONS.map((option) => {
                const ModeIcon = ICONS[option.id];
                const selected = option.id === theme;
                return (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => setTheme(option.id)}
                    aria-pressed={selected}
                    className={[
                      "inline-flex items-center justify-center gap-1.5 rounded-[0.6rem] px-2 py-1.5 text-xs font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent",
                      selected ? "bg-paper-card text-ink shadow-sm" : "text-ink-soft hover:text-ink",
                    ].join(" ")}
                  >
                    <ModeIcon className="h-3.5 w-3.5" aria-hidden="true" />
                    {t(option.labelKey)}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
