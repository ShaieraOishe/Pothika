export type PointSource = "pin" | "gps";

export type PlannerPoint = {
  lat: number;
  lng: number;
  source: PointSource;
};

export type Endpoint = "from" | "to";

export const pointKey = (p: PlannerPoint) => `${p.lat.toFixed(6)},${p.lng.toFixed(6)}`;
