import { afterEach, describe, expect, it, vi } from 'vitest'
import { readIntakeAddress, writeExternalIntakeAddress } from '../intake-address'

const address = 'receipts@example.test'

afterEach(() => vi.unstubAllGlobals())

describe('intake address UI contract', () => {
  it('keeps external addresses separate from native lifecycle metadata', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json({
      data: { source: 'external', address, previous: ['old@example.test'], carries_company_name: false },
    })))
    await expect(readIntakeAddress()).resolves.toEqual({ source: 'external', address })
  })

  it('keeps the existing native lifecycle metadata', async () => {
    const previous = ['old@example.test']
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json({
      data: { source: 'resend', address, previous, carries_company_name: false },
    })))
    await expect(readIntakeAddress()).resolves.toEqual({ source: 'resend', address, previous, carriesName: false })
  })

  it('distinguishes no configured source from a native address that can be created', async () => {
    vi.stubGlobal('fetch', vi.fn()
      .mockResolvedValueOnce(Response.json({ data: { source: 'unconfigured', address: null } }))
      .mockResolvedValueOnce(Response.json({ code: 'INBOX_NOT_PROVISIONED' }, { status: 404 })))
    await expect(readIntakeAddress()).resolves.toEqual({ source: 'unconfigured' })
    await expect(readIntakeAddress()).resolves.toEqual({ source: 'not_provisioned' })
  })

  it.each([401, 403, 404, 500, 503])('preserves a %s read error instead of offering native creation', async (status) => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json({ error: 'request failed' }, { status })))
    await expect(readIntakeAddress()).rejects.toThrow()
  })

  it.each([address, null])('writes only the address (%s) to the company context route', async (value) => {
    const fetch = vi.fn().mockResolvedValue(Response.json({ data: { address: value } }))
    vi.stubGlobal('fetch', fetch)
    await writeExternalIntakeAddress(value)
    expect(fetch).toHaveBeenCalledWith('/api/extensions/ext/invoice-inbox/inbox/external-address', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ address: value }),
    })
  })
})
