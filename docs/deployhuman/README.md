# deployHuman fork of Accounted

This repository is `deployHuman/accounted`, a public fork of
[`erp-mafia/accounted`](https://github.com/erp-mafia/accounted) (AGPL-3.0). It
builds the Booking app that deployHuman self-hosts. Everything under
`docs/deployhuman/`, `.github/agents/`, `.github/skills/`,
`.github/copilot-instructions.md` and `scripts/deployhuman/` is fork-only and
never goes into an upstream pull request.

The upstream project rules in [`CLAUDE.md`](../../CLAUDE.md) and
[`AGENTS.md`](../../AGENTS.md) still apply to all application code here.

## Where things live

| What | Where |
|---|---|
| Fork (push target) | `origin` = `https://github.com/deployHuman/accounted` |
| Upstream (pull only) | `upstream` = `https://github.com/erp-mafia/accounted` |
| Workstation checkout | `/run/media/gtx/BigD/Utveckling/Accounted-Booking` on branch `deployhuman/main` |
| Feature worktrees | `/run/media/gtx/BigD/Utveckling/Accounted-Booking-worktrees/<branch>` |
| Deployment control plane | the private SmartBomhus infra repo (`deployHuman/SmartHomeHelper`), checked out at `/run/media/gtx/BigD/Utveckling/SmartBomhus` |
| Production facts digest | `.deployhuman/production.local.md` (git-excluded, workstation only) |
| Candidate images | `ghcr.io/deployhuman/gnubok:<7-char sha>` |

Production hostnames, addresses, company identifiers, secrets and data paths
are deliberately **not** in this public repository. They live in SmartBomhus
(`inventory/services.yml`, `docs/services/booking.md`,
`docs/services/booking/`) and are summarised in the local, git-excluded digest.

## Branch model

| Branch | Base | Purpose | Pushed to |
|---|---|---|---|
| `upstream-mirror` | mirror of `upstream/main` | clean upstream mirror; only ever fast-forwarded | fork |
| `deployhuman/main` | `upstream/main` + fork docs/tooling | the fork's home: agent, skills, docs, scripts | fork |
| `fix/*`, `feat/*` | `upstream/main` | one focused change each, shaped as a future upstream PR; no fork-only files | fork (PR to `upstream-mirror` for CI), later upstream |
| `booking/*-candidate` | feature branch(es) + fork packaging commit | deployable image for our instance | fork (manual image build) |

`deployhuman/main` is the fork's GitHub default branch, so PRs that should run
CI against the upstream mirror must pass `--base upstream-mirror` explicitly.

The mirror branch is deliberately **not** named `main`: upstream's workflows
trigger on pushes to `main` (CI, CodeQL, docker-publish to `ghcr.io/erp-mafia`,
deploy-production, ...), and in a fork those push runs either fail on missing
registry/secret access or are skipped. Pushing the mirror to `upstream-mirror`
keeps them from firing.

Rules:

- Feature branches start from `upstream/main`, never from `deployhuman/main`,
  so they can be proposed upstream unchanged.
- Fork-only packaging (the candidate `docker-publish.yml`) lives only on
  `booking/*-candidate` branches.
- Never push to `upstream`. Never force-push a branch with an open PR without
  saying so.

See [workflows.md](workflows.md) for the step-by-step procedures and
[status.md](status.md) for what is in flight, and [plans/](plans/) for
multi-step plans (named `YYYY-MM-DD-slug.md`, drafts for upstream texts in
`plans/drafts/`).

## Workstation safety

The workstation was taken down by an out-of-memory event while several heavy
jobs (`tsc`, Vitest, builds) ran in parallel. Rules:

- No `npm run build`, `npm run check:types`, full `npm test`, Docker image
  builds or parallel heavy jobs on the workstation. Hosted CI on the fork runs
  the full suite and builds the image.
- Focused Vitest files only, one at a time, through
  [`scripts/deployhuman/safe-vitest.sh`](../../scripts/deployhuman/safe-vitest.sh),
  which runs inside a memory-capped systemd scope and refuses to start when
  free memory is low.
- `npm ci` itself is heavy; run it only when a focused check really needs
  `node_modules`, and never alongside another job.
