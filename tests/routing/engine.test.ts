// Run: npm run test:routing
// Tests the TypeScript routing engine (lib/routing) on the real Bashundhara pilot data:
// parity with the Python reference and with the original JavaScript engine, coverage
// checks, route generation and indicator sanity.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as TS from "../../lib/routing/graph.ts";
import { planRoutes, SAME_ROUTE_OVERLAP } from "../../lib/routing/plan.ts";
import type { AreaData } from "../../lib/routing/types.ts";
// The original engine, kept unchanged for comparison.
import * as JS from "../../reference/prototype/js/graph.js";

const data: AreaData = JSON.parse(readFileSync(new URL("../../public/data/areas/bashundhara.json", import.meta.url), "utf8"));
const ref = JSON.parse(readFileSync(new URL("../engine/fixtures/pyref.json", import.meta.url), "utf8"));
const g = TS.buildGraph(data);
const gjs = JS.buildGraph(data);

const byXY = new Map(g.nodes.map((n, i) => [`${n[0].toFixed(5)},${n[1].toFixed(5)}`, i]));
const nodeOf = (oldId: number) => {
  const xy = ref.id_to_xy[String(oldId)];
  const id = byXY.get(`${xy[0].toFixed(5)},${xy[1].toFixed(5)}`);
  assert.notEqual(id, undefined, `reference node ${oldId} is not in the loaded data`);
  return id!;
};
const pointOf = (node: number) => ({ lng: g.nodes[node][0], lat: g.nodes[node][1] });

test("TypeScript engine matches the Python reference routes", () => {
  for (const r of ref.ref) {
    const res = TS.routeOptions(g, nodeOf(r.o), nodeOf(r.d), r.night);
    assert.ok(!res.error, "route should exist");
    for (const o of res.options!) {
      const p = r.opts[o.name];
      assert.ok(Math.abs(o.length_m - p.length_m) <= Math.max(2, p.length_m * 0.01), `${o.name} length ${o.length_m} vs ${p.length_m}`);
      assert.ok(Math.abs(o.mean_risk - p.mean_risk) <= 0.006, `${o.name} risk`);
      assert.ok(Math.abs(o.high_risk_share - p.high_risk_share) <= 0.03, `${o.name} high-risk share`);
    }
  }
});

test("TypeScript engine gives exactly the same paths as the original JavaScript engine", () => {
  let checked = 0;
  for (let k = 0; k < 60; k++) {
    const src = (k * 977) % g.nodes.length;
    const dst = (k * 1543 + 311) % g.nodes.length;
    for (const night of [false, true]) {
      const a = TS.routeOptions(g, src, dst, night);
      const b = JS.routeOptions(gjs, src, dst, night);
      assert.equal(a.error, b.error);
      if (a.error) continue;
      a.options!.forEach((o, i) => {
        assert.equal(o.sig, b.options![i].sig, "same edges");
        assert.equal(o.length_m, b.options![i].length_m);
        assert.equal(o.nearest_police_m, b.options![i].nearest_police_m);
      });
      checked++;
    }
  }
  assert.ok(checked > 100);
});

test("plans up to three distinct routes between two real points in Bashundhara", () => {
  let multi = 0;
  for (const r of ref.ref) {
    const plan = planRoutes(g, pointOf(nodeOf(r.o)), pointOf(nodeOf(r.d)), r.night);
    assert.ok(plan.ok, "both reference points are inside the pilot area");
    if (!plan.ok) continue;
    assert.ok(plan.routes.length >= 1 && plan.routes.length <= 3);
    assert.equal(plan.routes[0].kind, "shortest");
    assert.ok(plan.routes.every((x) => x.extra_m >= -0.01), "no option is shorter than the shortest");
    assert.equal(new Set(plan.routes.map((x) => x.kind)).size, plan.routes.length);
    for (const x of plan.routes) {
      assert.ok(x.length_m > 0 && x.minutes >= 1);
      for (const v of [x.indicators.main_road_share, x.indicators.amenity_share, x.indicators.foot_only_share, x.indicators.lit_recorded_share]) {
        assert.ok(v >= 0 && v <= 1.0001);
      }
      // Route geometry starts and ends at the network nodes reported in `access`.
      assert.deepEqual(x.coords[0], plan.access.from.node);
      assert.deepEqual(x.coords[x.coords.length - 1], plan.access.to.node);
    }
    if (plan.routes.length > 1) multi++;
  }
  assert.ok(multi > 0, "at least some pairs give more than one option");
});

test("near-identical alternatives are dropped", () => {
  const edgeKeys = (coords: [number, number][]) => new Set(coords.map((c) => c.join(",")));
  for (const r of ref.ref) {
    const plan = planRoutes(g, pointOf(nodeOf(r.o)), pointOf(nodeOf(r.d)), r.night);
    if (!plan.ok) continue;
    for (let i = 0; i < plan.routes.length; i++) {
      for (let j = i + 1; j < plan.routes.length; j++) {
        const a = edgeKeys(plan.routes[i].coords), b = edgeKeys(plan.routes[j].coords);
        const shared = [...a].filter((p) => b.has(p)).length / Math.max(a.size, b.size);
        assert.ok(shared < 0.999, "two routes with the same geometry");
      }
    }
  }
  assert.ok(SAME_ROUTE_OVERLAP > 0.5 && SAME_ROUTE_OVERLAP < 1);
});

test("points outside the pilot area are refused, not moved", () => {
  const inside = pointOf(nodeOf(ref.ref[0].o));
  const gulshan = { lat: 23.7925, lng: 90.4078 }; // a real place, outside the Bashundhara bbox
  const p1 = planRoutes(g, inside, gulshan, false);
  assert.ok(!p1.ok && p1.error.code === "outside");
  assert.deepEqual(!p1.ok && p1.error.code === "outside" ? p1.error.which : null, ["to"]);
  const p2 = planRoutes(g, gulshan, gulshan, false);
  assert.deepEqual(!p2.ok && p2.error.code === "outside" ? p2.error.which : null, ["from", "to"]);
});

test("a point inside the box but far from any mapped street is refused", () => {
  // Find a spot in the bbox at least 200 m from every node.
  const [w, s, e, n] = g.meta.bbox;
  let far: { lat: number; lng: number } | null = null;
  for (let i = 0; i <= 30 && !far; i++) {
    for (let j = 0; j <= 30 && !far; j++) {
      const p = { lng: w + ((e - w) * i) / 30, lat: s + ((n - s) * j) / 30 };
      if (TS.nearestNode(g, p.lng, p.lat).dist > 200) far = p;
    }
  }
  assert.ok(far, "the pilot box has places with no mapped street nearby");
  const plan = planRoutes(g, pointOf(nodeOf(ref.ref[0].o)), far!, false);
  assert.ok(!plan.ok && plan.error.code === "outside");
});

test("the same start and destination gives no route", () => {
  const p = pointOf(nodeOf(ref.ref[0].o));
  const plan = planRoutes(g, p, { lat: p.lat + 0.00001, lng: p.lng }, true);
  assert.ok(!plan.ok && plan.error.code === "same");
});

test("disconnected roads give a clear 'no route' result", () => {
  // A tiny test-only network with two separate road pieces. Not real geography.
  const toy: AreaData = {
    ...data,
    meta: { ...data.meta, bbox: [0, 0, 0.01, 0.01] },
    nodes: [[0.001, 0.001], [0.002, 0.001], [0.008, 0.008], [0.009, 0.008]],
    names: [],
    edges: [
      [0, 1, 102, "residential", -1, 0.5, 0.5, 1, 1, 0, 0],
      [1, 0, 102, "residential", -1, 0.5, 0.5, 1, 1, 0, 0],
      [2, 3, 102, "residential", -1, 0.5, 0.5, 1, 1, 0, 0],
      [3, 2, 102, "residential", -1, 0.5, 0.5, 1, 1, 0, 0],
    ],
    pois: { police: [], hospital: [] },
  };
  const tg = TS.buildGraph(toy);
  const plan = planRoutes(tg, { lng: 0.001, lat: 0.001 }, { lng: 0.009, lat: 0.008 }, false);
  assert.ok(!plan.ok && plan.error.code === "none");
  const ok = planRoutes(tg, { lng: 0.001, lat: 0.001 }, { lng: 0.002, lat: 0.001 }, false);
  assert.ok(ok.ok && ok.routes.length === 1 && ok.routes[0].indicators.nearest_police_m === null);
});

test("lighting is almost never recorded in the pilot data, and the indicator says so", () => {
  const plan = planRoutes(g, pointOf(nodeOf(ref.ref[0].o)), pointOf(nodeOf(ref.ref[0].d)), true);
  assert.ok(plan.ok);
  if (plan.ok) assert.ok(plan.routes.every((x) => x.indicators.lit_recorded_share < 0.05));
  assert.ok(data.meta.lit_tag_share < 0.01);
});
