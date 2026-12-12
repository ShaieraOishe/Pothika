"use client";

import { useLanguage } from "@/components/i18n/LanguageProvider";
import { EndMark, StartMark } from "@/components/ui/PathMark";
import { inAnyArea } from "@/lib/areas";
import type { Endpoint, PlannerPoint } from "@/lib/types";

type Props = {
  from: PlannerPoint | null;
  to: PlannerPoint | null;
  open: Endpoint | null;
  locating: boolean;
  onToggle: (which: Endpoint) => void;
  onUseLocation: () => void;
  onChooseOnMap: (which: Endpoint) => void;
  onClear: (which: Endpoint) => void;
  onSwap: () => void;
};

/**
 * The start and destination fields as one joined group: a ring and a dot
 * linked by a dotted path, the same marks used on the map.
 * Each field opens its choices inline rather than in a floating menu.
 */
export function PlannerFields({ from, to, open, locating, onToggle, onUseLocation, onChooseOnMap, onClear, onSwap }: Props) {
  const { t, digits } = useLanguage();
  const points: Record<Endpoint, PlannerPoint | null> = { from, to };

  const describe = (p: PlannerPoint) => ({
    title: t(p.source === "gps" ? "point.gps" : "point.pin"),
    detail: digits(`${p.lat.toFixed(4)}, ${p.lng.toFixed(4)}`),
    outside: !inAnyArea(p.lat, p.lng),
  });

  const row = (which: Endpoint) => {
    const p = points[which];
    const d = p ? describe(p) : null;
    const isOpen = open === which;
    const optionsId = `options-${which}`;
    return (
      <div className="relative">
        {/* The dotted path joining the two marks runs through both rows. */}
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute left-[25px] w-0 border-l-2 border-dotted border-moss ${
            which === "from" ? "bottom-0 top-[34px]" : "top-0 h-[34px]"
          }`}
        />
        <button
          type="button"
          onClick={() => onToggle(which)}
          aria-expanded={isOpen}
          aria-controls={optionsId}
          className="flex min-h-[68px] w-full items-center gap-4 rounded-[14px] py-3 pl-4 pr-14 text-left transition-colors hover:bg-sage/50"
        >
          <span className="relative z-10 grid size-5 shrink-0 place-items-center bg-white">
            {which === "from" ? <StartMark /> : <EndMark />}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[13px] leading-5 text-forest-soft">{t(which === "from" ? "planner.from" : "planner.to")}</span>
            {d ? (
              <>
                <span className="block truncate text-[17px] leading-6 text-forest">{d.title}</span>
                <span className="block text-[13px] leading-5 text-forest-soft tabular-nums">{d.detail}</span>
              </>
            ) : (
              <span className="block truncate text-[17px] leading-6 text-forest-soft/80">
                {t(which === "from" ? "planner.from.placeholder" : "planner.to.placeholder")}
              </span>
            )}
            {d?.outside && <span className="mt-0.5 block text-[13px] leading-5 text-teal">{t("point.outside")}</span>}
          </span>
        </button>

        <div id={optionsId} hidden={!isOpen} className="pb-2 pl-[52px] pr-4">
          <ul className="flex flex-col">
            {which === "from" && (
              <li>
                <button
                  type="button"
                  onClick={onUseLocation}
                  disabled={locating}
                  className="min-h-11 w-full rounded-[10px] px-3 text-left text-[15px] text-forest hover:bg-sage disabled:text-forest-soft"
                >
                  {locating ? t("locate.busy") : t("planner.useLocation")}
                </button>
              </li>
            )}
            <li>
              <button
                type="button"
                onClick={() => onChooseOnMap(which)}
                className="min-h-11 w-full rounded-[10px] px-3 text-left text-[15px] text-forest hover:bg-sage"
              >
                {t("planner.chooseOnMap")}
              </button>
            </li>
            {p && (
              <li>
                <button
                  type="button"
                  onClick={() => onClear(which)}
                  className="min-h-11 w-full rounded-[10px] px-3 text-left text-[15px] text-forest-soft hover:bg-sage hover:text-forest"
                >
                  {t("planner.clear")}
                </button>
              </li>
            )}
          </ul>
        </div>
      </div>
    );
  };

  return (
    <div className="relative rounded-[18px] border border-forest/10 bg-white shadow-[0_1px_2px_rgb(52_75_69/0.05)]">
      {row("from")}
      <div className="relative ml-[52px] mr-4 border-t border-forest/10">
        <button
          type="button"
          onClick={onSwap}
          disabled={!from && !to}
          aria-label={t("planner.swap")}
          title={t("planner.swap")}
          className="absolute -right-1 top-0 z-10 grid size-10 -translate-y-1/2 place-items-center rounded-full border border-forest/10 bg-white text-forest transition-colors hover:bg-sage disabled:opacity-40"
        >
          <svg viewBox="0 0 20 20" className="size-[18px]" aria-hidden="true" focusable="false">
            <path d="M7 3v13M7 3 4 6M7 3l3 3M13 17V4M13 17l-3-3M13 17l3-3" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      </div>
      {row("to")}
    </div>
  );
}
