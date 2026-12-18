---
name: "fork-upstream-sync"
description: "Bring the fork's main and deployhuman/main up to upstream/main and measure how far production lags upstream"
---

# Sync the fork with upstream

Read-only steps are safe; every push needs explicit approval.

1. Fetch: `git fetch upstream && git fetch origin`.
2. Report state:
   - `git rev-list --left-right --count origin/main...upstream/main`
     (left must be 0: fork `main` is a pure mirror; if not, stop and report).
   - `git log --oneline origin/main..upstream/main`
   - `git diff --name-only origin/main upstream/main -- supabase/migrations`
3. Production lag: read `booking.repo_version` from
   `/run/media/gtx/BigD/Utveckling/SmartBomhus/inventory/services.yml` and run
   `git log --oneline <sha>..upstream/main | wc -l` plus the migration diff
   for `<sha>..upstream/main`. Note new migrations that are not purely additive
   (concurrent indexes, changed RPC signatures, drops): they constrain rollback.
4. With approval, fast-forward the mirror:
   `git push origin upstream/main:refs/heads/main`.
5. Update the home branch: `git switch deployhuman/main`, then
   `git merge --ff-only upstream/main` or `git merge upstream/main`. A conflict
   means a fork-only file sits on an upstream path; move it. With approval,
   `git push origin deployhuman/main`.
6. Open feature branches and candidate branches are not rebased automatically.
   Rebase a feature branch only when asked or before an upstream PR, and say so
   if it has an open PR.
7. Update `docs/deployhuman/status.md` if the lag changes a planned rollout.
