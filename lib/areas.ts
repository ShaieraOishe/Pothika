// Coverage areas with real OpenStreetMap street data in public/data/areas/.
// The bbox is copied from that file's meta.bbox: [west, south, east, north].
export type Area = {
  id: string;
  dataUrl: string;
  bbox: [number, number, number, number];
};

export const PILOT_AREAS: Area[] = [
  {
    id: "bashundhara",
    dataUrl: "/data/areas/bashundhara.json",
    bbox: [90.41005, 23.79001, 90.43995, 23.81996],
  },
];

export const DHAKA_CENTER: [number, number] = [23.7925, 90.4078];

export function inAnyArea(lat: number, lng: number): boolean {
  return PILOT_AREAS.some(({ bbox: [w, s, e, n] }) => lng >= w && lng <= e && lat >= s && lat <= n);
}
