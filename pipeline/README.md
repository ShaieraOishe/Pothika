# Pothika data pipeline (Python)

Moved unchanged from the prototype (`dhaka_safe/` at tag `v0-prototype`). It downloads
OpenStreetMap streets and points of interest, scores each street segment for day and
night, and exports the compact JSON the web app routes on. Full method notes:
`../reference/prototype/README.md`.

Run from this folder:

```bash
python3.12 -m venv .venv && source .venv/bin/activate   # osmnx 1.x may not install on 3.13
pip install -r requirements.txt
python -m pytest -q
python -m dhaka_safe fetch --bbox 23.82 23.79 90.44 90.41 --out data
python -m dhaka_safe score --data data
python -m dhaka_safe export-web --data data --out ../public/data/areas/<area>.json
```

Note: `export-web` still defaults to the old path `web/data/area.json`, so always pass `--out`.

## Neighbourhood names

`scripts/fetch_places.py` downloads named OSM neighbourhoods (place=suburb, quarter,
neighbourhood) around Dhaka from the Overpass API into `public/data/places.dhaka.json`.
The app uses them to label a pinned point as "near <area>" on the device. Run from the
repo root with `python3 pipeline/scripts/fetch_places.py` (standard library only).
