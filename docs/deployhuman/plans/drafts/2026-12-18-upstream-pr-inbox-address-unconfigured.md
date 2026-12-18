# What and why

On a self-hosted install without inbound email (`RESEND_INBOUND_DOMAIN` unset), `GET /inbox/address` answered **503** on every read. Inkorg, Inställningar › Vägar in and Kopplingar all read it on load, so:

- every page view counted as a server error (our 5xx-rate alert on the app's router fired all day), and
- the Inkorgsadress row on Vägar in said "Adressen kunde inte läsas just nu.", which reads like a fault rather than a setting.

The missing domain is a configuration state, not an outage. The route now answers **200** with `{ "address": null, "configured": false }`, and the callers treat it as "this installation receives no email":

- **Vägar in / Lägg till brevlåda** (`AddMailboxDialog`): new `unconfigured` state. The row says "Den här installationen tar inte emot e-post." and has no buttons.
- **Inkorg** (`InvoiceInboxWorkspace`): no "Aktivera inkorgsadress" button and no activate empty state, because rotating would only hit the still-503 `POST /inbox/rotate`.
- **Kopplingar** (`ConnectionsSettingsContent`): the row stays out, exactly as it did on the 503.
- `SupplierInboxAddress` and `use-missing-context` already treat a missing `address` as "nothing to show" and need no change.

`POST /inbox/rotate` (which also does the keep-previous rename) keeps its 503: it is an action that cannot be performed, and the UI no longer offers it on such an install. Installs with a domain see no change (the `configured` field is only present on the unconfigured answer).

## AI assistance

GitHub Copilot (agent mode) traced the 503 to the route, drafted the change, the test and this description. I reviewed every line and can answer for it.

## Security impact

- [ ] Auth or sessions
- [ ] Tenancy or RLS
- [ ] Cryptography or secrets
- [ ] Personal data
- [ ] Migrations or grants
- [ ] CI or workflows
- [x] None of the above

The unconfigured answer returns before any company data is read, and the route keeps its existing auth.

## Checklist

- [x] Title follows Conventional Commits
- [x] Any AI assistance is disclosed above, and I have read and understand every line of this PR
- [ ] `npm run lint`, `npm run check:types`, `npm run check:guards`, `npm test` and `npm run build` pass locally (not run locally because of workstation memory limits; relying on CI for the full suite)
- [x] New or changed logic in `src/lib/` or `src/app/api/` has tests (route test: 200 with `{ address: null, configured: false }` and no database reads)
- [x] New or changed UI strings exist in both `src/messages/sv.json` and `src/messages/en.json` (`inkorg.address_unconfigured`)
- [x] Migrations (if any) are new files in `supabase/migrations/`; no edits to already-shipped migrations (none)
- [x] Core builds with zero extensions enabled (no imports from `@/extensions/` in core code)
- [ ] I have signed the Contributor License Agreement
