**Title:** Self-hosted: show an intake address that is managed outside Accounted

## Context

Self-hosted installs without Resend inbound cannot get an Inkorgsadress (see #<PR number> for the 503 part). Some of us still receive underlag by email: our own mailbox is polled by a small service that pushes each attachment through the v1 partner endpoint (`POST /api/v1/companies/{id}/inbox-items`). Items land in Dokumentinkorg like any other delivery.

What is missing is the *address*: the people who forward receipts (staff, suppliers, a forwarding rule) look in Vägar in and Inkorg for "where do I send this", and on such an install there is nothing to show or copy.

## Proposal (for discussion)

Keep the one **Inkorgsadress** door, but let it say who runs the address:

- **Hanteras av Accounted**: today's Resend address, unchanged.
- **Hanteras utanför Accounted**: an owner/admin enters an address by hand. Accounted only displays and copies it. It makes no promises about delivery: the note says the address was entered manually, that Accounted does not run it, and that it does not check whether attachments reach the inbox.
- **Inte aktiverat**: neither. Owner/admin get a quiet "Ange en extern adress…" action.

The two managed modes are mutually exclusive: with an external address set, `POST /inbox/rotate` (create, rotate and rename) and `POST /inbox/previous/stop` answer 409, so an Accounted address is never minted on top of it.

## Shape we tried

We run this on our own install (fork branch, roughly +540/-120 over 18 files):

- one table `company_external_intake_addresses (company_id pk, address)`, RLS: company members read (`user_company_ids()`), owner/admin write (`user_is_company_admin`)
- `GET /inbox/address` adds `source: 'resend' | 'external' | 'unconfigured'`
- `PUT /inbox/external-address` (owner/admin; `null` clears it)
- UI: the row's state and note per source, plus an edit dialog

## Questions

1. Is an externally managed address something Accounted wants to show at all, or should self-hosters without inbound email just see "not enabled"?
2. If yes, is per-company storage in its own table right, or would you rather have it in company settings?
3. Should the partner endpoint be able to tag items with the recipient address, so Inkomna mejl can show external deliveries too, or is that out of scope?

Happy to open a PR shaped to whatever you prefer.
