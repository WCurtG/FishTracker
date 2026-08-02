# Changelog

All notable changes to FishTracker are documented in this file.

Format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).
Versions follow [Semantic Versioning](https://semver.org/).

---

## [Unreleased]

### Planned

- Trip / outing grouping
- Map of all catches (global view)
- Offline-first sync and cloud backup
- Export (CSV / PDF)
- Search & filters on catch list

---

## [0.6.0] — 2026-08-02

### Added

- **Docker** packaging for FishTracker (web)
  - `Dockerfile` — multi-stage production (`expo export` → nginx)
  - `Dockerfile.dev` — Expo web with hot reload
  - `docker-compose.yml` — `dev` (default) + `web-prod` profile
  - `nginx/default.conf` — static SPA hosting
  - `.dockerignore`
- npm scripts: `export:web`, `docker:dev`, `docker:prod`
- README + AGENTS Docker docs
- Plan: `docs/plans/2026-08-02-dockerize-fishtracker.md`

---

## [0.5.0] — 2026-08-01

### Added

- **Development workflow** in `AGENTS.md`: plan MD → branch implement → PR → CI green → merge
- Plan system under `docs/plans/` (template + README)
- **GitHub Actions CI** (`.github/workflows/ci.yml`) on PRs and `main`
- `npm run typecheck`, `npm run test`, `npm run ci`
- Vitest unit tests for geo, format, stats, AI JSON parse, location normalize
- CI policy: extend tests as features land (documented in AGENTS.md)

---

## [0.4.0] — 2026-08-01

### Added

- **Stats** screen (from home header)
- Time ranges: All time / This month / This year
- Totals: catches, species count, released, with photo
- Personal bests: longest & heaviest (tap to open catch)
- Rankings: by species, spots, lures/bait, techniques (bar charts)
- Per-species personal bests (longest + heaviest)

---

## [0.3.1] — 2026-08-01

### Fixed

- City/area showing wrong major metro (e.g. **Miami** while GPS/map was **Wellington**)
  - Cause: map uses raw GPS + OpenStreetMap; area name used BigDataCloud and preferred `city` over `locality`
  - BigDataCloud often sets `city` to a distant metro and the real place in `locality`
  - Now prefers **OpenStreetMap-based** reverse geocode (Photon → Nominatim), then BigDataCloud with locality-first

---

## [0.3.0] — 2026-08-01

### Added

- Reverse geocode GPS → **city / area** (free OpenStreetMap Nominatim)
- **Named fishing spots** (user can name each hole / pier / bank)
- Spots **saved locally** and reusable across catches
- **Nearby auto-match** (~150 m) when GPS is near a previous spot
- Spot **picklist** (nearby first, then all saved spots)
- **Map preview** on the catch form (OpenStreetMap embed) + open full map

### Changed

- Catch location model: `spotName`, `area`, `spotId`, plus lat/lng and display label

---

## [0.2.1] — 2026-08-01

### Fixed

- OpenRouter fish ID failing because free model `google/gemma-3-12b-it:free` was retired (404)
- App now tries a list of current free vision models in order (Gemma 4 free, Nemotron VL free, etc.)

---

## [0.2.0] — 2026-08-01

### Added

- Free AI fish species identification from catch photos
  - **Primary:** Google Gemini free tier (`EXPO_PUBLIC_GEMINI_API_KEY`)
  - **Fallback:** OpenRouter free vision models (`EXPO_PUBLIC_OPENROUTER_API_KEY`)
- “Identify with AI” on the catch form when a photo is present
- AI suggestion chips (top guess + alternatives); user confirms or edits species
- Stores AI metadata on the catch: suggestion, confidence, provider, alternatives
- `.env.example` with setup notes for free API keys

### Notes

- Keys are client-side (`EXPO_PUBLIC_*`) for local hobby use only — restart the dev server after changing `.env`
- If both keys are missing, the app still works with manual species entry

---

## [0.1.0] — 2026-08-01

### Added

- Project scaffold with **Expo + React Native + TypeScript** (web-first; same stack can target iOS/Android later)
- Local catch log stored in browser/device via **AsyncStorage**
- Catch list screen with empty state and catch cards
- New / edit catch form with:
  - Photo upload (and camera on native)
  - Species, weight, length, imperial/metric units
  - Catch & release flag
  - Free-text notes
  - Location place name + optional GPS coordinates
  - Gear fields: rod, reel, line, lure/bait, technique, depth/structure
- Delete catch (edit mode)
- Project plan (`PLAN.md`), project rules (`AGENTS.md`), and this changelog
- Node.js installed locally for development (`~/.local/node`) if system Node was missing

### Notes

- Species ID is **manual** in this release; photo is stored for the future AI flow
- Data is local only (no account / cloud yet)
