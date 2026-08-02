# Plan: Dockerize FishTracker

- **Date:** 2026-08-02
- **Status:** done
- **Branch:** `chore/dockerize` (create from latest `main` after CI workflow PR merges, or from current main + cherry-pick if needed)
- **Author:** Grok + Curt

## Problem

FishTracker runs today via local Node/Expo (`npm run web`). We want a **Docker-based** workflow so that:

1. Anyone can run the app with Docker only (no local Node install required)
2. Builds are **repeatable** across machines
3. We have a clear path to **dev** (hot reload) and **production-like** (static web serve) images
4. Future deploy targets (VPS, cloud, NAS) can use the same container artifacts

This matches the repo workflow: plan → implement → PR → CI → merge.

## Context (current app)

| Fact | Implication for Docker |
|------|-------------------------|
| Expo SDK 57 + React Native Web | Image is a **web** app, not a native mobile container |
| Browser-first | Container serves HTTP; phone/desktop browser connects |
| Data in `AsyncStorage` (browser) | No database container needed for MVP; data stays in the client |
| AI keys via `EXPO_PUBLIC_*` | Keys must be injected carefully (see Security) |
| `npm run ci` = typecheck + vitest | CI can also build the image later |

## Goals

1. **Dev:** `docker compose up` → app at `http://localhost:8081` with live reload when source changes  
2. **Prod-like:** multi-stage image builds a static web export and serves it with nginx on port 80  
3. **Docs:** README section for Docker quick start  
4. **CI (dynamic):** optional job or follow-up to `docker build` so broken Dockerfiles fail PRs  

## Scope

### In

- `Dockerfile` (production multi-stage: build → nginx)
- `Dockerfile.dev` (or compose target) for development
- `docker-compose.yml` with at least:
  - `web` / `app` service for **dev**
  - optional `web-prod` profile for production image
- `.dockerignore` (exclude `node_modules`, `.git`, `.env`, etc.)
- `nginx.conf` for SPA-friendly static hosting (history fallback if needed)
- npm scripts helpers if useful (`export:web`)
- README + `AGENTS.md` notes for Docker
- Plan-driven PR after implementation
- Document how API keys work with Docker

### Out (this PR)

- Kubernetes / swarm / cloud deploy configs
- Native iOS/Android builds inside Docker
- Backend, Postgres, Redis (not in architecture yet)
- HTTPS termination (leave to reverse proxy later)
- Baking real secrets into images
- Full E2E tests inside Docker (later)

## Approach

### Architecture

```
┌─────────────────────────────────────────────────────────┐
│  docker compose (dev)                                   │
│  ┌───────────────────────────────────────────────────┐  │
│  │ Node + Expo Metro                                 │  │
│  │ volume: ./ → /app                                 │  │
│  │ port 8081 → browser                               │  │
│  │ env: EXPO_PUBLIC_* from .env (not committed)      │  │
│  └───────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────┐
│  production image (multi-stage)                         │
│  stage 1: node — npm ci, expo export --platform web     │
│  stage 2: nginx:alpine — copy dist, serve :80           │
└─────────────────────────────────────────────────────────┘
```

### 1. `.dockerignore`

Exclude to keep builds fast and safe:

- `node_modules`, `.git`, `.expo`, `dist`, `web-build`
- `.env`, `.env.*` (except allow nothing secret)
- `*.md` optional (keep if needed for nothing in build)
- coverage, logs, OS junk

### 2. Development container

**Option A (recommended):** `docker-compose.yml` service `dev`

```yaml
# conceptual
services:
  dev:
    build:
      context: .
      dockerfile: Dockerfile.dev
    ports:
      - "8081:8081"
    volumes:
      - .:/app
      - /app/node_modules   # anonymous volume so host node_modules don't clash
    env_file:
      - .env                 # optional; create from .env.example
    environment:
      - EXPO_DEVTOOLS_LISTEN_ADDRESS=0.0.0.0
    command: npx expo start --web --host 0.0.0.0 --port 8081
```

**Dockerfile.dev** sketch:

- Base: `node:22-bookworm-slim` (match CI Node 22)
- Workdir `/app`
- Copy `package*.json`, `npm ci`
- Expose 8081
- Default CMD expo web host 0.0.0.0

Notes:

- Expo must bind `0.0.0.0` or the port is unreachable from the host  
- First start may be slow (Metro bundling)  
- Hot reload via bind mount  

### 3. Production multi-stage Dockerfile

**Stage `build`:**

```dockerfile
FROM node:22-bookworm-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
# Optional build-args for public keys (prefer runtime injection later)
ARG EXPO_PUBLIC_GEMINI_API_KEY=
ARG EXPO_PUBLIC_OPENROUTER_API_KEY=
ENV EXPO_PUBLIC_GEMINI_API_KEY=$EXPO_PUBLIC_GEMINI_API_KEY
ENV EXPO_PUBLIC_OPENROUTER_API_KEY=$EXPO_PUBLIC_OPENROUTER_API_KEY
RUN npx expo export --platform web
```

Confirm export output directory for Expo 57 (typically `dist` when using Metro web export). Verify during implementation and pin paths in nginx COPY.

**Stage `runtime`:**

```dockerfile
FROM nginx:1.27-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
```

**nginx.conf:**

- `try_files $uri $uri/ /index.html` for client routing if we add paths later  
- gzip static assets  
- long cache for hashed assets if Expo emits them  
- no directory listing  

### 4. Compose profiles

| Service / profile | Purpose | Command |
|-------------------|---------|---------|
| default `dev` | Day-to-day coding | `docker compose up dev` |
| profile `prod` | Smoke-test production image | `docker compose --profile prod up web-prod --build` |

### 5. API keys & security

| Mode | How keys work |
|------|----------------|
| **Dev compose** | Mount/use local `.env` (`EXPO_PUBLIC_*`). Never commit `.env`. |
| **Prod build** | Pass as `--build-arg` only if required for static bundle. **Document that keys end up in the JS bundle** (they are public by design with `EXPO_PUBLIC_`). |
| **Better long-term** | Move AI calls behind a tiny backend (not this plan) so secrets stay server-side. |

Image hygiene:

- No `.env` in image layers  
- Non-root nginx user if easy with alpine image defaults  
- Pin base image digests optional later  

### 6. npm scripts (host convenience)

```json
"export:web": "expo export --platform web",
"docker:dev": "docker compose up dev",
"docker:prod": "docker compose --profile prod up web-prod --build"
```

### 7. Documentation

Update:

- `README.md` — Docker Quick Start (dev + prod)  
- `AGENTS.md` — Docker commands + “prefer docker for consistent env” note  
- `.env.example` — note that compose reads the same vars  

### 8. Implementation order

1. `.dockerignore`  
2. Verify `npx expo export --platform web` works on host; note output dir  
3. `Dockerfile` (prod) + `nginx.conf`  
4. `Dockerfile.dev` + `docker-compose.yml`  
5. Scripts + README/AGENTS  
6. Manual smoke: compose dev + prod build  
7. CI impact (see below)  
8. PR against `main`  

## File checklist (expected)

```
.dockerignore
Dockerfile                 # multi-stage prod
Dockerfile.dev             # optional separate; or multi-target Dockerfile
docker-compose.yml
nginx/default.conf         # or nginx.conf at root
docs/plans/2026-08-02-dockerize-fishtracker.md  # this file
README.md                  # updated
AGENTS.md                  # updated
package.json               # export:web + docker scripts
```

## Acceptance criteria

- [x] `docker compose up dev` (or documented equivalent) serves the app on localhost without host Node  
- [x] Production image builds: `docker build -t fishtracker:local .`  
- [x] Production container serves the exported web app on port 80 (mapped e.g. 8080:80) — smoke HTTP 200  
- [x] `.dockerignore` prevents `.env` and `node_modules` from context  
- [x] README documents both modes  
- [x] `AGENTS.md` mentions Docker workflow  
- [x] No secrets committed  
- [x] Existing `npm run ci` still passes on host (and in CI if available)  
- [x] CHANGELOG entry under new version or Unreleased  

## Test plan

### Automated

- [x] Keep `npm run typecheck` + `npm run test` green  
- [x] Optional CI job: `docker build` via Buildx in `.github/workflows/ci.yml`  
- [x] Optional: `docker run` health check curl against nginx `/` returns 200  

### Manual

- [ ] Dev: open UI, log a catch, confirm AsyncStorage still works in browser  
- [ ] Dev: change a string in UI, hot reload updates  
- [ ] Prod: AI identify works only if build-args/env provided; without keys, manual species still works  
- [ ] Prod: map / GPS still function in browser (permissions are browser-side)  

## CI impact

| Item | Action |
|------|--------|
| Unit tests | No change required |
| Typecheck | No change required |
| **New (recommended)** | Added parallel `docker` job in CI workflow |
| Dynamic CI rule | Documented in AGENTS.md CI table |

If GitHub Actions workflow is not yet on `main`, implement Docker first and add the docker build job in the same PR as the workflow file lands, or a tiny follow-up PR.

Proposed CI addition (sketch):

```yaml
docker:
  runs-on: ubuntu-latest
  steps:
    - uses: actions/checkout@v4
    - uses: docker/setup-buildx-action@v3
    - run: docker build -t fishtracker:ci .
```

## Risks & mitigations

| Risk | Mitigation |
|------|------------|
| Expo export path/layout differs by SDK | Verify on implement; pin `dist` or correct folder in Dockerfile |
| Metro HMR flaky in Docker on Mac | Document restart; ensure `CHOKIDAR_USEPOLLING=1` if needed on some setups |
| Large image | Multi-stage; alpine nginx; slim node build stage |
| `EXPO_PUBLIC_*` baked into static JS | Document clearly; never treat as private secrets |
| CI without workflow scope still blocked | Docker plan independent; CI job waits until Actions file is pushable |

## Non-goals / future plans (link from PLAN.md later)

- Backend container for private AI proxy  
- Postgres for multi-device sync  
- Traefik/Caddy for HTTPS  
- Mobile EAS builds (not Docker)  

## Changelog

- [ ] Add under Unreleased or `0.6.0`: Docker dev + prod packaging  

## PR checklist

- [ ] Plan path linked: `docs/plans/2026-08-02-dockerize-fishtracker.md`  
- [ ] Acceptance criteria checked off  
- [ ] CI green (unit + optional docker build)  
- [ ] Ready to merge to `main`  

## Decision needed before implement (optional)

1. **Default compose service:** dev-only vs both profiles (recommend both, default dev)  
2. **Prod port mapping:** `8080:80` vs `80:80` (recommend `8080:80` for local smoke)  
3. **Add docker build to CI in the same PR?** (recommend **yes** once Actions is live)

---

## Summary for humans

We will Dockerize FishTracker as a **web** app:

- **Dev container** = Expo web with bind mounts  
- **Prod image** = `expo export` + **nginx**  
- No DB container yet (browser storage)  
- Keys via env/build-args with clear security notes  
- Follow plan → branch → PR → CI  

**Next step after plan approval:** set status to `in-progress`, create branch `chore/dockerize`, implement the file checklist, run smoke tests, open PR.
