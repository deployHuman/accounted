---
name: "safe-local-checks"
description: "Run focused checks on the workstation without risking an out-of-memory crash"
---

# Safe local checks

The workstation crashed once from parallel heavy jobs. Hosted CI on the fork is
the place for lint, types, full suites, builds and images.

Allowed locally:

- `git diff --check`, `git diff`, reading code, `bash -n` on scripts.
- Focused Vitest files, one at a time:
  `scripts/deployhuman/safe-vitest.sh <file> [<file> ...]`.
  It refuses to start below 6 GiB available memory, runs each file in a
  systemd scope (`MemoryMax=2G`, no swap, one CPU, 64 tasks), verifies the cap
  inside the scope, uses one worker, and fails closed.
- `npm ci` only when a focused check needs `node_modules`, run alone, never
  next to another job.

Not allowed locally: `npm run build`, `npm run check:types`, `npm test`,
`npm run lint` over the whole repo, `npm run test:pg`, Docker builds, or two
heavy commands at once. Use CI on a fork PR instead.

If a focused file is killed inside the scope, report it; do not raise the cap
beyond 3G or remove `MemorySwapMax=0` without the user's approval.
