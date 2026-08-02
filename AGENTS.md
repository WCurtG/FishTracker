# FishTracker — Project Rules (AGENTS.md)

This file is the project memory for AI assistants (Grok, Claude via `CLAUDE.md`, etc.).

Also see:

| File | Purpose |
|------|---------|
| `PLAN.md` | Long-range product vision |
| `docs/plans/` | **Per-task** implementation plans (required workflow) |
| `CHANGELOG.md` | What shipped |
| `.github/workflows/ci.yml` | CI gates on PRs |

---

## Development workflow (required)

Every non-trivial change follows this loop. Do **not** implement large features straight onto `main`.

```
1. Plan (markdown)  →  2. Branch + implement  →  3. PR  →  4. CI green  →  5. Merge to main
```

### 1. Create a plan markdown file

- Path: `docs/plans/YYYY-MM-DD-short-kebab-title.md`
- Start from: `docs/plans/_TEMPLATE.md`
- Include: problem, scope (in/out), approach, acceptance criteria, **test plan**, **CI impact**
- Set status to `draft`, then `in-progress` when coding starts
- Product-level ideas stay in `PLAN.md`; **task execution plans** live under `docs/plans/`

### 2. Implement against the plan

- Create a branch: `feat/…`, `fix/…`, `chore/…` (not long-lived work on `main`)
- Scope creep: update the plan first, or open a **new** plan + PR
- Reference the plan path in commits/PR body, e.g.  
  `Implements docs/plans/2026-08-01-workflow-and-ci.md`
- Update `CHANGELOG.md` in the same work
- Keep pure logic testable under `src/**` with `*.test.ts` where practical

### 3. Open a pull request

When the plan’s acceptance criteria are met:

```bash
git push -u origin HEAD
gh pr create --base main --title "…" --body "…"
```

PR body **must** include:

- Link to the plan file (`docs/plans/…`)
- Summary of what changed
- Test notes (what `npm run ci` covers + any manual checks)
- CI impact (new tests / new jobs / none)

### 4. CI must pass before merge

- GitHub Actions workflow: `.github/workflows/ci.yml`
- Local equivalent: `npm run ci`
- **Do not merge** if CI is red
- Prefer “Squash and merge” or normal merge only after green checks

### 5. After merge

- Mark the plan status `done` and check off PR checklist items (can be a tiny follow-up commit on the branch before merge, or note in the PR)
- Pull `main` locally before starting the next plan

### Trivial exceptions

Skip a full plan only for tiny fixes (typo, one-line comment) that still go through a PR if they touch production code. Prefer a short plan when in doubt.

---

## CI policy (dynamic)

CI is a **living** gate. It must grow with the app.

### Current baseline (`npm run ci`)

| Check | Command | Purpose |
|-------|---------|---------|
| TypeScript | `npm run typecheck` | No type errors (`tsc --noEmit`) |
| Unit tests | `npm run test` | Pure logic via Vitest (`src/**/*.test.ts`) |
| Secret guard | CI workflow step | Fail if `.env` is tracked |
| Docker image (when workflow present) | `docker build -t fishtracker:ci .` | Dockerfile still builds |

### When you add a feature, also update CI

In the plan’s **CI impact** section, choose one and do it:

| Change type | CI duty |
|-------------|---------|
| New pure util / stats / parsers | Add/extend `src/**/*.test.ts` |
| New storage rules / validation | Unit tests for normalize/validate helpers |
| New npm script needed for quality | Add script + call it from `npm run ci` and document in this table |
| Dockerfile / nginx / compose changes | Ensure `docker build` job still passes |
| New critical user flow (later) | Add job or step (e.g. lint, web export, e2e) and document here |
| Dependencies | Ensure `npm ci` still works on Node 22 |

**Rule for agents:** unfinished work is not “done” if it introduces logic with **no** tests and the plan’s test checklist is empty. Prefer tests over manual-only verification for domain logic.

### Future CI steps (add when relevant)

- ESLint when a config is introduced  
- `npx expo export --platform web` smoke build  
- Maestro / Playwright e2e for catch form  
- Native build checks for store releases  

Do not add empty jobs. Add a job when the project can fail it meaningfully.

---

## Product

- **Name:** FishTracker  
- **Goal:** Log fish catches with photo, species, size, location, notes, and gear  
- **Current target:** Local **web browser** (Expo)  
- **Future:** Google Play + Apple App Store (same Expo project)  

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
| Unit tests | Vitest |
| CI | GitHub Actions → `npm run ci` |

Expo SDK 57 docs: https://docs.expo.dev/versions/v57.0.0/

## AI species ID

- Code: `src/ai/` (`identifyFish.ts` = Gemini → OpenRouter)
- Env (see `.env.example`):  
  `EXPO_PUBLIC_GEMINI_API_KEY`, `EXPO_PUBLIC_OPENROUTER_API_KEY`  
  optional: `EXPO_PUBLIC_GEMINI_MODEL`, `EXPO_PUBLIC_OPENROUTER_MODEL`
- **Never** commit real `.env` keys  
- User must **confirm** species; AI fields are suggestions only  
- Restart Expo after changing `.env`

## Commands

```bash
export PATH="$HOME/.local/node/bin:$PATH"   # if Node lives under ~/.local/node

npm install
npm run web          # browser app (host Node)
npm run typecheck    # tsc --noEmit
npm run test         # vitest
npm run ci           # typecheck + test (same as GitHub Actions quality job)
npm run export:web   # static web export → dist/
npm start            # Expo all platforms

# Docker
docker compose up dev                              # dev with hot reload → :8081
docker compose --profile prod up web-prod --build  # nginx prod image → :8080
docker build -t fishtracker:local .                # production image only
```

## Docker

- Plan: `docs/plans/2026-08-02-dockerize-fishtracker.md`
- **Dev:** `Dockerfile.dev` + compose service `dev` (bind-mount source, port 8081)
- **Prod:** `Dockerfile` multi-stage (`expo export --platform web` → `dist` → nginx :80)
- Do not copy `.env` into images; use compose `env_file` or build-args for `EXPO_PUBLIC_*`
- Browser storage is client-side; containers do not persist catch data

## Coding conventions

- TypeScript strict; domain types in `src/types/`
- UI in `src/screens/` and `src/components/`
- Catches: `src/storage/catches.ts` only  
- Spots: `src/storage/spots.ts` (`SPOT_MATCH_RADIUS_METERS` ≈ 150 m)
- Reverse geocode: OSM-first (`src/location/reverseGeocode.ts`)
- Map preview: OpenStreetMap embed (`src/components/MapPreview.tsx`)
- Prefer pure functions for domain logic so Vitest can cover them
- Simple navigation in `App.tsx` until Expo Router is justified
- No backend until local web MVP is solid

## Do not

- Commit secrets or API keys  
- Merge to `main` with failing CI  
- Skip the plan file for multi-step features  
- Rewrite the stack without updating `PLAN.md` + this file  
- Block web usability for mobile-only APIs (guard with `Platform`)

## Changelog duty

On every user-facing or architectural change, update `CHANGELOG.md` in the same PR.
