export type IntakeAddress =
  | { source: 'external'; address: string }
  | { source: 'resend'; address: string; carriesName: boolean | null; previous: string[] }
  | { source: 'unconfigured' }
  | { source: 'not_provisioned' }

const ROOT = '/api/extensions/ext/invoice-inbox/inbox'

export async function readIntakeAddress(): Promise<IntakeAddress> {
  const res = await fetch(`${ROOT}/address`)
  if (res.status === 404) {
    const body = await res.json()
    // A missing endpoint or company isn't permission to create/rotate an inbox.
    if (body?.code === 'INBOX_NOT_PROVISIONED') return { source: 'not_provisioned' }
  }
  if (!res.ok) throw new Error('Inbox address read failed')

  const { data } = (await res.json()) as {
    data?: { source?: string; address?: string | null; carries_company_name?: boolean | null; previous?: string[] | null }
  }
  if (data?.source === 'unconfigured' && data.address === null) return { source: 'unconfigured' }
  if (typeof data?.address === 'string' && data.address) {
    if (data.source === 'external') return { source: 'external', address: data.address }
    if (data.source === 'resend') {
      return {
        source: 'resend',
        address: data.address,
        carriesName: data.carries_company_name ?? null,
        previous: data.previous ?? [],
      }
    }
  }
  throw new Error('Unexpected inbox address response')
}

export function writeExternalIntakeAddress(address: string | null): Promise<Response> {
  return fetch(`${ROOT}/external-address`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ address }),
  })
}
