-- A display address only. External systems deliver attachments through the API.
-- Do not put these addresses in the native inbound routing tables.
CREATE TABLE public.company_external_intake_addresses (
  company_id uuid PRIMARY KEY REFERENCES public.companies(id) ON DELETE CASCADE,
  address text NOT NULL CHECK (char_length(address) BETWEEN 3 AND 254 AND address = btrim(address))
);

REVOKE ALL ON TABLE public.company_external_intake_addresses FROM PUBLIC, anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.company_external_intake_addresses TO authenticated, service_role;

ALTER TABLE public.company_external_intake_addresses ENABLE ROW LEVEL SECURITY;

CREATE POLICY company_external_intake_addresses_read ON public.company_external_intake_addresses
  FOR SELECT TO authenticated
  USING (company_id IN (SELECT public.user_company_ids()));

CREATE POLICY company_external_intake_addresses_manage ON public.company_external_intake_addresses
  FOR ALL TO authenticated
  USING (public.user_is_company_admin(company_id))
  WITH CHECK (public.user_is_company_admin(company_id));
