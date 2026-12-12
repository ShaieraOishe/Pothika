// English strings. Keys must match bn.ts (enforced by the Dictionary type).
const en = {
  "brand.tagline": "Navigate smarter. Travel safer.",
  "lang.label": "Language",

  "planner.heading": "Where are you going?",
  "planner.from": "From",
  "planner.to": "To",
  "planner.from.placeholder": "Choose a starting point",
  "planner.to.placeholder": "Choose a destination",
  "planner.useLocation": "Use my current location",
  "planner.chooseOnMap": "Choose on the map",
  "planner.clear": "Clear",
  "planner.swap": "Swap start and destination",
  "planner.find": "Find routes",
  "planner.needBoth": "Choose a starting point and a destination first.",

  "point.pin": "Pinned on the map",
  "point.gps": "Your current location",
  "point.outside": "Outside the first coverage area",
  "point.near": "Near {area}",

  "pick.from": "Tap the map to set your starting point",
  "pick.to": "Tap the map to set your destination",
  "pick.cancel": "Cancel",

  "locate.busy": "Finding your location…",
  "locate.fail": "Couldn't get your location. Allow location access, or choose on the map.",

  "routes.heading": "Route options",
  "routes.pending": "Route comparison is coming soon.",
  "coverage.label": "Pilot area: Bashundhara",

  "method.summary": "How Pothika will compare routes",
  "method.body":
    "Pothika will compare routes using street lighting, road type, nearby activity and distance to police stations, based on OpenStreetMap data. These are estimates, not guarantees. Always trust your own judgement.",
  "method.coverage": "Routes will cover Bashundhara first, then more of Dhaka. Place names come from OpenStreetMap and are worked out on your device.",
  "emergency": "Emergency: 999. Violence against women and children helpline: 109.",

  "sheet.expand": "Show more of the planner",
  "sheet.collapse": "Show more of the map",
  "map.label": "Map of Dhaka",
  "map.zoomIn": "Zoom in",
  "map.zoomOut": "Zoom out",
} as const;

export default en;
