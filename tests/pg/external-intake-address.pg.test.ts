import { describe, expect, it } from 'vitest'
import { insertAuthUser, insertCompanyMember, seedCompany } from './fixtures'
import { getPool, withUserContext } from './setup'

const original = 'receipts@example.test'
const updated = 'documents@example.test'
const upsert = `
  INSERT INTO public.company_external_intake_addresses (company_id, address)
  VALUES ($1, $2) ON CONFLICT (company_id) DO UPDATE SET address = excluded.address
  RETURNING address
`
const read = 'SELECT address FROM public.company_external_intake_addresses WHERE company_id = $1'
const clear = 'DELETE FROM public.company_external_intake_addresses WHERE company_id = $1'

describe('company external intake address RLS', () => {
  it.each(['owner', 'admin'] as const)('lets a company %s insert, replace and clear the address', async (role) => {
    const company = await seedCompany()
    const actor = role === 'owner' ? company.userId : await insertAuthUser()
    if (role === 'admin') await insertCompanyMember({ companyId: company.companyId, userId: actor, role })

    await withUserContext(actor, async (db) => {
      expect((await db.query(upsert, [company.companyId, original])).rows).toEqual([{ address: original }])
      expect((await db.query(upsert, [company.companyId, updated])).rows).toEqual([{ address: updated }])
      expect((await db.query(read, [company.companyId])).rows).toEqual([{ address: updated }])
      expect((await db.query(clear, [company.companyId])).rowCount).toBe(1)
      expect((await db.query(read, [company.companyId])).rows).toEqual([])
    })
  })

  it.each(['member', 'viewer', 'outsider'] as const)('%s cannot write; only company members can read', async (role) => {
    const company = await seedCompany()
    const actor = role === 'outsider' ? (await seedCompany()).userId : await insertAuthUser()
    if (role !== 'outsider') await insertCompanyMember({ companyId: company.companyId, userId: actor, role })
    await getPool().query(upsert, [company.companyId, original])

    await withUserContext(actor, async (db) => {
      expect((await db.query(read, [company.companyId])).rows).toEqual(role === 'outsider' ? [] : [{ address: original }])
      expect((await db.query(clear, [company.companyId])).rowCount).toBe(0)
      await expect(db.query(upsert, [company.companyId, updated])).rejects.toMatchObject({ code: '42501' })
    })
  })
})
