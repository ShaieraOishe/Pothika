// Routing and scoring engine, ported to TypeScript from the prototype's
// reference/prototype/js/graph.js (tag v0-prototype). The logic is unchanged:
//   risk(edge)  = weighted sum of the edge's lighting, road, activity and police components
//   cost(edge)  = length * (1 + alpha * risk)
//   route       = Dijkstra on that cost, for each alpha in meta.alphas
// The prototype's reports helpers (stretchOf, report overrides) are not ported yet;
// setOverrides is kept so reports can plug in later without changing the engine.
//
// Relative imports with .ts extensions keep this file runnable by Node's test
// runner (node --experimental-strip-types) as well as by Next.js.

import type { AreaData, Edge, Graph, LonLat, Overrides, PathStats, RouteOptionsResult } from "./types.ts";

const KLAT = 110574; // metres per degree of latitude (same constants as the Python pipeline)
const KLON0 = 111320; // metres per degree of longitude at the equator
export const UNSAFE_FLOOR = 0.85; // prototype rule: a street flagged "unsafe" scores at least this
export const COVERAGE_M = 150; // a point farther than this from any street node is outside the network

const r4 = (x: number) => Math.round(x * 1e4) / 1e4; // Python stores risk rounded to 4 decimals

export function buildGraph(data: AreaData): Graph {
  const { meta, nodes } = data;
  const lat0 = nodes.reduce((s, n) => s + n[1], 0) / nodes.length;
  const kx = KLON0 * Math.cos((lat0 * Math.PI) / 180);
  const edges: Edge[] = data.edges.map((r, i) => {
    const [u, v, len, hw, ni, light, road, act, pol, litKnown, mid] = r;
    const pts: LonLat[] = [nodes[u], ...(Array.isArray(mid) ? mid : []), nodes[v]];
    const key = (u < v ? `${u}-${v}` : `${v}-${u}`) + `-${Math.round(len)}`;
    return { i, u, v, len, hw, name: ni >= 0 ? data.names[ni] : null, light, road, act, pol, litKnown: !!litKnown, pts, key };
  });
  const adj: number[][] = nodes.map(() => []);
  for (const e of edges) adj[e.u].push(e.i);
  const byKey = new Map<string, number[]>();
  const nodeKeys: Set<string>[] = nodes.map(() => new Set());
  for (const e of edges) {
    if (!byKey.has(e.key)) byKey.set(e.key, []);
    byKey.get(e.key)!.push(e.i);
    nodeKeys[e.u].add(e.key);
    nodeKeys[e.v].add(e.key);
  }
  const n = edges.length;
  const g: Graph = {
    meta,
    nodes,
    edges,
    adj,
    kx,
    byKey,
    nodeKeys,
    pois: { police: data.pois?.police ?? [], hospital: data.pois?.hospital ?? [] },
    overrides: new Map(),
    risk: { day: new Float64Array(n), night: new Float64Array(n) },
    lightEff: new Float64Array(n),
  };
  setOverrides(g, new Map());
  return g;
}

function modeWeights(meta: AreaData["meta"], night: boolean): Record<string, number> {
  const w: Record<string, number> = { ...meta.weights };
  if (night) {
    for (const [k, m] of Object.entries(meta.night_mult)) w[k] *= m;
    const s = Object.values(w).reduce((a, b) => a + b, 0);
    for (const k of Object.keys(w)) w[k] /= s;
  }
  return w;
}

/** overrides: edgeKey -> {light?: 0|1, unsafe: {day, night}}. Recomputes all risks. */
export function setOverrides(g: Graph, overrides: Overrides): void {
  g.overrides = overrides;
  const wd = modeWeights(g.meta, false);
  const wn = modeWeights(g.meta, true);
  for (const e of g.edges) {
    const o = overrides.get(e.key);
    const L = o && o.light !== undefined ? o.light : e.light;
    let d = wd.lighting * L + wd.road * e.road + wd.activity * e.act + wd.police * e.pol;
    let nt = wn.lighting * L + wn.road * e.road + wn.activity * e.act + wn.police * e.pol;
    d = r4(d);
    nt = r4(nt);
    if (o?.unsafe?.day) d = Math.max(d, UNSAFE_FLOOR);
    if (o?.unsafe?.night) nt = Math.max(nt, UNSAFE_FLOOR);
    g.risk.day[e.i] = d;
    g.risk.night[e.i] = nt;
    g.lightEff[e.i] = L;
  }
}

export function distM(g: Graph, a: LonLat, b: LonLat): number {
  return Math.hypot((a[0] - b[0]) * g.kx, (a[1] - b[1]) * KLAT);
}

export function nearestNode(g: Graph, lon: number, lat: number): { id: number; dist: number } {
  let best = -1;
  let bd = Infinity;
  for (let i = 0; i < g.nodes.length; i++) {
    const d = Math.hypot((g.nodes[i][0] - lon) * g.kx, (g.nodes[i][1] - lat) * KLAT);
    if (d < bd) {
      bd = d;
      best = i;
    }
  }
  return { id: best, dist: bd };
}

/** Closest street (by polyline) within maxM metres of a point. */
export function snapEdge(g: Graph, lon: number, lat: number, maxM = 45): { edge: Edge; dist: number } | null {
  let best: Edge | null = null;
  let bd = Infinity;
  const seen = new Set<string>();
  for (const e of g.edges) {
    if (seen.has(e.key)) continue;
    seen.add(e.key);
    for (let k = 0; k < e.pts.length - 1; k++) {
      const ax = (e.pts[k][0] - lon) * g.kx, ay = (e.pts[k][1] - lat) * KLAT;
      const bx = (e.pts[k + 1][0] - lon) * g.kx, by = (e.pts[k + 1][1] - lat) * KLAT;
      const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy;
      const t = l2 === 0 ? 0 : Math.max(0, Math.min(1, -(ax * dx + ay * dy) / l2));
      const d = Math.hypot(ax + t * dx, ay + t * dy);
      if (d < bd) {
        bd = d;
        best = e;
      }
    }
  }
  return best && bd <= maxM ? { edge: best, dist: bd } : null;
}

class MinHeap {
  private a: [number, number][] = [];
  get size() {
    return this.a.length;
  }
  push(k: number, v: number) {
    const a = this.a;
    a.push([k, v]);
    let i = a.length - 1;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (a[p][0] <= a[i][0]) break;
      [a[p], a[i]] = [a[i], a[p]];
      i = p;
    }
  }
  pop(): [number, number] {
    const a = this.a;
    const top = a[0];
    const last = a.pop()!;
    if (a.length) {
      a[0] = last;
      let i = 0;
      for (;;) {
        const l = 2 * i + 1, r = l + 1;
        let m = i;
        if (l < a.length && a[l][0] < a[m][0]) m = l;
        if (r < a.length && a[r][0] < a[m][0]) m = r;
        if (m === i) break;
        [a[m], a[i]] = [a[i], a[m]];
        i = m;
      }
    }
    return top;
  }
}

/**
 * Dijkstra with cost = length * (1 + alpha * risk) * (penalty[edge] ?? 1).
 * Returns the list of edge indices, or null when the destination cannot be reached.
 * `penalty` is an addition to the prototype, used only to look for a different-streets alternative.
 */
export function findPath(
  g: Graph,
  src: number,
  dst: number,
  alpha: number,
  night: boolean,
  penalty?: Float64Array,
): number[] | null {
  const risk = night ? g.risk.night : g.risk.day;
  const n = g.nodes.length;
  const dist = new Float64Array(n).fill(Infinity);
  const prev = new Int32Array(n).fill(-1);
  const heap = new MinHeap();
  dist[src] = 0;
  heap.push(0, src);
  while (heap.size) {
    const [d, u] = heap.pop();
    if (d > dist[u]) continue;
    if (u === dst) break;
    for (const ei of g.adj[u]) {
      const e = g.edges[ei];
      const nd = d + e.len * (1 + alpha * risk[ei]) * (penalty ? penalty[ei] : 1);
      if (nd < dist[e.v]) {
        dist[e.v] = nd;
        prev[e.v] = ei;
        heap.push(nd, e.v);
      }
    }
  }
  if (!Number.isFinite(dist[dst])) return null;
  const path: number[] = [];
  for (let v = dst; v !== src; ) {
    const ei = prev[v];
    path.push(ei);
    v = g.edges[ei].u;
  }
  return path.reverse();
}

export function describe(g: Graph, path: number[], night: boolean): PathStats {
  const risk = night ? g.risk.night : g.risk.day;
  const HIGH = g.meta.high_risk;
  const UNK = g.meta.light_unknown;
  let len = 0, wr = 0, hi = 0, lit = 0, unk = 0, quiet = 0;
  const coords: LonLat[] = [];
  path.forEach((ei, idx) => {
    const e = g.edges[ei];
    len += e.len;
    wr += e.len * risk[ei];
    if (risk[ei] >= HIGH) hi += e.len;
    if (g.lightEff[ei] === 0) lit += e.len;
    if (g.lightEff[ei] === UNK) unk += e.len;
    if (e.act >= 0.999) quiet += e.len;
    for (const p of idx === 0 ? e.pts : e.pts.slice(1)) coords.push(p);
  });
  let minPolice: number | null = null;
  for (const p of g.pois.police) {
    for (const c of coords) {
      const d = distM(g, p, c);
      if (minPolice === null || d < minPolice) minPolice = d;
    }
  }
  const L = len || 1;
  return {
    path,
    length_m: len,
    mean_risk: wr / L,
    high_risk_share: hi / L,
    lit_share: lit / L,
    lighting_unknown_share: unk / L,
    quiet_share: quiet / L,
    nearest_police_m: minPolice,
    coords,
    sig: path.join(","),
  };
}

/** One option per alpha in meta.alphas. `groups` merges identical paths, highest alpha first. */
export function routeOptions(g: Graph, src: number, dst: number, night: boolean): RouteOptionsResult {
  if (src === dst) return { error: "same" };
  const options = [];
  for (const [name, alpha] of Object.entries(g.meta.alphas)) {
    const p = findPath(g, src, dst, alpha, night);
    if (!p) return { error: "none" };
    options.push({ name, alpha, ...describe(g, p, night) });
  }
  const shortest = options.find((o) => o.alpha === 0) ?? options[0];
  const bySig = new Map<string, (typeof options)[number] & { names: string[] }>();
  for (const o of [...options].sort((a, b) => b.alpha - a.alpha)) {
    if (!bySig.has(o.sig)) bySig.set(o.sig, { names: [], ...o });
    bySig.get(o.sig)!.names.push(o.name);
  }
  const groups = [...bySig.values()].map((gr) => ({ ...gr, extra_m: gr.length_m - shortest.length_m }));
  return { options, groups };
}
