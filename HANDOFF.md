# FishTracker — session handoff (pick up here)

**Last updated:** 2026-08-02 (end of night)  
**Repo:** https://github.com/WCurtG/FishTracker  
**Local path:** `~/Desktop/WilliamsWorld/FishTracker`

---

## TL;DR — where we stopped

1. **App is working** (web) with catches, AI ID, GPS/spots/map, stats, Docker.
2. **`main` on GitHub is good** through Docker merge (PR #2).
3. **GitHub Actions CI is NOT live yet** — workflow file exists **locally only**, blocked by missing GitHub `workflow` OAuth scope.
4. Next session: **finish pushing CI**, then continue product features.

---

## What’s shipped on `main` (GitHub)

| Area | Status |
|------|--------|
| Catch log (photo, species, size, notes, gear) | Done |
| Free AI species ID (Gemini → OpenRouter fallback) | Done (needs `.env` keys) |
| GPS + city/area + map + named/saved spots | Done |
| Stats / personal bests | Done |
| Plan → implement → PR workflow docs | Done (`AGENTS.md`, `docs/plans/`) |
| Unit tests + `npm run ci` | Done (21 tests) |
| Docker (dev + prod nginx) | Done (merged PR #2) |

**Merged PRs**

- PR #1 — workflow docs / unit tests (merged)
- PR #2 — Dockerize (merged) → https://github.com/WCurtG/FishTracker/pull/2

**Product plan:** `PLAN.md`  
**Task plans:** `docs/plans/`  
**Changelog:** `CHANGELOG.md` (latest version notes **0.6.0** Docker)

---

## Blocked / unfinished: GitHub Actions CI

### Local (ready)

- Branch: **`chore/add-github-actions-ci`**
- Commit: `87e03d9` — *Add GitHub Actions CI for typecheck, tests, and Docker build*
- File: **`.github/workflows/ci.yml`**
  - Job `quality`: `npm ci` + `npm run ci` (typecheck + vitest)
  - Job `docker`: build production image (no push)
  - Also on `pull_request` / `push` to `main` + `workflow_dispatch`

### Remote (not yet)

- **`.github/workflows/ci.yml` is NOT on GitHub** (`main` has no workflows folder)
- CLI push fails with:  
  `refusing to allow an OAuth App to create or update workflow … without workflow scope`
- Current `gh` token scopes: **`gist`, `read:org`, `repo`** — missing **`workflow`**

### How to finish CI next session (pick one)

**Option A — Website (simplest)**  
1. Open: https://github.com/WCurtG/FishTracker/new/main?filename=.github/workflows/ci.yml  
2. Paste contents of local `.github/workflows/ci.yml`  
3. Commit to **`main`**  
4. Check: https://github.com/WCurtG/FishTracker/actions  

**Option B — CLI**  
```bash
export PATH="$HOME/.local/bin:$HOME/.local/node/bin:$PATH"
cd ~/Desktop/WilliamsWorld/FishTracker

gh auth refresh -h github.com -s workflow -s repo
# complete browser/device approval (must include workflow)

git checkout chore/add-github-actions-ci
git push -u origin HEAD
gh pr create --base main --title "chore: add GitHub Actions CI" --body "Adds CI for typecheck, tests, Docker build."
gh pr merge --merge --delete-branch

# confirm Actions
open https://github.com/WCurtG/FishTracker/actions
```

**Helper script (same idea):** `scripts/enable-ci-push.sh`  
(may need path/branch tweaks if used)

After CI is on `main`, optional: **Settings → Branches → protect `main`** → require PR + require CI checks.

---

## Local git state when we stopped

```
branch:  chore/add-github-actions-ci   (1 commit ahead of main: CI workflow only)
main:    matches origin/main @ 478fba6 (Docker merge)
```

Suggested start next time:

```bash
export PATH="$HOME/.local/bin:$HOME/.local/node/bin:$PATH"
cd ~/Desktop/WilliamsWorld/FishTracker
git checkout main && git pull
# then finish CI (options above), OR stay on chore/add-github-actions-ci and push
```

---

## How to run the app

### Host Node

```bash
export PATH="$HOME/.local/node/bin:$PATH"
cd ~/Desktop/WilliamsWorld/FishTracker
npm install
npm run web          # usually http://localhost:8081
npm run ci           # typecheck + unit tests
```

### Docker

```bash
cd ~/Desktop/WilliamsWorld/FishTracker
docker compose up dev                          # http://localhost:8081
# or prod-like:
docker build -t fishtracker:local .
docker run --rm -p 8080:80 fishtracker:local   # http://localhost:8080
```

### AI keys (optional)

```bash
cp -n .env.example .env
# set EXPO_PUBLIC_OPENROUTER_API_KEY and/or EXPO_PUBLIC_GEMINI_API_KEY
# restart web/docker after editing .env
```

**Never commit `.env`.**

---

## Development workflow (remember)

From `AGENTS.md`:

1. Write plan → `docs/plans/YYYY-MM-DD-title.md`  
2. Branch + implement  
3. Open PR to `main`  
4. Merge only if CI green (once Actions is live; until then run `npm run ci` + `docker build` locally)  
5. Update `CHANGELOG.md`  

Template: `docs/plans/_TEMPLATE.md`

---

## Suggested next product work (after CI)

From earlier roadmap / `PLAN.md` / changelog “Planned”:

1. Search & filters on catch list  
2. Trip / outing grouping  
3. Map of all catches  
4. Export (CSV / PDF)  
5. Longer-term: cloud sync, store apps  

Also remaining manual checks from Docker plan (optional polish):

- Dev compose: log a catch, hot reload  
- Prod image: AI ID with build-args; GPS/map in browser  

---

## Environment notes

| Tool | Location / note |
|------|------------------|
| Node | `~/.local/node` — put on PATH: `export PATH="$HOME/.local/node/bin:$PATH"` |
| GitHub CLI | `~/.local/bin/gh` — logged in as **WCurtG** |
| Docker Desktop | Installed and used successfully for prod image smoke test |
| Expo | SDK 57, web-first |

---

## Files to open first next session

1. **This file** — `HANDOFF.md`  
2. `AGENTS.md` — rules + workflow  
3. `.github/workflows/ci.yml` — finish pushing  
4. `PLAN.md` / `docs/plans/` — next feature plan  

---

## Done for tonight

- Session paused intentionally.  
- No need to leave servers running; stop Expo/Docker if still open:  
  - Ctrl+C in terminals, or `docker compose down`  
- Resume by finishing **CI push**, then pick the next feature plan.

**Good night.**
