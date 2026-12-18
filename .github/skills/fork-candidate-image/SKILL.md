---
name: "fork-candidate-image"
description: "Build a signed Booking candidate image on the fork and verify digest, revision, signature and scan before deployment"
---

# Build and verify a candidate image

Images publish to `ghcr.io/deployhuman/gnubok:<7-char sha>`; never `latest`.

1. Candidate branch = feature commit(s) + the fork packaging commit (the
   rewritten `.github/workflows/docker-publish.yml`). Find the packaging commit
   on the latest `origin/booking/*-candidate` branch
   (`git log --oneline upstream/main..origin/<candidate> -- .github/workflows`).
2. Build the branch in a worktree:
   `git worktree add ../Accounted-Booking-worktrees/<candidate> -b booking/<slug>-candidate <feature-branch>`
   then `git cherry-pick <packaging-commit>`. If the branch name differs, update
   the `github.ref == 'refs/heads/...'` guard in the workflow.
3. Confirm the only difference from the feature branch is the workflow:
   `git diff --stat <feature-branch>..HEAD`.
4. With approval: push, then
   `gh workflow run docker-publish.yml -R deployHuman/accounted --ref booking/<slug>-candidate`.
   Hand the wait to a background agent or a bounded listener.
5. Verify (all must pass before the image is offered for deployment):
   - run conclusion `success` for both architectures, merge, sign and scan jobs;
   - anonymous pull works:
     `docker buildx imagetools inspect ghcr.io/deployhuman/gnubok:<tag>`;
   - record the **index** digest (manifest list), not a platform digest;
   - `org.opencontainers.image.revision` equals the full candidate SHA;
   - Cosign identity:
     `cosign verify ghcr.io/deployhuman/gnubok@<digest> --certificate-identity "https://github.com/deployHuman/accounted/.github/workflows/docker-publish.yml@refs/heads/booking/<slug>-candidate" --certificate-oidc-issuer https://token.actions.githubusercontent.com`;
   - read the Trivy summary in the run log; report new critical/high findings.
6. Record tag, index digest, full SHA and run URL in
   `docs/deployhuman/status.md`. Mark older candidate images superseded.

The local `gh` login lacks `read:packages`; anonymous GHCR reads work, so do not
create a new token for verification.
