# Fork workflows

All commands run from the workstation checkout unless noted. Pushes, PRs,
image builds and deploys are approval-gated: get the user's explicit go-ahead
for each one.

## 1. Sync with upstream

```bash
git fetch upstream && git fetch origin
# The fork mirror is a pure fast-forward branch, not named main (upstream's
# push-to-main workflows would otherwise run in the fork).
git push origin upstream/main:refs/heads/upstream-mirror      # approval-gated
# Bring the fork home branch forward.
git switch deployhuman/main && git merge --ff-only upstream/main || git merge upstream/main
```

`deployhuman/main` only adds new files, so upstream merges should not conflict.
If one does, the fork-only file is wrong: move it under a fork-only path.

To see how far production is behind upstream, compare the deployed
`repo_version` in SmartBomhus `inventory/services.yml` (`booking`) with
`upstream/main`:

```bash
git log --oneline <deployed-sha>..upstream/main | wc -l
git diff --name-only <deployed-sha> upstream/main -- supabase/migrations
```

### Keep a running fork feature current

While production runs a fork feature branch that upstream has not taken
(for example `fix/booking-external-email-intake`), bring upstream in by
**merging**, not rebasing, so the fork PR and the deployed SHA stay in history
and nothing is force-pushed:

```bash
cd ../Accounted-Booking-worktrees/<feature-branch>
git fetch upstream
git merge upstream/main                       # resolve conflicts here, once
git switch booking/<slug>-candidate && git merge <feature-branch>
git diff --name-only <deployed-sha> HEAD -- supabase/migrations   # what the deploy will apply
```

Then continue with section 3 (fork CI), 4 (candidate image) and 5 (deploy).
When upstream lands a fix that overlaps the feature (for example its own
handling of an unconfigured inbound domain), take upstream's version in the
merge and keep only what the feature still adds. Once upstream ships the whole
feature, return production to an upstream pin and re-enable the auto-updater.

## 2. Start a change

```bash
git worktree add ../Accounted-Booking-worktrees/<branch> -b <fix|feat>/<slug> upstream/main
```

- Follow `CLAUDE.md` (hard rules, definition of done, no em or en dashes).
- Keep the diff to the change. No fork-only files on this branch.
- New migrations get a timestamp later than the newest one on `upstream/main`.
- Local checks: only focused files, see
  [`safe-vitest.sh`](../../scripts/deployhuman/safe-vitest.sh). Static checks
  (`git diff --check`, reading the code) are always fine.

## 3. Run CI on the fork

Push the branch and open a PR **against the fork's `upstream-mirror`** (not upstream):

```bash
git push -u origin <branch>                                   # approval-gated
gh pr create -R deployHuman/accounted --base upstream-mirror --head <branch> --draft   # approval-gated
gh pr checks <n> -R deployHuman/accounted
```

CI (`.github/workflows/ci.yml`) runs lint, type ratchet, guards, the sharded
Vitest suite, pg-real tests and a zero-extension build. Investigate failures
from the logs (`gh run view <id> --log-failed`) rather than reproducing heavy
jobs locally.

Known CI contracts that new routes/tables trip:

- New API route: classify it in `src/lib/operations/session-route-parity.ts`
  and, if it belongs to a module, in `src/lib/modules/package-doors.ts`.
- New table: include or explicitly exclude it in
  `src/lib/reports/full-archive-export.ts`.
- New public table: grant it by name in the migration (`check:guards`).

If Actions on the fork show zero workflows or `404` for a workflow, re-apply the
Actions policy (`gh api -X PUT repos/deployHuman/accounted/actions/permissions
-F enabled=true -f allowed_actions=all`), then close and reopen the PR.

## 4. Build a candidate image

A candidate branch is the feature commit(s) plus the fork packaging commit that
rewrites `.github/workflows/docker-publish.yml` to publish to
`ghcr.io/deployhuman/gnubok`, manual dispatch only, restricted to the
candidate branch.

```bash
git switch -c booking/<slug>-candidate <feature-branch>
git cherry-pick <packaging-commit>     # from the previous candidate branch
# If the branch name changes, update the github.ref guard in docker-publish.yml.
git push -u origin booking/<slug>-candidate                    # approval-gated
gh workflow run docker-publish.yml -R deployHuman/accounted --ref booking/<slug>-candidate
```

The workflow builds amd64 and arm64 natively, boot-smoke-tests both, merges a
manifest list tagged with the 7-char SHA (never `latest`), signs it with
keyless Cosign and runs a report-only Trivy scan.

Verify before anything is deployed:

```bash
TAG=<7-char sha>
docker buildx imagetools inspect ghcr.io/deployhuman/gnubok:$TAG   # index digest
docker buildx imagetools inspect ghcr.io/deployhuman/gnubok:$TAG \
  --format '{{ json .Image }}' | grep -o '"org.opencontainers.image.revision":"[^"]*"'
cosign verify ghcr.io/deployhuman/gnubok@<index-digest> \
  --certificate-identity "https://github.com/deployHuman/accounted/.github/workflows/docker-publish.yml@refs/heads/booking/<slug>-candidate" \
  --certificate-oidc-issuer https://token.actions.githubusercontent.com
```

The revision label must equal the full candidate commit SHA.

## 5. Deploy to production

Production is deployed only from the private SmartBomhus repo through Ansible.
Never `docker compose pull` or edit files on the host as the deploy path. The
procedure, with the concrete files, is in the local digest
(`.deployhuman/production.local.md`) and the `booking-prod-deploy` skill.
In short:

1. Fresh, verified database backup; check pending migrations against the live
   ledger.
2. Rehearse the pending migrations on a restored copy of the production
   database, then verify both the candidate image and the rollback image
   against the migrated schema.
3. Pause the upstream auto-updater so it cannot overwrite a fork pin.
4. In SmartBomhus, move the coordinated pin together: source repo + full SHA,
   image repository + 7-char tag + index digest, migration source image.
5. Deploy through the Booking playbook (migrations apply before the app is
   recreated), then verify running digest, migration ledger and health.

Rollback: re-pin the previous image whose code matches the migrated schema.
Migrations are not reverted; never roll the app back to an image older than the
schema without checking compatibility first.

## 6. Propose upstream

When the feature has run in production:

1. Rebase the feature branch on the latest `upstream/main` (it must not contain
   fork-only files).
2. Open an issue upstream first if the change needs a decision (the project
   documents decisions and prefers discussion before large PRs).
3. Open the PR from `deployHuman:<branch>` to `erp-mafia/accounted:main`,
   following `.github/CONTRIBUTING.md`, including the AI-assistance disclosure.
   Approval-gated.
