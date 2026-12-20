import type { SupabaseClient } from '@supabase/supabase-js'
import { z } from 'zod'

export const ExternalIntakeAddressSchema = z.object({
  address: z.string().trim().max(254).pipe(z.email()).nullable(),
}).strict()

const TABLE = 'company_external_intake_addresses'

export async function getExternalIntakeAddress(supabase: SupabaseClient, companyId: string): Promise<string | null> {
  const { data, error } = await supabase.from(TABLE).select('address').eq('company_id', companyId).maybeSingle()
  if (error) throw new Error(`Failed to load external intake address: ${error.message}`)
  return data?.address ?? null
}

export async function saveExternalIntakeAddress(supabase: SupabaseClient, companyId: string, address: string | null): Promise<void> {
  const { error } = address === null
    ? await supabase.from(TABLE).delete().eq('company_id', companyId)
    : await supabase.from(TABLE).upsert({ company_id: companyId, address }, { onConflict: 'company_id' })
  if (error) throw new Error(`Failed to save external intake address: ${error.message}`)
}
