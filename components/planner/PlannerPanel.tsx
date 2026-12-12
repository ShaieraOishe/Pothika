"use client";

import { useEffect, useRef } from "react";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import { PlannerFields } from "./PlannerFields";
import type { Endpoint, PlannerPoint } from "@/lib/types";

type Props = {
  from: PlannerPoint | null;
  to: PlannerPoint | null;
  open: Endpoint | null;
  locating: boolean;
  locateFailed: boolean;
  showRoutes: boolean;
  onToggle: (which: Endpoint) => void;
  onUseLocation: () => void;
  onChooseOnMap: (which: Endpoint) => void;
  onClear: (which: Endpoint) => void;
  onSwap: () => void;
  onFind: () => void;
};

/** Everything inside the side panel (desktop) or bottom sheet (mobile). */
export function PlannerPanel(props: Props) {
  const { t } = useLanguage();
  const { from, to, locateFailed, showRoutes, onFind } = props;
  const ready = Boolean(from && to);

  // Bring the route options into view when they first appear.
  const routesRef = useRef<HTMLElement>(null);
  useEffect(() => {
    if (showRoutes) routesRef.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [showRoutes]);

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-[26px] font-semibold leading-tight tracking-tight md:text-[30px]">{t("planner.heading")}</h1>

      <div className="flex flex-col gap-3">
        <PlannerFields {...props} />
        {locateFailed && (
          <p role="alert" className="px-1 text-sm leading-6 text-forest">
            {t("locate.fail")}
          </p>
        )}
      </div>

      <div className="flex flex-col gap-2.5">
        <button
          type="button"
          onClick={onFind}
          aria-disabled={!ready}
          aria-describedby={ready ? undefined : "find-hint"}
          className={`min-h-14 w-full rounded-full px-6 text-[17px] font-medium transition-colors ${
            ready ? "bg-forest text-white hover:bg-[#2b3f3a]" : "cursor-not-allowed bg-forest/15 text-forest-soft"
          }`}
        >
          {t("planner.find")}
        </button>
        {!ready && (
          <p id="find-hint" className="px-1 text-center text-sm leading-6 text-forest-soft">
            {t("planner.needBoth")}
          </p>
        )}
      </div>

      {showRoutes && ready && (
        <section ref={routesRef} aria-labelledby="routes-heading" aria-live="polite" className="border-t border-forest/10 pt-6">
          <h2 id="routes-heading" className="text-[19px] font-semibold">
            {t("routes.heading")}
          </h2>
          <p className="mt-2 max-w-[60ch] text-[15px] leading-7 text-forest-soft">{t("routes.pending")}</p>
        </section>
      )}

      <div className="mt-auto flex flex-col gap-4 border-t border-forest/10 pt-5 text-sm leading-6 text-forest-soft">
        <p>{t("coverage.note")}</p>
        <details className="group">
          <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 rounded-lg text-forest [&::-webkit-details-marker]:hidden">
            {t("method.summary")}
            <svg viewBox="0 0 16 16" className="size-4 shrink-0 transition-transform group-open:rotate-180" aria-hidden="true">
              <path d="m4 6 4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </summary>
          <p className="max-w-[60ch] pb-1 pt-1">{t("method.body")}</p>
        </details>
        <p>{t("emergency")}</p>
      </div>
    </div>
  );
}
