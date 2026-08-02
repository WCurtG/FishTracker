# FishTracker — Project Rules (Grok / AGENTS.md)

This file is the project memory for AI assistants working in this repo. Grok loads it automatically (same role as Claude’s `CLAUDE.md`).

Also see: `CLAUDE.md` (points here), `PLAN.md` (product plan), `CHANGELOG.md` (keep updated).

---

## Product

- **Name:** FishTracker
- **Goal:** Log fish catches with photo, species, size, location, notes, and gear details.
- **Current target:** Run **locally in a web browser**.
- **Future:** Same codebase should support **Google Play** and **Apple App Store** (Expo native builds).

## Stack (locked for now)

| Layer | Choice |
|-------|--------|
| Framework | Expo SDK 57 + React Native + TypeScript |
| Web | `react-native-web` via `npm run web` |
| Local storage | `@react-native-async-storage/async-storage` |
| Photos | `expo-image-picker` |
| Location | `expo-location` |
| Fish ID (primary) | Google Gemini free tier via REST |
| Fish ID (fallback) | OpenRouter free vision models via REST |

Read Expo versioned docs for SDK 57: https://docs.expo.dev/versions/v57.0.0/

## AI species ID

- Implementation lives in `src/ai/` (`identifyFish.ts` orchestrates Gemini → OpenRouter)
- Env vars (see `.env.example`):
  - `EXPO_PUBLIC_GEMINI_API_KEY`
  - `EXPO_PUBLIC_OPENROUTER_API_KEY`
  - optional model overrides: `EXPO_PUBLIC_GEMINI_MODEL`, `EXPO_PUBLIC_OPENROUTER_MODEL`
- Never commit real `.env` keys
- User must **confirm** species; AI fields are suggestions only
- After changing `.env`, restart Expo (`npm run web`)

## Commands

```bash
# Ensure Node is on PATH if installed to ~/.local/node:
export PATH="$HOME/.local/node/bin:$PATH"

npm install
npm run web      # browser (primary for now)
npm start        # Expo dev server (all platforms)
npm run ios      # later
npm run android  # later
```

## Coding conventions

- TypeScript throughout; prefer explicit types for domain models in `src/types/`
- Keep UI in `src/screens/` and `src/components/`
- Persist catches only through `src/storage/catches.ts`
- Prefer simple screen-state navigation in `App.tsx` until routing complexity requires Expo Router
- Do not add a backend until the local web MVP is solid
- Fishing spots live in `src/storage/spots.ts`; match radius is `SPOT_MATCH_RADIUS_METERS` (~150 m)
- Reverse geocode is free (BigDataCloud client + Nominatim fallback) in `src/location/reverseGeocode.ts`
- Map preview uses OpenStreetMap embed (no API key) in `src/components/MapPreview.tsx`
- When finishing meaningful work, **update `CHANGELOG.md`** under `[Unreleased]` or a version section

## Do not

- Commit secrets or API keys
- Rewrite the stack without updating `PLAN.md` and this file
- Block web usability for mobile-only APIs (guard platform-specific code)

## Changelog duty

On every user-facing or architectural change, append to `CHANGELOG.md` in the same session.
