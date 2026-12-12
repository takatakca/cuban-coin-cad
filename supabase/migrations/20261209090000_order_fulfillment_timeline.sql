-- =====================================================================
-- CCT — Suivi de livraison des commandes (étapes commerçant → client).
-- Signé Taktak, 2026-12-09. NON APPLIQUÉE (porte B-01/B-02).
--
-- Écart concurrentiel (docs/COMPETITOR_GAP_ANALYSIS.md, Katapulk) : le
-- client paie puis ne voit rien jusqu'à la livraison ; aucune migration ne
-- fait jamais passer une commande au-delà de 'paid'. Katapulk avertit à
-- chaque étape. Cette migration ajoute un journal d'étapes en ajout seul,
-- alimenté uniquement par le commerçant propriétaire via une RPC contrôlée.
--
-- AUCUN effet financier : orders.status, soldes, journal CCT, règlements
-- et remboursements ne sont PAS modifiés. Les étapes sont informatives.
-- Avis : notification in-app seulement (aucun SMS/WhatsApp/courriel).
-- =====================================================================

DO $$
BEGIN
  CREATE TYPE public.order_fulfillment_stage AS ENUM
    ('accepted', 'preparing', 'out_for_delivery', 'delivered', 'delivery_failed');
EXCEPTION WHEN duplicate_object THEN NULL;
END
$$;

CREATE TABLE IF NOT EXISTS public.order_fulfillment_events (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id    uuid NOT NULL REFERENCES public.orders(id) ON DELETE RESTRICT,
  stage       public.order_fulfillment_stage NOT NULL,
  note        text CHECK (note IS NULL OR char_length(note) BETWEEN 1 AND 280),
  created_by  uuid NOT NULL,
  created_at  timestamptz NOT NULL DEFAULT now(),
  UNIQUE (order_id, stage)
);

CREATE INDEX IF NOT EXISTS order_fulfillment_events_order_idx
  ON public.order_fulfillment_events (order_id, created_at);

ALTER TABLE public.order_fulfillment_events ENABLE ROW LEVEL SECURITY;

-- Journal en ajout seul : aucune écriture directe, même admin navigateur.
REVOKE ALL ON TABLE public.order_fulfillment_events FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.order_fulfillment_events TO authenticated;

DROP POLICY IF EXISTS "order parties read fulfillment events" ON public.order_fulfillment_events;
CREATE POLICY "order parties read fulfillment events"
  ON public.order_fulfillment_events FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1
        FROM public.orders o
        JOIN public.merchants m ON m.id = o.merchant_id
       WHERE o.id = order_fulfillment_events.order_id
         AND (o.customer_user_id = auth.uid() OR m.owner_user_id = auth.uid())
    )
    OR public.has_role(auth.uid(), 'admin')
  );

CREATE OR REPLACE FUNCTION public.merchant_advance_order_stage(
  p_order_id uuid,
  p_stage    public.order_fulfillment_stage,
  p_note     text DEFAULT NULL
) RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid        uuid := auth.uid();
  v_order      public.orders;
  v_merchant   public.merchants;
  v_rank       int;
  v_max_rank   int;
  v_note       text := nullif(btrim(coalesce(p_note, '')), '');
  v_id         uuid;
  v_label      text;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'authentication required' USING ERRCODE = '42501';
  END IF;

  SELECT * INTO v_order FROM public.orders WHERE id = p_order_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'order not found' USING ERRCODE = '42501';
  END IF;

  SELECT * INTO v_merchant FROM public.merchants WHERE id = v_order.merchant_id;
  IF v_merchant.owner_user_id IS DISTINCT FROM v_uid THEN
    RAISE EXCEPTION 'only the merchant owner can update fulfillment' USING ERRCODE = '42501';
  END IF;
  IF v_merchant.status <> 'approved' THEN
    RAISE EXCEPTION 'merchant is not approved' USING ERRCODE = '42501';
  END IF;

  -- Seules les commandes payées progressent (pas pending/cancelled/refunded).
  IF v_order.status <> 'paid' THEN
    RAISE EXCEPTION 'only paid orders can be fulfilled (status=%)', v_order.status
      USING ERRCODE = '22023';
  END IF;

  IF v_note IS NOT NULL AND char_length(v_note) > 280 THEN
    RAISE EXCEPTION 'note too long (max 280)' USING ERRCODE = '22023';
  END IF;

  v_rank := CASE p_stage
              WHEN 'accepted' THEN 1
              WHEN 'preparing' THEN 2
              WHEN 'out_for_delivery' THEN 3
              ELSE 4 END;  -- delivered / delivery_failed : étapes finales

  SELECT max(CASE stage
               WHEN 'accepted' THEN 1
               WHEN 'preparing' THEN 2
               WHEN 'out_for_delivery' THEN 3
               ELSE 4 END)
    INTO v_max_rank
    FROM public.order_fulfillment_events
   WHERE order_id = p_order_id;

  IF coalesce(v_max_rank, 0) >= 4 THEN
    RAISE EXCEPTION 'fulfillment already closed for this order' USING ERRCODE = '22023';
  END IF;
  IF v_rank <= coalesce(v_max_rank, 0) THEN
    RAISE EXCEPTION 'stage must move forward' USING ERRCODE = '22023';
  END IF;

  INSERT INTO public.order_fulfillment_events (order_id, stage, note, created_by)
  VALUES (p_order_id, p_stage, v_note, v_uid)
  RETURNING id INTO v_id;

  v_label := CASE p_stage
               WHEN 'accepted' THEN 'accepted by the merchant'
               WHEN 'preparing' THEN 'being prepared'
               WHEN 'out_for_delivery' THEN 'out for delivery'
               WHEN 'delivered' THEN 'delivered'
               ELSE 'delivery failed — contact the merchant or open a dispute' END;

  INSERT INTO public.notifications (user_id, title, message, type)
  VALUES (
    v_order.customer_user_id,
    'Order update',
    format('Order #%s is %s.', left(p_order_id::text, 8), v_label),
    CASE p_stage
      WHEN 'delivered' THEN 'success'
      WHEN 'delivery_failed' THEN 'warning'
      ELSE 'info' END::public.notification_type
  );

  RETURN v_id;
END
$$;

REVOKE ALL ON FUNCTION public.merchant_advance_order_stage(uuid, public.order_fulfillment_stage, text)
  FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.merchant_advance_order_stage(uuid, public.order_fulfillment_stage, text)
  TO authenticated;

-- Tests obligatoires (scripts/postgres-selfhosted/role-tests.sql, T10).
