-- Merchant fulfillment transparency inspired by the TropiPay marketplace gap review.
-- Storefront fields are published only for approved merchants. Owners can edit
-- only their own profile; no payment, payout or balance is created by this table.
CREATE TABLE IF NOT EXISTS public.merchant_fulfillment_profiles (
  merchant_id uuid PRIMARY KEY REFERENCES public.merchants(id) ON DELETE CASCADE,
  minimum_order_amount numeric(18,2) NOT NULL DEFAULT 0
    CHECK (minimum_order_amount >= 0 AND minimum_order_amount <= 1000000000),
  delivery_fee_amount numeric(18,2) NOT NULL DEFAULT 0
    CHECK (delivery_fee_amount >= 0 AND delivery_fee_amount <= 1000000000),
  fulfillment_modes text[] NOT NULL DEFAULT ARRAY['pickup']::text[]
    CHECK (cardinality(fulfillment_modes) BETWEEN 1 AND 4
      AND fulfillment_modes <@ ARRAY['pickup','delivery','onsite','digital']::text[]),
  service_regions text[] NOT NULL DEFAULT ARRAY[]::text[]
    CHECK (cardinality(service_regions) <= 20
      AND length(array_to_string(service_regions, '')) <= 1600),
  estimated_fulfillment text
    CHECK (estimated_fulfillment IS NULL OR length(estimated_fulfillment) <= 160),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.merchant_fulfillment_profiles ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.merchant_fulfillment_profiles FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.merchant_fulfillment_profiles TO anon, authenticated;
GRANT INSERT (
  merchant_id, minimum_order_amount, delivery_fee_amount,
  fulfillment_modes, service_regions, estimated_fulfillment
) ON public.merchant_fulfillment_profiles TO authenticated;
GRANT UPDATE (
  minimum_order_amount, delivery_fee_amount,
  fulfillment_modes, service_regions, estimated_fulfillment, updated_at
) ON public.merchant_fulfillment_profiles TO authenticated;
GRANT ALL ON TABLE public.merchant_fulfillment_profiles TO service_role;

DROP POLICY IF EXISTS "Public can view approved merchant fulfillment" ON public.merchant_fulfillment_profiles;
CREATE POLICY "Public can view approved merchant fulfillment"
  ON public.merchant_fulfillment_profiles FOR SELECT TO anon, authenticated
  USING (EXISTS (
    SELECT 1 FROM public.merchants m
    WHERE m.id = merchant_fulfillment_profiles.merchant_id
      AND m.status = 'approved'
  ));

DROP POLICY IF EXISTS "Merchant owner inserts own fulfillment profile" ON public.merchant_fulfillment_profiles;
CREATE POLICY "Merchant owner inserts own fulfillment profile"
  ON public.merchant_fulfillment_profiles FOR INSERT TO authenticated
  WITH CHECK (EXISTS (
    SELECT 1 FROM public.merchants m
    WHERE m.id = merchant_fulfillment_profiles.merchant_id
      AND m.owner_user_id = auth.uid()
  ));

DROP POLICY IF EXISTS "Merchant owner updates own fulfillment profile" ON public.merchant_fulfillment_profiles;
CREATE POLICY "Merchant owner updates own fulfillment profile"
  ON public.merchant_fulfillment_profiles FOR UPDATE TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.merchants m
    WHERE m.id = merchant_fulfillment_profiles.merchant_id
      AND m.owner_user_id = auth.uid()
  ))
  WITH CHECK (EXISTS (
    SELECT 1 FROM public.merchants m
    WHERE m.id = merchant_fulfillment_profiles.merchant_id
      AND m.owner_user_id = auth.uid()
  ));

CREATE OR REPLACE FUNCTION public.touch_merchant_fulfillment_updated_at()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_merchant_fulfillment_updated_at ON public.merchant_fulfillment_profiles;
CREATE TRIGGER trg_merchant_fulfillment_updated_at
  BEFORE UPDATE ON public.merchant_fulfillment_profiles
  FOR EACH ROW EXECUTE FUNCTION public.touch_merchant_fulfillment_updated_at();

COMMENT ON TABLE public.merchant_fulfillment_profiles IS
  'Public fulfilment terms for approved marketplace merchants; informational only, not a settlement or payment instruction.';

DROP POLICY IF EXISTS "Merchant owner can view own fulfillment profile" ON public.merchant_fulfillment_profiles;
CREATE POLICY "Merchant owner can view own fulfillment profile"
  ON public.merchant_fulfillment_profiles FOR SELECT TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.merchants m
    WHERE m.id = merchant_fulfillment_profiles.merchant_id
      AND m.owner_user_id = auth.uid()
  ));
