---
name: "booking-prod-deploy"
description: "Gated rollout of a fork candidate image to the self-hosted Booking instance through SmartBomhus, with migration rehearsal and rollback"
---

# Deploy a candidate to Booking production

Concrete hosts, files and commands are in `.deployhuman/production.local.md`
(git-excluded) and the private SmartBomhus repo. Never write them into tracked
files here. Every step that changes production needs explicit approval.

## Gates (all before cutover)

1. **Candidate verified** with `fork-candidate-image` (index digest, revision,
   Cosign identity, scan).
2. **Live state read-only**: app health 200, container status, host memory,
   current pin (source SHA, image tag, digest) and the migration ledger.
3. **Pending migrations**: diff `supabase/migrations` between the live ledger
   and the candidate SHA. List each one and flag non-additive ones.
4. **Backup**: a fresh database dump that has been test-restored.
5. **Rehearsal**: restore that dump into an isolated database, apply the
   pending migrations exactly as the deploy role does, check for failures and
   invalid indexes, then boot the candidate and the rollback image against
   that schema.
6. **Rollback image**: an image whose code matches the migrated schema without
   the feature (normally the upstream image for the candidate's base commit).
   Never roll back to an image older than the schema unless the rehearsal
   proved it compatible.
7. **Auto-update paused**: SmartBomhus runs an upstream auto-updater that would
   overwrite a fork pin. Stop and disable its timer (not just the inventory
   flag) and take the deployment lock.

## Cutover (SmartBomhus, approval-gated)

1. In SmartBomhus, move the Booking pin as one commit: source repository and
   full SHA, image repository, 7-char tag and index digest, and the migration
   source image. Keep the deploy map consistent (`inventory/repos.yml`).
2. Run the repo's validation, then the Booking playbook in `--check`, then for
   real. Migrations apply before the app container is recreated.
3. Verify: running image digest equals the pin, the migration ledger contains
   every candidate migration, ingress health 200, app logs clean.
4. Functional check with the user: Inställningar › Vägar in and Inkorg, then a
   test attachment through the existing mailbox poller lands in
   Dokumentinkorg. Do not book anything and do not print mailbox addresses.
5. Record the deployment in SmartBomhus (`docs/services/booking/`) and in
   `docs/deployhuman/status.md` here.

## Rollback

Re-pin the rollback image (tag + index digest) in SmartBomhus and redeploy
through the same playbook. Do not revert migrations. Re-enable the upstream
auto-updater only once production is back on an upstream pin.
