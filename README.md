# FishTracker

Log the fish you catch: photo, species, weight, length, location, notes, and gear.

**Right now:** runs in a **web browser** on your computer.  
**Later:** same Expo project can ship as iOS and Android apps.

## Quick start (Node on the host)

```bash
# If Node was installed for this project under ~/.local/node:
export PATH="$HOME/.local/node/bin:$PATH"

cd Desktop/WilliamsWorld/FishTracker
npm install
npm run web
```

Then open the URL Expo prints (usually `http://localhost:8081`).

## Quick start (Docker)

Requires [Docker Desktop](https://www.docker.com/products/docker-desktop/) (or Docker Engine + Compose).

### Development (hot reload)

```bash
cd ~/Desktop/WilliamsWorld/FishTracker
cp -n .env.example .env   # optional: add AI keys
docker compose up dev
```

Open **http://localhost:8081**

Source is bind-mounted; edit files on the host and Metro will reload.

### Production-like image (static export + nginx)

```bash
# Build (optional build-args for public AI keys)
docker build -t fishtracker:local .

# Or with keys from your environment:
# docker build -t fishtracker:local \
#   --build-arg EXPO_PUBLIC_OPENROUTER_API_KEY="$EXPO_PUBLIC_OPENROUTER_API_KEY" .

docker run --rm -p 8080:80 fishtracker:local
```

Open **http://localhost:8080**

Compose shortcut:

```bash
docker compose --profile prod up web-prod --build
```

**Notes**

- Catch data still lives in the **browser** (AsyncStorage), not in the container.
- `EXPO_PUBLIC_*` values are embedded in the web bundle (same as non-Docker). Do not treat them as private server secrets.
- Never commit `.env`.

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
src/                    # App source
Dockerfile              # Production multi-stage (export → nginx)
Dockerfile.dev          # Dev Expo web server
docker-compose.yml      # dev + prod profile
nginx/default.conf      # Static hosting config
docs/plans/             # Per-task implementation plans
PLAN.md                 # Product plan
AGENTS.md               # AI assistant project rules
CHANGELOG.md            # What changed
```
