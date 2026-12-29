import { useI18n } from "../i18n/useI18n";

interface ProgressRingProps {
  percent: number;
  size?: number;
  strokeWidth?: number;
  tone?: "brand" | "inverse";
}

export function ProgressRing({ percent, size = 64, strokeWidth = 6, tone = "brand" }: ProgressRingProps) {
  const { t } = useI18n();
  const clamped = Math.min(100, Math.max(0, percent));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (clamped / 100) * circumference;
  const center = size / 2;

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      role="img"
      aria-label={t("progress.ringAria", { percent: clamped })}
      className="-rotate-90 shrink-0"
    >
      <circle
        cx={center}
        cy={center}
        r={radius}
        fill="none"
        strokeWidth={strokeWidth}
        className={tone === "inverse" ? "stroke-white/20" : "stroke-slate-200 dark:stroke-slate-700"}
      />
      <circle
        cx={center}
        cy={center}
        r={radius}
        fill="none"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeDasharray={circumference}
        strokeDashoffset={dashOffset}
        className={[
          "transition-[stroke-dashoffset] duration-700 ease-out motion-reduce:transition-none",
          tone === "inverse" ? "stroke-white" : "stroke-indigo-600 dark:stroke-indigo-400",
        ].join(" ")}
      />
    </svg>
  );
}
