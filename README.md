# FishTracker

Log the fish you catch: photo, species, weight, length, location, notes, and gear.

**Right now:** runs in a **web browser** on your computer.  
**Later:** same Expo project can ship as iOS and Android apps.

## Quick start

```bash
# If Node was installed for this project under ~/.local/node:
export PATH="$HOME/.local/node/bin:$PATH"

cd Desktop/WilliamsWorld/FishTracker
npm install
npm run web
```

Then open the URL Expo prints (usually `http://localhost:8081`).

## Development workflow

1. Write a plan: `docs/plans/YYYY-MM-DD-title.md` (see template)
2. Implement on a branch
3. Open a PR to `main`
4. **Merge only if CI is green** (`npm run ci` locally = GitHub Actions)

```bash
npm run typecheck   # TypeScript
npm run test        # Vitest unit tests
npm run ci          # both (required gate)
```

Details: `AGENTS.md`.

## What’s in this version

- Catch list
- Add / edit / delete catches
- Photo upload
- **Free AI species ID** (Gemini → OpenRouter fallback)
- Species, size, notes
- **GPS → city/area**, map preview, **named fishing spots**
- Saved spots with nearby auto-match + picklist
- **Stats**: totals, personal bests, top species/spots/lures
- Gear fields (rod, reel, line, lure/bait, technique, depth)
- Data saved **locally** in the browser (AsyncStorage)

### Free AI setup

1. Copy `.env.example` to `.env`
2. Add at least one key:
   - **Gemini (tried first):** [Google AI Studio](https://aistudio.google.com/apikey)
   - **OpenRouter (fallback):** [OpenRouter keys](https://openrouter.ai/keys)
3. Restart the dev server: `npm run web`
4. Upload a fish photo → **Identify with AI** → confirm or edit species

You can use only Gemini, only OpenRouter, or both.

See `PLAN.md` for the full product plan and `CHANGELOG.md` for history.

## Project layout

```
App.tsx                 # Screen navigation + data wiring
src/types/              # Catch model
src/storage/            # Local persistence
src/screens/            # List + form
src/components/         # Shared UI
PLAN.md                 # Product plan
AGENTS.md               # AI assistant project rules
CHANGELOG.md            # What changed
```
