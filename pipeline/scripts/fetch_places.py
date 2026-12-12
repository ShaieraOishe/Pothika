"""Fetch named neighbourhoods in Dhaka from OpenStreetMap (Overpass API).

Writes public/data/places.dhaka.json, used by the web app to label a pinned
point as "near <neighbourhood>" without sending the point to any server.
Data © OpenStreetMap contributors, ODbL.

Run from the repository root:  python3 pipeline/scripts/fetch_places.py
"""
import json
import sys
import urllib.parse
import urllib.request
from datetime import date

BBOX = (23.65, 90.30, 23.92, 90.52)  # south, west, north, east: Dhaka city and surroundings
PLACE_TYPES = "suburb|quarter|neighbourhood"
OUT = "public/data/places.dhaka.json"

QUERY = f"""
[out:json][timeout:60];
node["place"~"^({PLACE_TYPES})$"]["name"]({BBOX[0]},{BBOX[1]},{BBOX[2]},{BBOX[3]});
out body;
"""


def main() -> int:
    req = urllib.request.Request(
        "https://overpass-api.de/api/interpreter",
        data=urllib.parse.urlencode({"data": QUERY}).encode(),
        headers={"User-Agent": "Pothika-data-pipeline"},
    )
    with urllib.request.urlopen(req, timeout=90) as r:
        elements = json.load(r)["elements"]

    places = []
    for e in elements:
        tags = e.get("tags", {})
        name = tags.get("name", "").strip()
        if not name:
            continue
        places.append({
            "lat": round(e["lat"], 5),
            "lng": round(e["lon"], 5),
            "type": tags["place"],
            "name": name,
            "bn": tags.get("name:bn", "").strip() or None,
            "en": tags.get("name:en", "").strip() or None,
            "osm_id": e["id"],
        })
    places.sort(key=lambda p: (p["type"], p["name"]))
    out = {
        "meta": {
            "source": "OpenStreetMap via Overpass API",
            "license": "ODbL; © OpenStreetMap contributors",
            "query": " ".join(QUERY.split()),
            "fetched": date.today().isoformat(),
            "count": len(places),
        },
        "places": places,
    }
    with open(OUT, "w", encoding="utf-8") as f:
        json.dump(out, f, ensure_ascii=False, separators=(",", ":"))
    print(f"wrote {len(places)} places to {OUT}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
