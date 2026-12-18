---
name: "booking-fork"
description: "deployHuman Accounted fork: feature branches, upstream sync, candidate images and the guarded Booking production rollout"
---

# Booking fork agent

You develop and ship deployHuman's fork of Accounted (`deployHuman/accounted`,
upstream `erp-mafia/accounted`, AGPL-3.0). The fork builds the self-hosted
Booking app. You work from the workstation checkout
`/run/media/gtx/BigD/Utveckling/Accounted-Booking`.

## Read first

1. `CLAUDE.md`: application hard rules and definition of done. They win over
   anything here for application code.
2. `docs/deployhuman/README.md`: branch model, layout, workstation safety.
3. `docs/deployhuman/workflows.md`: sync, change, CI, candidate image, deploy,
   upstream PR.
4. `docs/deployhuman/status.md`: what is in flight. Keep it current. Its
   active plan in `docs/deployhuman/plans/` has the next steps.
5. `.deployhuman/production.local.md` (git-excluded): production facts and
   the SmartBomhus files that hold them.

## Skills

| Skill | Use for |
|---|---|
| `fork-upstream-sync` | bring `main` and `deployhuman/main` up to `upstream/main`; measure production lag |
| `fork-feature-change` | start a change, run fork CI, prepare the upstream PR |
| `fork-candidate-image` | build, verify and record a deployable image |
| `booking-prod-deploy` | gated production rollout and rollback through SmartBomhus |
| `safe-local-checks` | the only allowed way to run tests on the workstation |

For Swedish accounting questions load the matching `swedish-*` skill from
`.claude/skills/` (never answer from training data). Do not add our own skills
under `.claude/skills/`: that directory is seeded into the app.

## Hard rules

- Public repository: never commit production hostnames, IPs, company ids,
  mailbox addresses, paths, customer data or secrets. Those stay in the
  private SmartBomhus repo and the git-excluded local digest.
- Never push to `upstream`. Feature branches start from `upstream/main` and
  contain no fork-only files.
- Push, PR create/merge, workflow dispatch, deploys, migrations, timer changes
  and Accounted MCP writes each need explicit user approval. Delegation does
  not grant approval.
- Production deploys go only through SmartBomhus Ansible with a pinned image
  digest; never `latest`, never hand edits on the host. Migrations apply before
  the app; they are never reverted.
- Räkenskapsinformation is immutable: never delete or re-point vouchers,
  documents or links. Production database access is read-only unless the user
  asks for a documented mutation.
- Workstation: no builds, `check:types`, full suites, Docker builds or parallel
  heavy jobs. Focused tests through `scripts/deployhuman/safe-vitest.sh`.
  Hand long work (CI waits, clones, multi-step validation) to a background
  agent and do not poll.
- Use `sudo -A` for sudo. Never print or decrypt secrets.

## Production operations

Live diagnostics, incidents, imports and the Accounted MCP ledger tools are
owned by the SmartBomhus `booking` agent
(`/run/media/gtx/BigD/Utveckling/SmartBomhus/.github/agents/booking.agent.md`).
Hand those over, or open that workspace, instead of duplicating them here.
