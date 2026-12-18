# Plan: inbox address on installs without inbound email

**Status:** ACTIVE (PR #5444 open; issue draft awaiting review). Started 2026-12-18.

## Goal

1. Upstream gets a small, mergeable fix: `GET /inbox/address` stops answering
   503 on installs without `RESEND_INBOUND_DOMAIN`.
2. Upstream gets an issue that opens the discussion about showing an intake
   address that is managed outside Accounted (our fork feature).
3. Our instance keeps running the fork feature, and we merge upstream into it
   manually until upstream decides.

## Decisions

- **Split in two.** The 503 fix does not need the external address: the fork
  already answers 200 `unconfigured` without one. Upstream review is cheaper
  for a 7-file fix than for a feature with a migration.
- **One door, not two.** The external address stays a mode of the existing
  Inkorgsadress row (managed by Accounted, managed outside Accounted, not
  enabled), not a new door under Andra vägar. One place answers "where do I
  send this", the modes are mutually exclusive, and upstream's door model
  stays intact.
- **Merge, don't rebase,** upstream into the running fork feature, so the fork
  PR and the deployed SHA stay in history. See
  [workflows.md, "Keep a running fork feature current"](../workflows.md).
- The upstream PR and issue are opened from the deployHuman account by the
  user (upstream requires a human author, AI disclosure and a signed CLA).

## Work items

| # | Item | Where | State |
|---|---|---|---|
| A | Upstream fix: 200 `{ address: null, configured: false }` instead of 503 | branch `fix/inbox-address-unconfigured`, commit `b40862352`, worktree `../Accounted-Booking-worktrees/fix-inbox-address-unconfigured`, base `upstream/main` `e4a2f3480` | pushed; PR #5444 open; CLA signed |
| A-text | PR description | [drafts/2026-12-18-upstream-pr-inbox-address-unconfigured.md](drafts/2026-12-18-upstream-pr-inbox-address-unconfigured.md) | opened as PR #5444 |
| B-text | Discussion issue for the external address | [drafts/2026-12-18-upstream-issue-external-intake.md](drafts/2026-12-18-upstream-issue-external-intake.md) | awaiting user review; PR number filled |
| C | Fork feature: copy clarified, buttons moved below the note | branch `fix/booking-external-email-intake`, commit `6f22c1538` | committed locally, not pushed, not deployed (user declined shipping for now) |
| D | Upstream-merge routine for running fork features | `deployhuman/main` commit `08c8fdc7c` | committed locally, not pushed |

## Next steps

1. On PR #5444: wait for CI, tick the local-checks box with the CI result if
   desired, and answer review comments.
2. User reviews the issue draft, then
   `gh issue create -R erp-mafia/accounted --title "Self-hosted: show an intake address that is managed outside Accounted" --body-file docs/deployhuman/plans/drafts/2026-12-18-upstream-issue-external-intake.md`
3. `git push origin deployhuman/main` (this plan, drafts and item D).
3. When C should ship: candidate branch, image build, SmartBomhus repin
   ([workflows.md](../workflows.md) sections 4 and 5). No new migration.
4. When A merges upstream: merge `upstream/main` into
   `fix/booking-external-email-intake`, take upstream's handling of the
   unconfigured state and keep only the external mode on top.
5. When upstream answers the issue: reshape the feature to their preference,
   or keep it fork-only and record that here.

## Upstream constraints

- At most 3 open PRs per contributor.
- Conventional Commits title, AI assistance disclosed, CLA signed.
- No em or en dashes in code, comments, strings or commit messages
  (`CLAUDE.md`).
- No production details in anything pushed: the fork is public.
