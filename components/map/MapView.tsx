"use client";

import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { DHAKA_CENTER, PILOT_AREAS } from "@/lib/areas";
import type { Endpoint, PlannerPoint } from "@/lib/types";
import type { LonLat } from "@/lib/routing/types";

export type MapRoutes = {
  lines: LonLat[][]; // [lon, lat] per point, one list per route
  selected: number;
  access: { from: LonLat; to: LonLat }; // where the routes meet the street network
};

// OpenStreetMap standard tiles, softened with a CSS filter in globals.css.
// Fine for development and demos; OSM's tile policy asks heavier apps to use
// another tile provider, so swap this URL (and the attribution) before launch.
const TILE_URL = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
const TILE_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';

// Greater Dhaka, so panning cannot drift far from the service area.
const MAX_BOUNDS = L.latLngBounds([23.6, 90.2], [24.0, 90.6]);

export type MapViewProps = {
  from: PlannerPoint | null;
  to: PlannerPoint | null;
  picking: Endpoint | null;
  onPick: (endpoint: Endpoint, lat: number, lng: number) => void;
  routes: MapRoutes | null;
  onSelectRoute: (index: number) => void;
  labels: { map: string; zoomIn: string; zoomOut: string; area: string };
};

const markerIcon = (which: Endpoint) =>
  L.divIcon({
    className: `pothika-marker is-${which}`,
    html: "<span></span>",
    iconSize: [20, 20],
    iconAnchor: [10, 10],
  });

const isPhone = () => window.matchMedia("(max-width: 767px)").matches;

/** Frames the given points, keeping them clear of the bottom sheet on phones. */
function frame(map: L.Map, bounds: L.LatLngBounds) {
  const sheetPad = isPhone() ? map.getSize().y * 0.55 : 64;
  map.fitBounds(bounds, { paddingTopLeft: [48, 48], paddingBottomRight: [48, sheetPad], maxZoom: 17 });
}

export default function MapView({ from, to, picking, onPick, labels, routes, onSelectRoute }: MapViewProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const zoomRef = useRef<L.Control.Zoom | null>(null);
  const areaLayerRef = useRef<L.LayerGroup | null>(null);
  const markersRef = useRef<Partial<Record<Endpoint, L.Marker>>>({});
  const routeLayerRef = useRef<L.LayerGroup | null>(null);

  // Latest values for the click handler, which is bound once.
  const pickingRef = useRef(picking);
  const onPickRef = useRef(onPick);
  const onSelectRouteRef = useRef(onSelectRoute);
  useEffect(() => {
    pickingRef.current = picking;
    onPickRef.current = onPick;
    onSelectRouteRef.current = onSelectRoute;
  });

  // Create the map once.
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;
    const map = L.map(containerRef.current, {
      center: DHAKA_CENTER,
      zoom: 13,
      minZoom: 11,
      maxZoom: 18,
      maxBounds: MAX_BOUNDS,
      maxBoundsViscosity: 0.8,
      zoomControl: false,
      attributionControl: true,
    });
    map.attributionControl.setPrefix(false);
    L.tileLayer(TILE_URL, {
      attribution: TILE_ATTRIBUTION,
      maxZoom: 19,
    }).addTo(map);

    map.on("click", (e: L.LeafletMouseEvent) => {
      const which = pickingRef.current;
      if (which) onPickRef.current(which, e.latlng.lat, e.latlng.lng);
    });

    // On phones the bottom sheet covers the lower half: lift the view so the
    // centre of Dhaka sits in the visible part above it.
    if (isPhone()) {
      map.panBy([0, containerRef.current.clientHeight * 0.22], { animate: false });
    }

    mapRef.current = map;
    // The container can change size with the layout (bottom sheet, side panel).
    const ro = new ResizeObserver(() => map.invalidateSize());
    ro.observe(containerRef.current);

    return () => {
      ro.disconnect();
      map.remove();
      mapRef.current = null;
      zoomRef.current = null;
      areaLayerRef.current = null;
      routeLayerRef.current = null;
      markersRef.current = {};
    };
  }, []);

  // Language-dependent chrome: zoom buttons and the pilot-area label.
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    zoomRef.current?.remove();
    zoomRef.current = L.control
      .zoom({ position: "bottomright", zoomInTitle: labels.zoomIn, zoomOutTitle: labels.zoomOut })
      .addTo(map);

    areaLayerRef.current?.remove();
    const group = L.layerGroup();
    for (const area of PILOT_AREAS) {
      const [w, s, e, n] = area.bbox;
      L.rectangle(
        [
          [s, w],
          [n, e],
        ],
        {
          color: "#668579",
          weight: 1.5,
          dashArray: "4 6",
          fillColor: "#e5ede6",
          fillOpacity: 0.35,
          interactive: false,
        },
      )
        .bindTooltip(labels.area, {
          permanent: true,
          direction: "center",
          className: "pothika-area-label",
        })
        .addTo(group);
    }
    group.addTo(map);
    areaLayerRef.current = group;
  }, [labels.zoomIn, labels.zoomOut, labels.area]);

  // Accessible name for the map region.
  useEffect(() => {
    containerRef.current?.setAttribute("aria-label", labels.map);
  }, [labels.map]);

  // Crosshair cursor while choosing a point.
  useEffect(() => {
    containerRef.current?.classList.toggle("is-picking", picking !== null);
  }, [picking]);

  // Start and destination markers; frame both when both exist.
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const points: Record<Endpoint, PlannerPoint | null> = { from, to };
    for (const which of ["from", "to"] as const) {
      const p = points[which];
      const existing = markersRef.current[which];
      if (!p) {
        existing?.remove();
        delete markersRef.current[which];
        continue;
      }
      if (existing) existing.setLatLng([p.lat, p.lng]);
      else
        markersRef.current[which] = L.marker([p.lat, p.lng], {
          icon: markerIcon(which),
          keyboard: false,
          interactive: false,
        }).addTo(map);
    }
    if (from && to) {
      frame(map, L.latLngBounds([from.lat, from.lng], [to.lat, to.lng]));
    } else {
      const only = from ?? to;
      if (only && only.source === "gps") map.setView([only.lat, only.lng], Math.max(map.getZoom(), 15));
    }
  }, [from, to]);

  // Routes: other options in muted green, the selected one in deep green on top.
  // Thin dashed lines join each pin to where the route meets the street network.
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    routeLayerRef.current?.remove();
    routeLayerRef.current = null;
    // The pilot-area label would sit on top of the routes; hide it while they show.
    containerRef.current?.classList.toggle("has-routes", Boolean(routes));
    if (!routes || !from || !to) return;

    const group = L.layerGroup();
    const toLatLng = (line: LonLat[]) => line.map(([lon, lat]) => [lat, lon] as L.LatLngTuple);
    const order = routes.lines.map((_, i) => i).filter((i) => i !== routes.selected);
    order.push(routes.selected);
    for (const i of order) {
      const selected = i === routes.selected;
      const ll = toLatLng(routes.lines[i]);
      L.polyline(ll, { color: "#ffffff", weight: selected ? 10 : 8, opacity: 0.95, interactive: false, lineCap: "round", lineJoin: "round" }).addTo(group);
      const line = L.polyline(ll, {
        color: selected ? "#344b45" : "#a9bcaf",
        weight: selected ? 6 : 5,
        opacity: 1,
        lineCap: "round",
        lineJoin: "round",
        bubblingMouseEvents: false,
        interactive: !selected,
      }).addTo(group);
      if (!selected) line.on("click", () => onSelectRouteRef.current(i));
    }
    const dashed = { color: "#668579", weight: 2, dashArray: "2 6", interactive: false };
    L.polyline([[from.lat, from.lng], [routes.access.from[1], routes.access.from[0]]], dashed).addTo(group);
    L.polyline([[to.lat, to.lng], [routes.access.to[1], routes.access.to[0]]], dashed).addTo(group);
    group.addTo(map);
    routeLayerRef.current = group;

    const bounds = L.latLngBounds(toLatLng(routes.lines[routes.selected]));
    bounds.extend([from.lat, from.lng]).extend([to.lat, to.lng]);
    frame(map, bounds);
  }, [routes, from, to]);

  return <div ref={containerRef} role="region" className="pothika-map h-full w-full" />;
}
