# FishTracker — Product & Planning Notes

Greenfield app in `WilliamsWorld/FishTracker`. Goal: log catches with photo, species ID, size, location, and tackle/context notes. This document is the planning pass only — not an implementation log.

---

## Core product (what we already want)

| Capability | What it means |
|---|---|
| **Catch log** | Each catch is a record: date/time, species, weight, length, notes |
| **Photo** | Upload or take a photo of the fish |
| **Species ID** | AI suggests species from the photo (user can confirm/correct) |
| **Location** | Where it was caught (map pin + optional place name) |
| **Measurements** | Weight + length (units: lb/oz or kg, in or cm) |
| **Notes** | Free-text + structured gear fields (rod, reel, line, lure/bait, etc.) |

That’s the MVP spine. Everything else is either “must have for real use” or “nice later.”

---

## Features we almost certainly need

### 1. Trip / outing grouping

Anglers think in **trips**, not only single fish.  
Example: “Saturday at Lake Travis — 4 bass, 1 catfish.”  
Catches belong to a trip; trips have start/end, water body, weather snapshot, overall notes.

### 2. Water body / spot privacy

Favorite holes are sensitive. Plan for:

- **Private by default**
- Optional “fuzzy” location on any share/export (show lake, not exact pin)
- Ability to hide precise GPS from shared views

### 3. Offline-first mobile use

Fishing spots often have poor signal.  
Need: take photo, draft catch offline, sync when back online.

### 4. Auto time + GPS, editable

- Capture **when** and **where** automatically when you log
- Always allow edit (GPS can be wrong under canopy / cliffs)

### 5. Species confirm + personal library

AI is wrong sometimes. Flow should be:

1. Photo → AI suggestion(s) with confidence
2. User picks / corrects
3. Corrected species feeds a **personal species history** and improves stats

### 6. Units & region

US anglers: inches + lb/oz. Others: cm + kg.  
App-wide preference + per-field override if needed.

### 7. Structured tackle (not only free notes)

Suggested fields:

- Rod / pole
- Reel
- Line type & weight (mono/fluoro/braid, lb test)
- Leader
- Lure **or** bait (type, color, size)
- Technique (casting, trolling, fly, ice, etc.)
- Depth / structure (if known)

Free-text “other notes” still sits beside these.

### 8. Conditions (high value for “why it worked”)

- Weather (temp, wind, sky) — auto from API if online
- Water temp, clarity, tide (coastal), moon phase (optional)
- Time of day / sunrise-sunset context

Helps turn a log into a **pattern journal**.

### 9. Stats & personal bests

- Most caught species
- Biggest by length/weight per species
- Catches over time
- Best lure/rod combinations (simple “what worked” views)

### 10. Photo gallery + multi-photo

Keep shot, measure shot, release shot. One hero image for the log list.

### 11. Map view

All catches (or current trip) on a map, filter by species/date/spot.

### 12. Search & filters

By species, lake, date range, lure, weight/length, trip.

### 13. Export / backup

PDF trip report, CSV, or “fishing journal” export. Important so data isn’t trapped.

### 14. Edit / delete / draft

Draft catch in the boat; finish details later. Soft-delete with undo if possible.

---

## Strong “v2 / later” ideas (not day one)

| Feature | Why later |
|---|---|
| Social feed / friends | Privacy + scope creep |
| Public leaderboards | Same |
| Regs / bag limits by state | Legal complexity, needs good data source |
| Measure length from photo (AR/calibration) | Hard UX + accuracy |
| Barometer / tide charts deep integration | Nice, not core |
| Wearable / boat electronics import | Niche |
| Multi-angler shared trip | Useful after solo works |

---

## Recommended product shape

**Primary surface: mobile app** (iOS + Android), because logging happens on the water.

**Secondary (optional later):** simple web dashboard for stats/map on a laptop.

### MVP (build first)

1. Auth (or local-only accounts)
2. Create catch: photo → AI species suggestion → confirm
3. Weight, length, notes
4. Location (GPS + map pin)
5. Structured gear (rod, lure/bait, line at minimum)
6. Catch list + detail screen
7. Basic filters
8. Offline draft + sync

### V1.1

- Trips
- Conditions (weather + manual water notes)
- Map view
- Stats / personal bests
- Export

### V2

- Spot privacy modes for sharing
- Multi-photo
- Richer AI (confidence, lookalikes, “not sure”)
- Optional web dashboard

---

## How fish ID should work (product + AI)

1. User takes/uploads photo
2. App sends image to a **vision model**
3. Return top species candidates + confidence
4. User confirms or types/selects correct species
5. Store **confirmed species** as truth (never only the raw AI guess)

Also store: original AI guess, confidence, and whether user overrode — useful for improving prompts/rules later.

**Stack note for AI:** default direction is **SpaceXAI** (or xAI/Grok-class vision if that’s the project standard), not locking into OpenAI/Anthropic unless preferred.

Fallback if AI is offline: manual species pick from a list + “identify later.”

---

## Suggested data model (conceptual)

```
User
  └── Trip (optional in MVP)
        └── Catch
              - photos[]
              - species (confirmed)
              - species_ai_suggestion, confidence
              - weight, length, units
              - caught_at
              - location (lat/lng, label, privacy flag)
              - notes
              - gear (rod, reel, line, lure/bait, technique, depth…)
              - conditions (weather, water temp, clarity, tide…)
```

---

## What to build it with (recommendations)

### Best default for this app: **React Native (Expo) + TypeScript**

| Layer | Choice | Why |
|---|---|---|
| **App** | **Expo + React Native + TypeScript** | One codebase for iOS/Android; camera, GPS, offline-friendly; fast iteration |
| **UI** | React Native + a solid UI kit (e.g. NativeWind or similar) | Speed without ugly defaults |
| **Local data / offline** | SQLite (e.g. `expo-sqlite` or WatermelonDB) + sync queue | Boat = offline |
| **Backend** | **Supabase** (Postgres, auth, storage for photos) *or* Firebase | Auth + photo storage + DB without heavy ops |
| **Maps** | Mapbox or Google Maps / Apple Maps via RN libs | Catch map + pin picker |
| **Fish ID** | Vision API (SpaceXAI / xAI vision, or similar) | Species from photo |
| **Weather** | Open-Meteo or similar | Conditions at catch time (optional MVP) |

**Why not pure native first?** Swift + Kotlin doubles cost. Worth it only if max camera/AR polish is needed early.

**Why not web-only first?** Possible as a PWA, but camera + GPS + offline + “use on the water” is weaker than a real mobile app. Web is great as a later companion.

### Alternative stacks (if preferred)

| Stack | When it makes sense |
|---|---|
| **Flutter + Dart** | Prefer Flutter ecosystem; same mobile-first idea |
| **Swift (iOS only)** | Only care about iPhone and want native polish |
| **Next.js web + PWA** | Desktop-first logging after the trip, not in the boat |

**Recommendation:** **Expo React Native + TypeScript + Supabase + vision AI.** Good balance of speed, offline, camera, and long-term maintainability.

---

## App screens (MVP map)

1. **Home / Catch feed** — recent catches
2. **New catch** wizard — photo → ID → size → location → gear → notes → save
3. **Catch detail** — edit everything
4. **Map** — pins (can be post-MVP)
5. **Stats** — simple counts/PBs (can be post-MVP)
6. **Settings** — units, privacy, account

---

## Risks & design choices to decide early

1. **Online-only vs offline-first** — offline-first is more work, much better for fishing
2. **Account required?** — cloud backup/AI needs accounts; local-only is simpler but photos/AI harder
3. **How precise is location?** — exact pin vs named spot only
4. **Species list** — free text vs curated catalog (curated is better for stats; allow “Other”)
5. **Release vs kept** — catch-and-release flag is almost free and useful
6. **Photo storage cost** — compress images; don’t store full-res forever without a plan

---

## Suggested build order (when implementation starts)

1. Project scaffold in `FishTracker`
2. Data model + local storage
3. Manual catch form (no AI yet)
4. Camera + photo storage
5. Location capture
6. AI species ID + confirm flow
7. Gear fields + notes
8. List/detail polish
9. Offline sync
10. Trips, map, stats

---

## Summary

**FishTracker** should be a **mobile catch journal**: photo + AI species (user-confirmed), size, location, gear, and notes — then grow into **trips, conditions, map, stats, and privacy-aware sharing**.

**Write it in:** **TypeScript with Expo/React Native**, backend **Supabase** (or Firebase), **vision AI** for ID, **SQLite** for offline.

---

## Next planning decisions

When ready to continue planning (still before code), nail down one of:

- **Stack** — lock Expo vs Flutter vs web
- **MVP feature freeze** — what ships first
- **Data model** — detailed schema

Or write a short design doc / PR plan from this document.
