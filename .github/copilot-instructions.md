# Copilot instructions: deployHuman fork of Accounted

This checkout is `deployHuman/accounted`, the public fork of
`erp-mafia/accounted` that builds deployHuman's self-hosted Booking app.

- Application rules: `CLAUDE.md` is authoritative for all code (hard
  accounting rules, definition of done, no em or en dashes anywhere).
- Fork rules: read `docs/deployhuman/README.md` first, then
  `docs/deployhuman/workflows.md` and `docs/deployhuman/status.md`.
- Production facts: `.deployhuman/production.local.md` (git-excluded) and the
  private SmartBomhus repo at `/run/media/gtx/BigD/Utveckling/SmartBomhus`.
  Never copy hostnames, addresses, company ids, mailbox addresses, data paths
  or secrets into tracked files here: this repository is public.
- Branches: feature branches start from `upstream/main` and contain no
  fork-only files; fork tooling lives on `deployhuman/main`; packaging lives
  on `booking/*-candidate`. Use `git worktree` for feature work.
- Workstation safety: no builds, `check:types`, full test runs, Docker builds
  or parallel heavy jobs locally. Focused tests only via
  `scripts/deployhuman/safe-vitest.sh`. Hosted CI on the fork does the rest.
- Approval gates: push, PR create/merge, workflow dispatch, production
  deploys, migrations and any write through the Accounted MCP server need the
  user's explicit approval each time. Never push to `upstream`.
- Use `sudo -A` when sudo is needed. Keep the chat responsive: hand long work
  to background agents and do not poll.
