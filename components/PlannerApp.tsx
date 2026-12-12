"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import { SiteHeader } from "@/components/SiteHeader";
import Map from "@/components/map/Map";
import type { MapRoutes } from "@/components/map/MapView";
import { PlannerPanel } from "@/components/planner/PlannerPanel";
import type { RouteState } from "@/components/planner/RouteOptions";
import { describeLocation, type LocationLabel } from "@/lib/places";
import { loadPilotGraph } from "@/lib/routing/load";
import { isNight, planRoutes } from "@/lib/routing/plan";
import { pointKey, type Endpoint, type PlannerPoint } from "@/lib/types";

type Sheet = "peek" | "full";

/**
 * The home screen: header, map and route planner.
 * Desktop: side panel beside the map. Mobile: map first, planner in a bottom sheet.
 */
export function PlannerApp() {
  const { t } = useLanguage();
  const [from, setFrom] = useState<PlannerPoint | null>(null);
  const [to, setTo] = useState<PlannerPoint | null>(null);
  const [open, setOpen] = useState<Endpoint | null>(null);
  const [picking, setPicking] = useState<Endpoint | null>(null);
  const [locating, setLocating] = useState(false);
  const [locateFailed, setLocateFailed] = useState(false);
  const [routeState, setRouteState] = useState<RouteState>({ status: "idle" });
  const searchId = useRef(0); // ignores results of a search the user has moved on from
  const [sheet, setSheet] = useState<Sheet>("peek");
  const [labels, setLabels] = useState<Record<string, LocationLabel>>({});

  // Look up a friendly name for each point from bundled OSM data (on the device).
  useEffect(() => {
    for (const p of [from, to]) {
      if (!p) continue;
      const key = pointKey(p);
      if (key in labels) continue;
      describeLocation(p.lat, p.lng).then((label) => setLabels((cur) => ({ ...cur, [key]: label })));
    }
  }, [from, to, labels]);

  const setPoint = useCallback((which: Endpoint, p: PlannerPoint | null) => {
    (which === "from" ? setFrom : setTo)(p);
    searchId.current++;
    setRouteState({ status: "idle" });
  }, []);

  const onToggle = (which: Endpoint) => {
    setOpen((cur) => (cur === which ? null : which));
    setLocateFailed(false);
  };

  const onUseLocation = () => {
    if (!("geolocation" in navigator)) {
      setLocateFailed(true);
      return;
    }
    setLocating(true);
    setLocateFailed(false);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        setPoint("from", { lat: pos.coords.latitude, lng: pos.coords.longitude, source: "gps" });
        setOpen(null);
      },
      () => {
        setLocating(false);
        setLocateFailed(true);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 },
    );
  };

  const onChooseOnMap = (which: Endpoint) => {
    setOpen(null);
    setPicking(which);
  };

  // Collapsing the sheet shows its top again.
  const scrollRef = useRef<HTMLDivElement>(null);
  const collapseSheet = useCallback(() => {
    setSheet("peek");
    scrollRef.current?.scrollTo({ top: 0 });
  }, []);

  const onPick = useCallback(
    (which: Endpoint, lat: number, lng: number) => {
      setPoint(which, { lat, lng, source: "pin" });
      setPicking(null);
      collapseSheet();
    },
    [setPoint, collapseSheet],
  );

  const onClear = (which: Endpoint) => {
    setPoint(which, null);
    setOpen(null);
  };

  const onSwap = () => {
    setFrom(to);
    setTo(from);
    searchId.current++;
    setRouteState({ status: "idle" });
  };

  // Routing runs in the browser on the pilot street network.
  const onFind = () => {
    if (!from || !to) return;
    setOpen(null);
    // On phones the sheet stays at its middle height so the map shows the routes above it.
    setSheet("peek");
    const id = ++searchId.current;
    setRouteState({ status: "loading" });
    loadPilotGraph()
      .then((g) => {
        if (id !== searchId.current) return;
        const plan = planRoutes(g, from, to, isNight(new Date()));
        setRouteState({ status: "done", plan, selected: 0 });
      })
      .catch(() => {
        if (id === searchId.current) setRouteState({ status: "failed" });
      });
  };

  const onSelectRoute = useCallback((index: number) => {
    setRouteState((cur) => (cur.status === "done" ? { ...cur, selected: index } : cur));
  }, []);


  // Swipe on the sheet handle: up expands, down collapses. A tap toggles.
  const dragStart = useRef<number | null>(null);
  const swiped = useRef(false);
  const onHandleDown = (e: React.PointerEvent) => {
    dragStart.current = e.clientY;
  };
  const onHandleUp = (e: React.PointerEvent) => {
    if (dragStart.current === null) return;
    const dy = e.clientY - dragStart.current;
    dragStart.current = null;
    swiped.current = Math.abs(dy) > 30;
    if (dy < -30) setSheet("full");
    else if (dy > 30) collapseSheet();
  };
  const onHandleClick = () => {
    if (swiped.current) {
      swiped.current = false;
      return;
    }
    if (sheet === "full") collapseSheet();
    else setSheet("full");
  };

  const mapRoutes = useMemo<MapRoutes | null>(() => {
    if (routeState.status !== "done" || !routeState.plan.ok) return null;
    const { plan, selected } = routeState;
    return {
      lines: plan.routes.map((r) => r.coords),
      selected,
      access: { from: plan.access.from.node, to: plan.access.to.node },
    };
  }, [routeState]);

  const mapLabels = useMemo(
    () => ({ map: t("map.label"), zoomIn: t("map.zoomIn"), zoomOut: t("map.zoomOut"), area: t("coverage.label") }),
    [t],
  );

  const sheetHeight = picking ? "max-h-0" : sheet === "full" ? "max-h-[86%]" : "max-h-[min(56%,440px)]";

  return (
    <div className="flex h-dvh flex-col overflow-hidden">
      <SiteHeader />

      <div className="relative min-h-0 flex-1 md:grid md:grid-cols-[minmax(380px,440px)_1fr]">
        {/* Map. Its own stacking context keeps Leaflet's z-indexes inside it. */}
        <div className="absolute inset-0 z-0 md:relative md:col-start-2 md:row-start-1">
          <Map
            from={from}
            to={to}
            picking={picking}
            onPick={onPick}
            labels={mapLabels}
            routes={mapRoutes}
            onSelectRoute={onSelectRoute}
          />

          {picking && (
            <div className="pointer-events-none absolute inset-x-0 top-4 z-[1000] flex justify-center px-4">
              <div
                role="status"
                className="pointer-events-auto flex items-center gap-3 rounded-full bg-white py-2 pl-5 pr-2 text-[15px] shadow-[var(--shadow-float)]"
              >
                <span>{t(picking === "from" ? "pick.from" : "pick.to")}</span>
                <button
                  type="button"
                  onClick={() => setPicking(null)}
                  className="min-h-10 rounded-full px-4 text-forest-soft hover:bg-sage hover:text-forest"
                >
                  {t("pick.cancel")}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Planner: bottom sheet on mobile, side panel from md up. */}
        <aside
          aria-label={t("planner.heading")}
          className={`absolute inset-x-0 bottom-0 z-10 flex flex-col overflow-hidden rounded-t-[24px] bg-ivory shadow-[var(--shadow-sheet)] transition-[max-height] duration-300 ease-out ${sheetHeight} md:static md:col-start-1 md:row-start-1 md:max-h-none md:rounded-none md:border-r md:border-forest/10 md:shadow-none`}
        >
          <button
            type="button"
            onClick={onHandleClick}
            onPointerDown={onHandleDown}
            onPointerUp={onHandleUp}
            aria-expanded={sheet === "full"}
            aria-label={t(sheet === "full" ? "sheet.collapse" : "sheet.expand")}
            className="flex h-7 w-full shrink-0 touch-none items-center justify-center md:hidden"
          >
            <span aria-hidden="true" className="h-1 w-10 rounded-full bg-moss" />
          </button>
          <div ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] md:px-8 md:py-8">
            <PlannerPanel
              from={from}
              to={to}
              labels={labels}
              open={open}
              locating={locating}
              locateFailed={locateFailed}
              routeState={routeState}
              onSelectRoute={onSelectRoute}
              onToggle={onToggle}
              onUseLocation={onUseLocation}
              onChooseOnMap={onChooseOnMap}
              onClear={onClear}
              onSwap={onSwap}
              onFind={onFind}
            />
          </div>
        </aside>
      </div>
    </div>
  );
}
