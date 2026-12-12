// Types for the pilot area data (public/data/areas/*.json, written by
// pipeline/dhaka_safe/webexport.py) and for the routing engine.

export type LonLat = [number, number];

/** One row of `edges`, in the order listed in meta.edge_fields. */
export type EdgeRow = [
  u: number,
  v: number,
  len: number, // metres
  hw: string, // OSM highway class
  name: number, // index into `names`, -1 when the street has no name
  light: number, // lighting component, 0 (lit) to 1 (unlit); 0.5 when OSM has no lit tag
  road: number, // road-type component
  act: number, // activity component: 1 / (1 + amenities within 150 m / 3)
  pol: number, // police-distance component, capped at 2 km
  litKnown: number, // 1 when OSM has a lit tag on this street
  mid: LonLat[] | 0, // intermediate shape points
];

export type AreaMeta = {
  area: { bn: string; en: string };
  generated: string;
  bbox: [number, number, number, number];
  weights: Record<string, number>;
  night_mult: Record<string, number>;
  alphas: Record<string, number>;
  high_risk: number;
  light_unknown: number;
  edge_fields: string[];
  counts: Record<string, number>;
  lit_tag_share: number;
  credit: string;
};

export type AreaData = {
  meta: AreaMeta;
  nodes: LonLat[];
  names: string[];
  edges: EdgeRow[];
  pois?: { police?: LonLat[]; hospital?: LonLat[] };
};

export type Edge = {
  i: number;
  u: number;
  v: number;
  len: number;
  hw: string;
  name: string | null;
  light: number;
  road: number;
  act: number;
  pol: number;
  litKnown: boolean;
  pts: LonLat[];
  key: string;
};

export type Override = { light?: number; unsafe?: { day: boolean; night: boolean } };
export type Overrides = Map<string, Override>;

export type Graph = {
  meta: AreaMeta;
  nodes: LonLat[];
  edges: Edge[];
  adj: number[][];
  kx: number;
  byKey: Map<string, number[]>;
  nodeKeys: Set<string>[];
  pois: { police: LonLat[]; hospital: LonLat[] };
  overrides: Overrides;
  risk: { day: Float64Array; night: Float64Array };
  lightEff: Float64Array;
};

export type PathStats = {
  path: number[];
  length_m: number;
  mean_risk: number;
  high_risk_share: number;
  lit_share: number;
  lighting_unknown_share: number;
  quiet_share: number;
  nearest_police_m: number | null;
  coords: LonLat[];
  sig: string;
};

export type RouteOption = PathStats & { name: string; alpha: number };

export type RouteOptionsResult =
  | { error: "same" | "none"; options?: undefined; groups?: undefined }
  | {
      error?: undefined;
      options: RouteOption[];
      groups: (RouteOption & { names: string[]; extra_m: number })[];
    };
