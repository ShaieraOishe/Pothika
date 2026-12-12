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
  "routes.loading": "Finding routes…",
  "routes.loadFail": "Couldn't load the street map. Check your connection and try again.",
  "routes.outside": "Routes are available only inside the outlined Bashundhara pilot area for now. Move {which} inside it, close to a street.",
  "routes.outside.from": "your starting point",
  "routes.outside.to": "your destination",
  "routes.outside.both": "both points",
  "routes.same": "The start and destination are at the same spot. Choose a different destination.",
  "routes.none": "No connected walking route was found between these points in the map data. Try points on nearby streets.",
  "routes.disclaimer": "Estimated from available road information. Not a safety guarantee.",
  "routes.oneOnly": "Only one distinct route was found between these points.",
  "routes.list": "Route options. Choose one to show it on the map.",

  "route.shortest": "Shortest",
  "route.balanced": "Balanced",
  "route.main": "More main roads",
  "route.different": "Different streets",
  "why.shortest": "The shortest walking distance on mapped streets.",
  "why.balanced": "A little longer, leaning toward main roads, nearby shops and police stations.",
  "why.main": "Longer, staying on main roads and near shops where it can.",
  "why.different": "Uses mostly different streets from the shortest route.",

  "unit.m": "{n} m",
  "unit.km": "{n} km",
  "route.walk": "about {n} min walk",
  "route.extra": "{d} longer than the shortest",

  "ind.heading": "Estimated route indicators",
  "ind.main": "Main roads: {pct}% of the route",
  "ind.amenity": "Shops or services within 150 m: {pct}% of the route",
  "ind.foot": "Footpaths, paths or steps: {pct}% of the route",
  "ind.police": "Nearest police station: {d} from the route",
  "ind.police.none": "No police station is mapped near this route",
  "ind.light.none": "Street lighting: not recorded for this route",
  "ind.light.some": "Street lighting recorded for {pct}% of the route",
  "access.from": "Starts {d} from your start pin, at the nearest mapped street.",
  "access.to": "Ends {d} from your destination pin, at the nearest mapped street.",

  "limits.summary": "About these estimates",
  "limits.body": "Indicators come from OpenStreetMap road information, which can be incomplete. Street lighting is recorded for almost none of these streets, so missing data never means a street is lit or safe. Times assume walking at about 5 km/h.",
  "limits.night": "Compared with night-time weighting (6 pm to 6 am), which gives lighting and quiet streets more weight.",
  "limits.day": "Compared with daytime weighting. After 6 pm, lighting and quiet streets get more weight.",
  "coverage.label": "Pilot area: Bashundhara",

  "method.summary": "How Pothika compares routes",
  "method.body":
    "Pothika finds routes on your device using OpenStreetMap streets. It compares them by road type, shops and services nearby, distance to police stations and, where recorded, street lighting. These are estimates, not guarantees. Always trust your own judgement.",
  "method.coverage": "Routes cover the Bashundhara pilot area for now, with more of Dhaka to follow. Place names come from OpenStreetMap and are worked out on your device.",
  "emergency": "Emergency: 999. Violence against women and children helpline: 109.",

  "sheet.expand": "Show more of the planner",
  "sheet.collapse": "Show more of the map",
  "map.label": "Map of Dhaka",
  "map.zoomIn": "Zoom in",
  "map.zoomOut": "Zoom out",
} as const;

export default en;
