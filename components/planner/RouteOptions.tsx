"use client";

import { useLanguage } from "@/components/i18n/LanguageProvider";
import type { MessageKey } from "@/lib/i18n";
import type { Plan, PlannedRoute } from "@/lib/routing/plan";

export type RouteState =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "failed" }
  | { status: "done"; plan: Plan; selected: number };

type Props = {
  state: RouteState;
  onSelect: (index: number) => void;
};

const ACCESS_NOTE_M = 25; // mention the walk to the street only when it is noticeable

/** Route cards: compact for every option, with indicators shown for the selected one. */
export function RouteOptions({ state, onSelect }: Props) {
  const { t, tf } = useLanguage();

  const dist = (m: number) =>
    m >= 1000 ? tf("unit.km", { n: (Math.round(m / 100) / 10).toFixed(1) }) : tf("unit.m", { n: Math.max(10, Math.round(m / 10) * 10) });
  const pct = (x: number) => Math.round(x * 100);

  if (state.status === "idle") return null;

  const shell = (children: React.ReactNode) => (
    <section aria-labelledby="routes-heading" aria-live="polite" className="flex flex-col gap-3">
      <h2 id="routes-heading" className="text-[19px] font-semibold">
        {t("routes.heading")}
      </h2>
      {children}
    </section>
  );

  const notice = (text: string) => <p className="rounded-[14px] bg-sage/60 px-4 py-3.5 text-[15px] leading-6 text-forest">{text}</p>;

  if (state.status === "loading") return shell(<p className="text-[15px] text-forest-soft">{t("routes.loading")}</p>);
  if (state.status === "failed") return shell(notice(t("routes.loadFail")));

  const { plan } = state;
  if (!plan.ok) {
    const e = plan.error;
    if (e.code === "outside") {
      const which = e.which.length === 2 ? "routes.outside.both" : e.which[0] === "from" ? "routes.outside.from" : "routes.outside.to";
      return shell(notice(tf("routes.outside", { which: t(which) })));
    }
    return shell(notice(t(e.code === "same" ? "routes.same" : "routes.none")));
  }

  const card = (r: PlannedRoute, i: number) => {
    const selected = i === state.selected;
    const ind = r.indicators;
    return (
      <li key={r.kind}>
        <button
          type="button"
          aria-pressed={selected}
          onClick={() => onSelect(i)}
          className={`w-full rounded-[16px] border px-4 py-3.5 text-left transition-colors ${
            selected ? "border-forest/70 bg-white" : "border-forest/10 bg-white/50 hover:bg-white"
          }`}
        >
          <span className="flex items-baseline justify-between gap-3">
            <span className="flex items-center gap-2.5 text-[16px] font-semibold">
              <span
                aria-hidden="true"
                className={`block h-1 w-5 rounded-full ${selected ? "bg-forest" : "bg-moss"}`}
              />
              {t(`route.${r.kind}` as MessageKey)}
            </span>
            <span className="shrink-0 text-[15px] tabular-nums">{dist(r.length_m)}</span>
          </span>
          <span className="mt-1 flex flex-wrap gap-x-4 pl-[30px] text-[13px] leading-5 text-forest-soft">
            <span>{tf("route.walk", { n: r.minutes })}</span>
            {r.extra_m >= 10 && <span>{tf("route.extra", { d: dist(r.extra_m) })}</span>}
          </span>
        </button>

        {selected && (
          <div className="px-4 pb-1 pt-3 text-sm leading-6 text-forest-soft">
            <p className="text-forest">{t(`why.${r.kind}` as MessageKey)}</p>
            <h3 className="mt-3 text-[13px] font-medium text-forest">{t("ind.heading")}</h3>
            <ul className="mt-1 flex flex-col gap-0.5">
              <li>{tf("ind.main", { pct: pct(ind.main_road_share) })}</li>
              <li>{tf("ind.amenity", { pct: pct(ind.amenity_share) })}</li>
              {ind.foot_only_share >= 0.01 && <li>{tf("ind.foot", { pct: pct(ind.foot_only_share) })}</li>}
              <li>{ind.nearest_police_m === null ? t("ind.police.none") : tf("ind.police", { d: dist(ind.nearest_police_m) })}</li>
              <li>{ind.lit_recorded_share < 0.05 ? t("ind.light.none") : tf("ind.light.some", { pct: pct(ind.lit_recorded_share) })}</li>
            </ul>
            {(plan.access.from.dist_m > ACCESS_NOTE_M || plan.access.to.dist_m > ACCESS_NOTE_M) && (
              <div className="mt-2">
                {plan.access.from.dist_m > ACCESS_NOTE_M && <p>{tf("access.from", { d: dist(plan.access.from.dist_m) })}</p>}
                {plan.access.to.dist_m > ACCESS_NOTE_M && <p>{tf("access.to", { d: dist(plan.access.to.dist_m) })}</p>}
              </div>
            )}
          </div>
        )}
      </li>
    );
  };

  return shell(
    <>
      <p className="text-[13px] leading-5 text-forest-soft">{t("routes.disclaimer")}</p>
      <ul aria-label={t("routes.list")} className="flex flex-col gap-2">
        {plan.routes.map(card)}
      </ul>
      {plan.routes.length === 1 && <p className="text-[13px] leading-5 text-forest-soft">{t("routes.oneOnly")}</p>}
      <details className="group text-sm leading-6 text-forest-soft">
        <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 text-forest [&::-webkit-details-marker]:hidden">
          {t("limits.summary")}
          <svg viewBox="0 0 16 16" className="size-4 shrink-0 transition-transform group-open:rotate-180" aria-hidden="true">
            <path d="m4 6 4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </summary>
        <div className="flex max-w-[60ch] flex-col gap-2 pb-1">
          <p>{t("limits.body")}</p>
          <p>{t(plan.night ? "limits.night" : "limits.day")}</p>
        </div>
      </details>
    </>,
  );
}
