#!/usr/bin/env bash
# One-shot: grant workflow scope, push CI workflow, show PR status.
set -euo pipefail

export PATH="${HOME}/.local/bin:${HOME}/.local/node/bin:${PATH}"
cd "$(dirname "$0")/.."

echo "==> Refreshing GitHub auth with workflow + repo scopes"
echo "    A browser window / device code will appear — approve as WCurtG."
gh auth refresh -h github.com -s workflow -s repo

echo "==> Current scopes:"
gh auth status

echo "==> Pushing branch (includes .github/workflows/ci.yml)"
git push -u origin HEAD

echo "==> PR status:"
gh pr view 1 --json url,statusCheckRollup,state --jq '{url, state, checks: .statusCheckRollup}'

echo ""
echo "Done. Open the PR and wait for the CI check to go green:"
echo "  https://github.com/WCurtG/FishTracker/pull/1"
