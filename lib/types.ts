export type PointSource = "pin" | "gps";

export type PlannerPoint = {
  lat: number;
  lng: number;
  source: PointSource;
};

export type Endpoint = "from" | "to";
