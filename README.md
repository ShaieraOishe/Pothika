# পথিকা · Pothika

Navigate smarter. Travel safer. A women-centric safety navigation web app for Dhaka.

This branch (`rebuild`) is a clean restart. The earlier prototype is preserved at tag
`v0-prototype`; see `reference/README.md` for where every reused file came from.

## Layout

```
app/          Next.js App Router pages
components/   map/, planner/, ui/ (empty until the UI is built)
lib/          routing/, i18n/ (TypeScript ports go here)
public/       data/areas/ (real OSM exports), fonts/, icons/
pipeline/     Python OpenStreetMap pipeline that produces public/data/areas/*.json
reference/    prototype code kept for porting, with provenance
tests/engine/ routing and search tests against the Python reference
```

## Run

```bash
npm install
npm run dev          # http://localhost:3000
npm run lint
npm run build
npm run test:engine  # prototype engine vs Python reference, on real Bashundhara data
```

## Data rules

- Street data must come from OpenStreetMap via `pipeline/`. No synthetic roads or invented risk zones.
- Any demonstration incidents must be labelled as demo data in the UI. No fabricated real reports.
- Map data © OpenStreetMap contributors (ODbL). Anek Bangla font: SIL OFL (`public/fonts/OFL.txt`).
