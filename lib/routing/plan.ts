// Turns two points on the map into up to three distinct walking routes with
// data-based indicators. Uses the engine in graph.ts unchanged; this file adds
// coverage checks, near-duplicate removal and a "different streets" fallback.

import { COVERAGE_M, describe, distM, findPath, nearestNode, routeOptions } from "./graph.ts";
import type { Graph, LonLat, PathStats } from "./types.ts";

/** Average walking speed used for the time estimate (about 5 km/h, as in the prototype). */
export const WALK_M_PER_MIN = 83.3;
/** Two routes sharing at least this much of their length count as the same option. */
export const SAME_ROUTE_OVERLAP = 0.85;
/** A "different streets" alternative may be at most this much longer than the shortest. */
const ALT_MAX_STRETCH = 1.35;
/** Cost multiplier on the shortest route's streets when looking for that alternative. */
const ALT_PENALTY = 3;

const MAIN_ROADS = new Set([
  "trunk", "trunk_link", "primary", "primary_link", "secondary", "secondary_link", "tertiary", "tertiary_link",
]);
const FOOT_ONLY = new Set(["footway", "path", "steps", "pedestrian"]);

// "main" is the prototype's highest-alpha option (meta.alphas.safest). It is renamed
// because it only prefers main roads, nearby shops and police stations; it is not a safety guarantee.
export type RouteKind = "shortest" | "balanced" | "main" | "different";
const KIND_OF: Record<string, RouteKind> = { shortest: "shortest", balanced: "balanced", safest: "main" };

export type PlannedRoute = {
  kind: RouteKind;
  length_m: number;
  minutes: number;
  extra_m: number; // compared with the shortest route
  coords: LonLat[]; // [lon, lat]
  indicators: {
    main_road_share: number; // share of length on trunk/primary/secondary/tertiary roads
    amenity_share: number; // share of length with at least one OSM shop/cafe/fuel/pharmacy/bank within 150 m
    foot_only_share: number; // footways, paths, steps
    lit_recorded_share: number; // share of length where OSM records lighting at all
    nearest_police_m: number | null; // nearest OSM police station to any point of the route
  };
};

export type Endpoint = { lat: number; lng: number };

export type PlanError =
  | { code: "outside"; which: ("from" | "to")[] }
  | { code: "same" }
  | { code: "none" };

export type Plan =
  | { ok: false; error: PlanError }
  | {
      ok: true;
      night: boolean;
      routes: PlannedRoute[];
      // Where each route meets the street network, and how far that is from the chosen point.
      access: { from: { node: LonLat; dist_m: number }; to: { node: LonLat; dist_m: number } };
    };

/** Night-time weighting applies from 6 pm to 6 am, local time. */
export const isNight = (date: Date) => date.getHours() >= 18 || date.getHours() < 6;

function inBbox(g: Graph, p: Endpoint) {
  const [w, s, e, n] = g.meta.bbox;
  return p.lng >= w && p.lng <= e && p.lat >= s && p.lat <= n;
}

function overlapShare(g: Graph, a: number[], b: number[]): number {
  const keysB = new Set(b.map((ei) => g.edges[ei].key));
  let shared = 0, lenA = 0, lenB = 0;
  for (const ei of a) {
    lenA += g.edges[ei].len;
    if (keysB.has(g.edges[ei].key)) shared += g.edges[ei].len;
  }
  for (const ei of b) lenB += g.edges[ei].len;
  return shared / Math.max(lenA, lenB, 1);
}

function indicators(g: Graph, s: PathStats): PlannedRoute["indicators"] {
  let main = 0, amen = 0, foot = 0, litKnown = 0;
  for (const ei of s.path) {
    const e = g.edges[ei];
    if (MAIN_ROADS.has(e.hw)) main += e.len;
    if (e.act < 0.999) amen += e.len;
    if (FOOT_ONLY.has(e.hw)) foot += e.len;
    if (e.litKnown) litKnown += e.len;
  }
  const L = s.length_m || 1;
  return {
    main_road_share: main / L,
    amenity_share: amen / L,
    foot_only_share: foot / L,
    lit_recorded_share: litKnown / L,
    nearest_police_m: s.nearest_police_m,
  };
}

/**
 * Plans routes between two points. Both points must be inside the pilot area and
 * within COVERAGE_M of a mapped street; otherwise nothing is calculated.
 * Points are never moved: the route starts and ends at the nearest street node,
 * and that gap is reported in `access` so the interface can show it.
 */
export function planRoutes(g: Graph, from: Endpoint, to: Endpoint, night: boolean): Plan {
  const a = nearestNode(g, from.lng, from.lat);
  const b = nearestNode(g, to.lng, to.lat);
  const outside: ("from" | "to")[] = [];
  if (!inBbox(g, from) || a.dist > COVERAGE_M) outside.push("from");
  if (!inBbox(g, to) || b.dist > COVERAGE_M) outside.push("to");
  if (outside.length) return { ok: false, error: { code: "outside", which: outside } };

  const res = routeOptions(g, a.id, b.id, night);
  if (res.error) return { ok: false, error: { code: res.error } };

  // Alpha order: shortest (0), balanced, safest. Keep an option only if it differs
  // enough from every option already kept.
  const ordered = [...res.options].sort((x, y) => x.alpha - y.alpha);
  const shortest = ordered[0];
  const kept: { kind: RouteKind; stats: PathStats }[] = [];
  for (const o of ordered) {
    if (kept.some((k) => overlapShare(g, k.stats.path, o.path) >= SAME_ROUTE_OVERLAP)) continue;
    kept.push({ kind: KIND_OF[o.name] ?? "balanced", stats: o });
  }

  // Too few distinct options: look for one that avoids the shortest route's streets.
  if (kept.length < 3) {
    const penalty = new Float64Array(g.edges.length).fill(1);
    const used = new Set(shortest.path.map((ei) => g.edges[ei].key));
    for (const e of g.edges) if (used.has(e.key)) penalty[e.i] = ALT_PENALTY;
    const alt = findPath(g, a.id, b.id, 0, night, penalty);
    if (alt) {
      const s = describe(g, alt, night);
      const distinct = kept.every((k) => overlapShare(g, k.stats.path, alt) < SAME_ROUTE_OVERLAP);
      if (distinct && s.length_m <= shortest.length_m * ALT_MAX_STRETCH) kept.push({ kind: "different", stats: s });
    }
  }

  const routes: PlannedRoute[] = kept.map(({ kind, stats }) => ({
    kind,
    length_m: stats.length_m,
    minutes: Math.max(1, Math.round(stats.length_m / WALK_M_PER_MIN)),
    extra_m: stats.length_m - shortest.length_m,
    coords: stats.coords,
    indicators: indicators(g, stats),
  }));

  return {
    ok: true,
    night,
    routes,
    access: {
      from: { node: g.nodes[a.id], dist_m: distM(g, g.nodes[a.id], [from.lng, from.lat]) },
      to: { node: g.nodes[b.id], dist_m: distM(g, g.nodes[b.id], [to.lng, to.lat]) },
    },
  };
}
