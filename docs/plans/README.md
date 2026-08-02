# Feature plans

Every non-trivial change starts as a **plan markdown file** in this folder.

## Naming

```
docs/plans/YYYY-MM-DD-short-kebab-title.md
```

Examples:

- `docs/plans/2026-08-01-workflow-and-ci.md`
- `docs/plans/2026-08-02-dockerize-fishtracker.md`
- `docs/plans/2026-08-05-trip-grouping.md`

## Lifecycle

1. **Draft** — write the plan (problem, scope, approach, test plan, CI impact)
2. **Implement** — work only against that plan’s scope; link the plan path in the PR
3. **Done** — check off acceptance criteria in the plan; open PR; CI must pass before merge

## Template

Copy `docs/plans/_TEMPLATE.md` when starting a new task.
