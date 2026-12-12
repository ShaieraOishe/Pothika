"use client";

import { useEffect, useRef, useState } from "react";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import { PlannerFields } from "./PlannerFields";
import type { LocationLabel } from "@/lib/places";
import type { Endpoint, PlannerPoint } from "@/lib/types";

type Props = {
  from: PlannerPoint | null;
  to: PlannerPoint | null;
  labels: Record<string, LocationLabel>;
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
  // The "choose both points" hint appears only after a press that could not run.
  const [nudged, setNudged] = useState(false);
  const find = () => (ready ? onFind() : setNudged(true));

  // Bring the route options into view when they first appear.
  const routesRef = useRef<HTMLElement>(null);
  useEffect(() => {
    if (showRoutes) routesRef.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [showRoutes]);

  return (
    <div className="flex flex-col gap-7 md:min-h-full">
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
          onClick={find}
          aria-disabled={!ready}
          aria-describedby={!ready && nudged ? "find-hint" : undefined}
          className={`min-h-14 w-full rounded-full px-6 text-[17px] font-medium transition-colors ${
            ready ? "bg-forest text-white hover:bg-[#2b3f3a]" : "bg-sage text-forest-soft"
          }`}
        >
          {t("planner.find")}
        </button>
        {!ready && nudged && (
          <p id="find-hint" role="status" className="px-1 text-center text-sm leading-6 text-forest-soft">
            {t("planner.needBoth")}
          </p>
        )}
      </div>

      {showRoutes && ready && (
        <section
          ref={routesRef}
          aria-labelledby="routes-heading"
          aria-live="polite"
          className="flex items-baseline justify-between gap-4 rounded-[14px] bg-sage/60 px-4 py-3.5"
        >
          <h2 id="routes-heading" className="shrink-0 text-[15px] font-semibold">
            {t("routes.heading")}
          </h2>
          <p className="text-right text-sm leading-6 text-forest-soft">{t("routes.pending")}</p>
        </section>
      )}

      <div className="mt-auto flex flex-col gap-2 border-t border-forest/10 pt-4 text-sm leading-6 text-forest-soft">
        <details className="group">
          <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 rounded-lg text-forest [&::-webkit-details-marker]:hidden">
            {t("method.summary")}
            <svg viewBox="0 0 16 16" className="size-4 shrink-0 transition-transform group-open:rotate-180" aria-hidden="true">
              <path d="m4 6 4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </summary>
          <div className="flex max-w-[60ch] flex-col gap-2 pb-2">
            <p>{t("method.body")}</p>
            <p>{t("method.coverage")}</p>
          </div>
        </details>
        <p>{t("emergency")}</p>
      </div>
    </div>
  );
}
