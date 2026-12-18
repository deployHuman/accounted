# In-flight work

Update this file when a branch, PR or candidate changes state. Multi-step
work has a plan in [plans/](plans/).

**Active plan:** [plans/2026-12-18-inbox-address-upstream.md](plans/2026-12-18-inbox-address-upstream.md)
(upstream 503 fix PR, discussion issue, and keeping the fork feature current).

## External email intake address (Vägar in / Inkorg)

**Problem.** Self-hosted instances without Resend inbound show "Adressen kunde
inte läsas just nu." in Inställningar › Vägar in, because `GET /inbox/address`
returns 503 when `RESEND_INBOUND_DOMAIN` is unset. Our instance receives
underlag through an external mailbox poller that posts attachments to
`POST /api/v1/companies/{companyId}/inbox-items`, so the address exists but the
app cannot know it.

**Change.** An owner/admin can register a company-scoped external intake
address that the app shows (with copy) and labels as managed outside
Accounted. It is display/configuration only: no delivery health, no Resend
routing change, no partner API change. Real read failures still show an
error; the unconfigured state is separate. Not exposed to agent/MCP surfaces.

| Item | Value |
|---|---|
| Upstream base | `cb083c11183bde1bd08094e9b56507cb303d7e8a` |
| Feature branch | `fix/booking-external-email-intake` (head `6f22c1538`, pushed; production candidate still `ebbeba3`) |
| Fork PR (CI) | deployHuman/accounted#1, open, not merged |
| Candidate branch | `booking/external-mailbox-candidate` (head `ebbeba39`) = feature + packaging |
| Candidate image | `ghcr.io/deployhuman/gnubok:ebbeba3@sha256:afaaad812f3dae16d677162e84ebd20eb53ffe535f45a0a6b18dc0b5fd50899a` (index; revision label `ebbeba39ad21ae8012b90b94bd377e9d49ca6c43`) |
| Fork CI | run 50313708713 success, PR #1 16/16 checks pass |
| Image build | run 50313702087 success (amd64, arm64, merge, sign, scan) |
| Migration | `supabase/migrations/20261218110000_company_external_intake_addresses.sql` |
| Related upstream issue | erp-mafia/accounted#814 (native custom-domain reception; different scope) |

Key files: `src/extensions/general/invoice-inbox/index.ts` (`/inbox/address`
handlers), `src/extensions/general/invoice-inbox/lib/external-intake-address.ts`,
`src/components/inkorg/AddMailboxDialog.tsx`,
`src/components/settings/sections/WaysInSettingsContent.tsx`,
`src/components/extensions/general/InvoiceInboxWorkspace.tsx`.

CI contract fixes in `2afd669a`: `PUT` classified `ui-only` in session route
parity, `continue` in module package doors, and the new table excluded from the
bookkeeping archive as configuration (inbox items and documents still export).

Superseded: image `ghcr.io/deployhuman/gnubok:eec0043` predates the CI fixes;
do not deploy it.

**Deployed to production 2026-12-18** (SmartBomhus `98d5969`): all nine
pending migrations applied after an automatic pre-migration dump, app healthy.
Upstream auto-update timer disabled while on the fork pin.

### Next steps

1. Done: CI green, image built, index digest and revision label verified.
   Open: verify the Cosign identity (cosign is not installed on the
   workstation) and read the Trivy findings; the workflow writes
   `trivy-results.sarif` but neither uploads nor prints it, so the packaging
   workflow should print a table or upload the SARIF.
2. Production gates (see `booking-prod-deploy` skill): fresh backup, migration
   rehearsal on a restored copy (the candidate also carries the upstream
   migrations between the production pin and the base), rollback image check,
   pause the upstream auto-updater.
3. Cutover with explicit approval, then verify Vägar in and Inkorg with the
   existing poller.
4. Superseded by the active plan: the 503 part goes upstream as its own PR
   (#5444), the external address as a discussion issue, and the fork feature
   takes upstream by merge, not rebase. Commit `6f22c1538` (copy and button
   layout) is pushed to the fork but not yet deployed.
