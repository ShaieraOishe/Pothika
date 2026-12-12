// Friendly names for a point on the map, worked out on the device from real
// OpenStreetMap data bundled with the app. The point is never sent anywhere.
//
// - Street names come from the pilot areas' street data (public/data/areas/).
// - Neighbourhood names come from public/data/places.dhaka.json, built by
//   pipeline/scripts/fetch_places.py from OSM place=suburb|quarter|neighbourhood.

import { PILOT_AREAS, inAnyArea } from "@/lib/areas";

export type AreaName = { name: string; bn: string | null; en: string | null };
export type LocationLabel = { street: string | null; area: AreaName | null };

const STREET_MAX_M = 60; // the point has to be practically on the street
const AREA_MAX_M = 1500; // "<area> area" only when a named place is this close

const KLAT = 110574; // metres per degree of latitude
const klon = (lat: number) => 111320 * Math.cos((lat * Math.PI) / 180);

type Place = AreaName & { lat: number; lng: number };
type Segment = { name: string; a: [number, number]; b: [number, number] };

let placesPromise: Promise<Place[]> | null = null;
let streetsPromise: Promise<Segment[]> | null = null;

function loadPlaces(): Promise<Place[]> {
  placesPromise ??= fetch("/data/places.dhaka.json")
    .then((r) => (r.ok ? r.json() : { places: [] }))
    .then((d: { places: Place[] }) => d.places)
    .catch(() => {
      placesPromise = null;
      return [];
    });
  return placesPromise;
}

type AreaFile = {
  nodes: [number, number][];
  names: string[];
  edges: [number, number, number, string, number, ...unknown[]][];
};

function loadStreets(): Promise<Segment[]> {
  streetsPromise ??= Promise.all(
    PILOT_AREAS.map((a) =>
      fetch(a.dataUrl)
        .then((r) => r.json() as Promise<AreaFile>)
        .then(({ nodes, names, edges }) => {
          const segs: Segment[] = [];
          for (const e of edges) {
            const [u, v, , , nameIdx] = e;
            const mid = e[10];
            if (nameIdx < 0) continue;
            const pts: [number, number][] = [nodes[u], ...(Array.isArray(mid) ? (mid as [number, number][]) : []), nodes[v]];
            for (let i = 0; i < pts.length - 1; i++) segs.push({ name: names[nameIdx], a: pts[i], b: pts[i + 1] });
          }
          return segs;
        }),
    ),
  )
    .then((lists) => lists.flat())
    .catch(() => {
      streetsPromise = null;
      return [];
    });
  return streetsPromise;
}

/** Distance in metres from a point to a segment, in a local flat projection. */
function distToSegment(lat: number, lng: number, [ax, ay]: [number, number], [bx, by]: [number, number]): number {
  // The point itself is the origin.
  const kx = klon(lat);
  const x1 = (ax - lng) * kx, y1 = (ay - lat) * KLAT;
  const x2 = (bx - lng) * kx, y2 = (by - lat) * KLAT;
  const dx = x2 - x1, dy = y2 - y1;
  const len2 = dx * dx + dy * dy;
  const t = len2 === 0 ? 0 : Math.max(0, Math.min(1, (-x1 * dx - y1 * dy) / len2));
  return Math.hypot(x1 + t * dx, y1 + t * dy);
}

async function nearestStreet(lat: number, lng: number): Promise<string | null> {
  if (!inAnyArea(lat, lng)) return null;
  const segs = await loadStreets();
  let best: string | null = null;
  let bestD = STREET_MAX_M;
  for (const s of segs) {
    const d = distToSegment(lat, lng, s.a, s.b);
    if (d < bestD) {
      bestD = d;
      best = s.name;
    }
  }
  return best;
}

async function nearestArea(lat: number, lng: number): Promise<AreaName | null> {
  const places = await loadPlaces();
  const kx = klon(lat);
  let best: Place | null = null;
  let bestD = AREA_MAX_M;
  for (const p of places) {
    const d = Math.hypot((p.lng - lng) * kx, (p.lat - lat) * KLAT);
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  return best ? { name: best.name, bn: best.bn, en: best.en } : null;
}

export async function describeLocation(lat: number, lng: number): Promise<LocationLabel> {
  const [street, area] = await Promise.all([nearestStreet(lat, lng), nearestArea(lat, lng)]);
  return { street, area };
}

export function areaName(area: AreaName, lang: "bn" | "en"): string {
  return (lang === "bn" ? area.bn : area.en) ?? area.name;
}
