import { useReducedMotion } from "framer-motion";
import { Snowflake } from "lucide-react";
import { useV2 } from "@/v2/i18n";
import { useZyma } from "./useZyma";
import { setSnowOn, useSnowOn } from "./snowPref";

/** Прорізає в сніжинці смугу вздовж риски «\» (градієнт під 45° — поперек неї). */
const GAP_GRADIENT =
  "linear-gradient(45deg, #000 calc(50% - 3px), transparent calc(50% - 3px), transparent calc(50% + 3px), #000 calc(50% + 3px))";
const GAP = { maskImage: GAP_GRADIENT, WebkitMaskImage: GAP_GRADIENT } as const;

/**
 * Кнопка «сніг увімк./вимк.» — поруч із музикою. Сніжинка; коли сніг вимкнено —
 * перекреслена (як «звук вимкнено»). Підказка при наведенні — системна (title).
 * Немає зимової теми або «зменшити рух» (снігу й так немає) — кнопки немає.
 */
export function SnowToggle({ className = "", iconClass = "h-[19px] w-[19px]" }: { className?: string; iconClass?: string }) {
  const { t } = useV2();
  const zyma = useZyma();
  const reduce = useReducedMotion();
  const on = useSnowOn();
  if (!zyma || reduce) return null;
  const label = on ? t("snowOff") : t("snowOn");
  return (
    <button
      type="button"
      onClick={() => setSnowOn(!on)}
      aria-label={label}
      aria-pressed={on}
      title={label}
      className={className}
    >
      <span className="relative flex items-center justify-center">
        <Snowflake className={iconClass} style={on ? undefined : GAP} aria-hidden="true" />
        {/* Риска «вимкнено» з прозорим зазором довкола — щоб не зливалась із променями */}
        {!on && (
          <svg viewBox="0 0 24 24" className={`absolute inset-0 ${iconClass}`} aria-hidden="true">
            <line x1="3" y1="3" x2="21" y2="21" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
        )}
      </span>
    </button>
  );
}
