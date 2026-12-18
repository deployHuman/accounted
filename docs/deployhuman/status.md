# In-flight work

Update this file when a branch, PR or candidate changes state.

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
| Feature branch | `fix/booking-external-email-intake` (head `2afd669a`) |
| Fork PR (CI) | deployHuman/accounted#1, open, not merged |
| Candidate branch | `booking/external-mailbox-candidate` (head `ebbeba39`) = feature + packaging |
| Candidate image | `ghcr.io/deployhuman/gnubok:ebbeba3` (build in progress at time of writing) |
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

### Next steps

1. Wait for CI on PR #1 and the candidate image build; verify image digest,
   revision label, Cosign identity and scan report.
2. Production gates (see `booking-prod-deploy` skill): fresh backup, migration
   rehearsal on a restored copy (the candidate also carries the upstream
   migrations between the production pin and the base), rollback image check,
   pause the upstream auto-updater.
3. Cutover with explicit approval, then verify Vägar in and Inkorg with the
   existing poller.
4. After it has run in production: rebase on `upstream/main` and propose
   upstream.
