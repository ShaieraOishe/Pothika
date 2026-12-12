"use client";

import dynamic from "next/dynamic";

// Leaflet reads `window` when imported, so the map only renders in the browser.
const Map = dynamic(() => import("./MapView"), {
  ssr: false,
  loading: () => <div className="h-full w-full bg-[#eef0ea]" aria-hidden="true" />,
});

export default Map;
