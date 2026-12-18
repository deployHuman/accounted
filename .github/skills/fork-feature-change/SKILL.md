---
name: "fork-feature-change"
description: "Start an upstream-shaped change in a worktree, validate it on the fork's CI, and prepare the later upstream PR"
---

# Make a change in the fork

1. Sync first (`fork-upstream-sync`, read-only part).
2. Create a worktree from upstream:
   `git worktree add ../Accounted-Booking-worktrees/<branch> -b <fix|feat>/<slug> upstream/main`.
   Work only in that worktree. Check `git rev-parse --show-toplevel` before
   any git command.
3. Implement following `CLAUDE.md`: hard rules, one definition per rule
   (`scripts/checks/one-definition/`), both locales in `src/messages/`, new
   migrations only (later timestamp than the newest upstream one, grants by
   name), no em or en dashes, no fork-only files.
4. Anticipate CI contracts: new routes in
   `src/lib/operations/session-route-parity.ts` (and
   `src/lib/modules/package-doors.ts` for module routes); new tables in
   `src/lib/reports/full-archive-export.ts`; RLS/trigger/RPC changes need a
   `*.pg.test.ts`.
5. Local validation: `git diff --check`, reading the diff, and focused tests
   only through `safe-local-checks`. Do not run lint over the repo, builds,
   `check:types` or full suites locally.
6. Show the diff and summary; with approval push and open a draft PR against
   the **fork's** `main`:
   `gh pr create -R deployHuman/accounted --base main --head <branch> --draft`.
7. Follow CI with a bounded listener or a background agent, not a polling
   loop. Diagnose with `gh run view <id> -R deployHuman/accounted --log-failed`.
   Fix, show the diff, push only with approval.
8. Record the branch, PR and head in `docs/deployhuman/status.md` on
   `deployhuman/main`.
9. Upstream PR (later, approval-gated): rebase on current `upstream/main`,
   confirm no fork-only files (`git diff --name-only upstream/main...HEAD`),
   follow `.github/CONTRIBUTING.md` including AI-assistance disclosure, then
   `gh pr create -R erp-mafia/accounted --head deployHuman:<branch> --base main`.
