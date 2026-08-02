# Plan: Development workflow + dynamic CI

- **Date:** 2026-08-01
- **Status:** done
- **Branch:** `chore/workflow-and-ci`
- **Author:** Grok + Curt

## Problem

We need a repeatable way to build FishTracker:

1. Write a plan in markdown  
2. Implement against that plan  
3. Open a PR  
4. Merge only if CI passes  

CI must start useful today and grow as features land (not a one-off static checklist).

## Scope

### In

- Document plan → implement → PR → CI → merge in `AGENTS.md`
- Plan folder + template under `docs/plans/`
- GitHub Actions CI on PRs and `main`
- Baseline automated checks: TypeScript + unit tests for pure logic
- npm scripts: `typecheck`, `test`, `ci`
- Rules for extending CI when new code lands

### Out

- E2E browser tests (later)
- Branch protection UI settings (manual on GitHub; document them)
- Native iOS/Android CI builds (later)

## Approach

1. `docs/plans/` with template and this plan file  
2. Vitest for unit tests on pure modules (`geo`, `stats`, `format`, `prompt`, location normalize)  
3. `.github/workflows/ci.yml` runs `npm ci` + `npm run ci`  
4. Rewrite `AGENTS.md` workflow section so assistants always follow it  

## Acceptance criteria

- [x] Plan template and README exist
- [x] `npm run ci` passes locally
- [x] GitHub Actions workflow present
- [x] `AGENTS.md` describes plan → PR → CI → merge
- [x] Unit tests cover core pure logic
- [x] CHANGELOG updated
- [x] PR opened against `main`

## Test plan

- [x] Unit: `distanceMeters`, `buildLocationLabel`
- [x] Unit: `computeStats` totals and PBs
- [x] Unit: `formatLocation` / date helpers
- [x] Unit: `parseFishIdJson`
- [x] Unit: `normalizeLocation`
- [x] Typecheck via `tsc --noEmit`

## CI impact

- [x] New CI workflow + test suite (bootstrap)

## Changelog

- [x] Note workflow + CI under new version

## PR checklist

- [x] Plan path linked in PR description
- [x] Acceptance criteria checked off
- [ ] CI green on the PR
- [ ] Ready to merge to `main`
