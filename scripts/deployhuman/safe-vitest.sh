#!/usr/bin/env bash
#
# Run focused Vitest files one at a time inside a memory-capped systemd scope.
#
# Why: parallel tsc/Vitest/build jobs once exhausted memory on the workstation
# and the global OOM killer took the desktop down. A V8 heap flag cannot stop
# that, so the cap is applied to the whole process tree, and the OOM killer
# fires inside the scope instead of across the host.
#
# Usage:
#   scripts/deployhuman/safe-vitest.sh <test-file> [<test-file> ...]
#
# Environment:
#   SAFE_MIN_AVAILABLE_GIB  refuse to start below this MemAvailable (default 6)
#   SAFE_MEMORY_MAX         scope memory cap (default 2G)
#   SAFE_TIMEOUT            per-file wall clock in seconds (default 300)
#
# Fails closed: no systemd user scope, no cap visible inside the scope, low
# memory, a directory argument or a missing local Vitest all stop the run.

set -euo pipefail

min_avail_gib="${SAFE_MIN_AVAILABLE_GIB:-6}"
memory_max="${SAFE_MEMORY_MAX:-2G}"
timeout_s="${SAFE_TIMEOUT:-300}"

die() { echo "safe-vitest: $*" >&2; exit 2; }

[ "$#" -gt 0 ] || die "give one or more test files; full suites run in CI"

repo_root="$(git rev-parse --show-toplevel)"
cd "$repo_root"

vitest="node_modules/.bin/vitest"
[ -x "$vitest" ] || die "$vitest is missing; run npm ci on its own first"
command -v systemd-run >/dev/null || die "systemd-run not found"

for f in "$@"; do
  [ -f "$f" ] || die "not a file: $f"
done

check_memory() {
  local avail_kib need_kib
  avail_kib="$(awk '/^MemAvailable:/ {print $2}' /proc/meminfo)"
  need_kib=$(( min_avail_gib * 1024 * 1024 ))
  if [ "$avail_kib" -lt "$need_kib" ]; then
    die "only $(( avail_kib / 1024 )) MiB available, need ${min_avail_gib} GiB; close other heavy jobs"
  fi
}

# Runs inside the scope: confirm the cap is really applied, then exec Vitest.
# shellcheck disable=SC2016
inner='
cg="$(cut -d: -f3 /proc/self/cgroup)"
mm="$(cat "/sys/fs/cgroup${cg}/memory.max" 2>/dev/null || echo missing)"
sm="$(cat "/sys/fs/cgroup${cg}/memory.swap.max" 2>/dev/null || echo missing)"
if [ "$mm" = max ] || [ "$mm" = missing ]; then
  echo "safe-vitest: memory cap not applied in scope (memory.max=$mm)" >&2
  exit 97
fi
echo "safe-vitest: memory.max=$mm memory.swap.max=$sm"
exec "$@"
'

failed=0
for f in "$@"; do
  check_memory
  echo "safe-vitest: $f"
  if ! systemd-run --user --scope --quiet --expand-environment=no \
      -p MemoryMax="$memory_max" -p MemorySwapMax=0 \
      -p CPUQuota=100% -p TasksMax=64 \
      -- bash -c "$inner" safe-vitest \
      timeout --kill-after=10 "$timeout_s" \
      "$vitest" run --maxWorkers=1 --no-file-parallelism "$f"; then
    echo "safe-vitest: FAILED $f" >&2
    failed=1
  fi
done

exit "$failed"
