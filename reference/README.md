# Prototype reference (do not import in production as-is)

Everything here comes unchanged from the prototype at tag `v0-prototype`
(commit `0cfcf61`, 21 Nov 2026). Moves were made with `git mv`, so
`git log --follow <file>` shows each file's full history.

These files are kept so the rebuild can port them to TypeScript. Once a module
is ported (for example `lib/routing/graph.ts`), the original stays here until the
port passes the same tests.

| Original path (v0-prototype) | Now | Port target |
| --- | --- | --- |
| `web/js/graph.js` | `reference/prototype/js/graph.js` | `lib/routing/graph.ts` (ported; `tests/routing` checks it gives the same paths as this file and matches the Python fixtures) |
| `web/js/reports.js` | `reference/prototype/js/reports.js` | `lib/routing/reports.ts` |
| `web/js/search.js` | `reference/prototype/js/search.js` | `lib/search.ts` |
| `web/js/i18n.js` | `reference/prototype/js/i18n.js` | `lib/i18n/bn.ts`, `lib/i18n/en.ts` |
| `web/vendor/leaflet/` (Leaflet 1.9.4, BSD-2) | `reference/prototype/vendor/leaflet/` | replaced by the `leaflet` npm package |
| `web/manifest.webmanifest` | `reference/prototype/manifest.webmanifest` | `app/manifest.ts` |
| `tests/web/e2e_phone.py`, `e2e_misc.py` | `reference/prototype/tests/` | new browser tests for the new UI |
| `README.md` | `reference/prototype/README.md` | method notes for the About page |

Moved elsewhere in the repo (same commit, also with `git mv`):

| Original path | Now |
| --- | --- |
| `dhaka_safe/`, `requirements.txt`, `tests/test_core.py` | `pipeline/` |
| `web/data/area.pilot.json` (real OSM, Bashundhara) | `public/data/areas/bashundhara.json` |
| `web/fonts/anek-bangla.woff2`, `OFL.txt` | `public/fonts/` |
| `web/icons/*` | `public/icons/` |
| `tests/web/graph.test.mjs`, `search.test.mjs`, `pyref.json` | `tests/engine/` (paths updated only) |

Removed on purpose (still in history at `v0-prototype`):

- `web/data/area.json` and `scripts/generate_mock_data.py`: a synthetic street grid with invented risk zones. They must never be used as real geographic data.
- `web/index.html`, `web/style.css`, `web/js/app.js`, `web/sw.js`: the old UI.
- `.github/workflows/pages.yml`: the GitHub Pages deploy. The live Pages site is untouched until it is unpublished in the repo settings.
