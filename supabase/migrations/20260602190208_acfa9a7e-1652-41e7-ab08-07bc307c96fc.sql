-- =============== ENUMS ===============
DO $$ BEGIN
  CREATE TYPE settlement_status AS ENUM ('requested','in_review','approved','rejected','paid','cancelled');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE settlement_destination AS ENUM ('internal_credit','bank_transfer','manual_cash','cuba_authorized_provider','other');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- =============== TABLES ===============
CREATE TABLE IF NOT EXISTS public.merchant_balances (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  merchant_id uuid NOT NULL,
  token_symbol token_symbol NOT NULL,
  available_balance numeric NOT NULL DEFAULT 0,
  pending_balance numeric NOT NULL DEFAULT 0,
  held_balance numeric NOT NULL DEFAULT 0,
  lifetime_volume numeric NOT NULL DEFAULT 0,
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (merchant_id, token_symbol)
);
GRANT SELECT ON public.merchant_balances TO authenticated;
GRANT ALL ON public.merchant_balances TO service_role;
ALTER TABLE public.merchant_balances ENABLE ROW LEVEL SECURITY;

CREATE POLICY "merchant views own balances" ON public.merchant_balances
FOR SELECT USING (
  EXISTS (SELECT 1 FROM merchants m WHERE m.id = merchant_balances.merchant_id AND m.owner_user_id = auth.uid())
  OR has_role(auth.uid(),'admin')
);
CREATE POLICY "admins manage merchant balances" ON public.merchant_balances
FOR ALL USING (has_role(auth.uid(),'admin')) WITH CHECK (has_role(auth.uid(),'admin'));

CREATE TABLE IF NOT EXISTS public.settlement_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  merchant_id uuid NOT NULL,
  token_symbol token_symbol NOT NULL,
  requested_amount numeric NOT NULL,
  approved_amount numeric,
  destination_type settlement_destination NOT NULL,
  destination_details jsonb NOT NULL DEFAULT '{}'::jsonb,
  status settlement_status NOT NULL DEFAULT 'requested',
  compliance_notes text,
  rejection_reason text,
  payment_reference text,
  requested_by uuid NOT NULL,
  reviewed_by uuid,
  paid_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  reviewed_at timestamptz,
  paid_at timestamptz
);
GRANT SELECT, INSERT ON public.settlement_requests TO authenticated;
GRANT ALL ON public.settlement_requests TO service_role;
ALTER TABLE public.settlement_requests ENABLE ROW LEVEL SECURITY;

CREATE POLICY "merchant views own settlements" ON public.settlement_requests
FOR SELECT USING (
  EXISTS (SELECT 1 FROM merchants m WHERE m.id = settlement_requests.merchant_id AND m.owner_user_id = auth.uid())
  OR has_role(auth.uid(),'admin')
);
CREATE POLICY "admins manage settlements" ON public.settlement_requests
FOR ALL USING (has_role(auth.uid(),'admin')) WITH CHECK (has_role(auth.uid(),'admin'));

CREATE TABLE IF NOT EXISTS public.report_exports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_user_id uuid NOT NULL,
  report_type text NOT NULL,
  date_from timestamptz,
  date_to timestamptz,
  filters jsonb NOT NULL DEFAULT '{}'::jsonb,
  file_name text,
  row_count integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT ON public.report_exports TO authenticated;
GRANT ALL ON public.report_exports TO service_role;
ALTER TABLE public.report_exports ENABLE ROW LEVEL SECURITY;

CREATE POLICY "admins manage report exports" ON public.report_exports
FOR ALL USING (has_role(auth.uid(),'admin')) WITH CHECK (has_role(auth.uid(),'admin'));

-- =============== HELPERS ===============
CREATE OR REPLACE FUNCTION public._ensure_merchant_balance(p_merchant uuid, p_token token_symbol)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO merchant_balances(merchant_id, token_symbol) VALUES (p_merchant, p_token)
  ON CONFLICT (merchant_id, token_symbol) DO NOTHING;
END $$;

-- =============== PATCH purchase_product to update merchant_balances ===============
CREATE OR REPLACE FUNCTION public.purchase_product(p_product_id uuid, p_quantity integer DEFAULT 1, p_token token_symbol DEFAULT 'CCT'::token_symbol)
 RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $function$
declare
  v_user uuid := auth.uid();
  v_product record; v_merchant record;
  v_wallet_id uuid; v_balance numeric; v_total numeric; v_order_id uuid;
  v_kyc record; v_token token_symbol;
begin
  if v_user is null then raise exception 'Not authenticated'; end if;
  if p_quantity < 1 then raise exception 'Invalid quantity'; end if;
  select * into v_kyc from kyc_cases where user_id = v_user;
  if v_kyc.risk_level = 'blocked' then
    perform record_fraud_event(v_user,'blocked_checkout','high',null,null,jsonb_build_object('product_id',p_product_id));
    raise exception 'Account is blocked';
  end if;
  select * into v_product from products where id=p_product_id and active=true;
  if not found then raise exception 'Product not available'; end if;
  select * into v_merchant from merchants where id=v_product.merchant_id and status='approved';
  if not found then raise exception 'Merchant not available'; end if;
  if v_merchant.risk_level = 'blocked' then raise exception 'Merchant is blocked'; end if;
  if v_merchant.country = 'CU' then
    if v_merchant.cuba_redemption_allowed = false then raise exception 'Merchant not approved for Cuba redemption'; end if;
    v_token := 'CCPT';
  else
    v_token := coalesce(p_token,'CCT');
  end if;
  v_total := v_product.price_cct * p_quantity;
  select id into v_wallet_id from wallets where user_id = v_user;
  if v_wallet_id is null then raise exception 'No wallet'; end if;
  select balance into v_balance from wallet_balances where wallet_id = v_wallet_id and token = v_token for update;
  if v_balance is null or v_balance < v_total then raise exception 'Insufficient % balance', v_token; end if;
  update wallet_balances set balance = balance - v_total, updated_at = now()
    where wallet_id = v_wallet_id and token = v_token;
  insert into orders(customer_user_id,merchant_id,total_cct,status) values (v_user,v_merchant.id,v_total,'paid') returning id into v_order_id;
  insert into order_items(order_id,product_id,quantity,unit_price_cct) values (v_order_id,v_product.id,p_quantity,v_product.price_cct);
  insert into token_transactions(wallet_id,token,amount,tx_type,related_order_id,memo)
    values (v_wallet_id,v_token,-v_total,'marketplace_spend',v_order_id,v_product.title);

  declare v_mw uuid;
  begin
    select id into v_mw from wallets where user_id=v_merchant.owner_user_id;
    if v_mw is not null then
      insert into wallet_balances(wallet_id,token,balance) values (v_mw,v_token,0) on conflict do nothing;
      update wallet_balances set balance = balance + v_total, updated_at = now() where wallet_id = v_mw and token = v_token;
      insert into token_transactions(wallet_id,token,amount,tx_type,related_order_id,memo)
        values (v_mw,v_token,v_total,'merchant_settlement',v_order_id,v_product.title);
    end if;
  end;

  -- Update merchant balance: full amount goes to available (orders are 'paid' immediately)
  perform _ensure_merchant_balance(v_merchant.id, v_token);
  update merchant_balances
    set available_balance = available_balance + v_total,
        lifetime_volume = lifetime_volume + v_total,
        updated_at = now()
    where merchant_id = v_merchant.id and token_symbol = v_token;

  return v_order_id;
end; $function$;

-- =============== PATCH approve_refund to deduct merchant balance ===============
CREATE OR REPLACE FUNCTION public.approve_refund(p_refund_id uuid, p_admin_notes text)
 RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $function$
declare v_caller uuid := auth.uid(); v_r record; v_wallet uuid; v_mwallet uuid;
begin
  if not has_role(v_caller,'admin') then raise exception 'Forbidden'; end if;
  select * into v_r from refunds where id = p_refund_id for update;
  if not found then raise exception 'Refund not found'; end if;
  if v_r.status not in ('requested') then raise exception 'Already processed'; end if;

  select id into v_wallet from wallets where user_id = v_r.user_id;
  if v_wallet is null then raise exception 'No wallet'; end if;
  insert into wallet_balances(wallet_id,token,balance) values (v_wallet,v_r.token_symbol,0) on conflict do nothing;
  update wallet_balances set balance = balance + v_r.amount, updated_at = now()
    where wallet_id = v_wallet and token = v_r.token_symbol;
  insert into token_transactions(wallet_id,token,amount,tx_type,related_order_id,memo)
    values (v_wallet,v_r.token_symbol,v_r.amount,'refund_credit',v_r.order_id,'Refund approved');

  select w.id into v_mwallet from merchants m join wallets w on w.user_id = m.owner_user_id where m.id = v_r.merchant_id;
  if v_mwallet is not null then
    insert into wallet_balances(wallet_id,token,balance) values (v_mwallet,v_r.token_symbol,0) on conflict do nothing;
    update wallet_balances set balance = balance - v_r.amount, updated_at = now()
      where wallet_id = v_mwallet and token = v_r.token_symbol;
    insert into token_transactions(wallet_id,token,amount,tx_type,related_order_id,memo)
      values (v_mwallet,v_r.token_symbol,-v_r.amount,'refund_debit',v_r.order_id,'Refund debit');
  end if;

  -- Deduct from merchant_balances available (or held if not enough)
  perform _ensure_merchant_balance(v_r.merchant_id, v_r.token_symbol);
  update merchant_balances
    set available_balance = greatest(0, available_balance - v_r.amount),
        updated_at = now()
    where merchant_id = v_r.merchant_id and token_symbol = v_r.token_symbol;

  update refunds set status='completed', reviewed_by=v_caller, reviewed_at=now(),
    completed_at=now(), admin_notes=p_admin_notes where id = p_refund_id;
  update orders set status='refunded', updated_at=now() where id = v_r.order_id;

  insert into notifications(user_id,title,message,type)
    values (v_r.user_id,'Refund approved','Your refund of ' || v_r.amount || ' ' || v_r.token_symbol || ' was credited.','success');
  insert into admin_audit_logs(admin_user_id,action,target_table,target_id,details)
    values (v_caller,'approve_refund','refunds',p_refund_id, jsonb_build_object('amount',v_r.amount,'token',v_r.token_symbol));
end; $function$;

-- =============== SETTLEMENT RPCs ===============
CREATE OR REPLACE FUNCTION public.request_settlement(
  p_merchant_id uuid, p_token token_symbol, p_amount numeric,
  p_destination settlement_destination, p_details jsonb
) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
declare v_user uuid := auth.uid(); v_m record; v_bal record; v_id uuid;
        v_disputes int; v_flags int;
begin
  if v_user is null then raise exception 'Not authenticated'; end if;
  if p_amount is null or p_amount <= 0 then raise exception 'Invalid amount'; end if;
  select * into v_m from merchants where id = p_merchant_id and owner_user_id = v_user;
  if not found then raise exception 'Forbidden'; end if;
  if v_m.status <> 'approved' then raise exception 'Merchant not approved'; end if;
  if v_m.risk_level in ('high','blocked') then raise exception 'Settlement blocked for risk level'; end if;
  if v_m.country = 'CU' and v_m.cuba_redemption_allowed = false then
    raise exception 'Cuba redemption not authorized for this merchant';
  end if;

  perform _ensure_merchant_balance(p_merchant_id, p_token);
  select * into v_bal from merchant_balances where merchant_id = p_merchant_id and token_symbol = p_token;
  if v_bal.available_balance < p_amount then raise exception 'Insufficient available balance'; end if;

  insert into settlement_requests(merchant_id, token_symbol, requested_amount, destination_type, destination_details, requested_by)
    values (p_merchant_id, p_token, p_amount, p_destination, coalesce(p_details,'{}'::jsonb), v_user)
    returning id into v_id;

  -- Move available -> held while in review
  update merchant_balances
    set available_balance = available_balance - p_amount,
        held_balance = held_balance + p_amount,
        updated_at = now()
    where merchant_id = p_merchant_id and token_symbol = p_token;

  -- Auto compliance flags
  select count(*) into v_disputes from disputes where merchant_id = p_merchant_id and status in ('open','merchant_responded','admin_review');
  select count(*) into v_flags from compliance_flags where merchant_id = p_merchant_id and status = 'open';

  if p_amount > 10000 or v_disputes > 0 or v_flags > 0
     or p_destination in ('manual_cash','other')
     or (v_m.country = 'CU' and v_m.cuba_redemption_allowed = false) then
    insert into compliance_flags(merchant_id, flag_type, severity, title, description)
    values (p_merchant_id,'settlement_review','medium','Settlement requires review',
      'Settlement ' || v_id::text || ' amount=' || p_amount || ' destination=' || p_destination::text);
  end if;

  insert into notifications(user_id,title,message,type)
    values (v_user,'Settlement requested','Your settlement request is pending review.','info');

  return v_id;
end $$;

CREATE OR REPLACE FUNCTION public.admin_review_settlement(p_id uuid, p_notes text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
declare v_c uuid := auth.uid(); v_s record;
begin
  if not has_role(v_c,'admin') then raise exception 'Forbidden'; end if;
  select * into v_s from settlement_requests where id = p_id;
  if not found then raise exception 'Not found'; end if;
  update settlement_requests set status='in_review', compliance_notes=p_notes, reviewed_by=v_c, reviewed_at=now()
    where id = p_id;
  insert into notifications(user_id,title,message,type)
    select m.owner_user_id,'Settlement in review','Your settlement is being reviewed.','info'
    from merchants m where m.id = v_s.merchant_id;
  insert into admin_audit_logs(admin_user_id,action,target_table,target_id,details)
    values (v_c,'review_settlement','settlement_requests',p_id,jsonb_build_object('notes',p_notes));
end $$;

CREATE OR REPLACE FUNCTION public.admin_approve_settlement(p_id uuid, p_approved_amount numeric, p_notes text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
declare v_c uuid := auth.uid(); v_s record; v_diff numeric;
begin
  if not has_role(v_c,'admin') then raise exception 'Forbidden'; end if;
  select * into v_s from settlement_requests where id = p_id for update;
  if not found then raise exception 'Not found'; end if;
  if v_s.status not in ('requested','in_review') then raise exception 'Cannot approve from status %', v_s.status; end if;
  if p_approved_amount is null or p_approved_amount <= 0 or p_approved_amount > v_s.requested_amount then
    raise exception 'Invalid approved amount';
  end if;
  -- Release any unapproved portion back to available
  v_diff := v_s.requested_amount - p_approved_amount;
  if v_diff > 0 then
    update merchant_balances
      set held_balance = held_balance - v_diff,
          available_balance = available_balance + v_diff,
          updated_at = now()
      where merchant_id = v_s.merchant_id and token_symbol = v_s.token_symbol;
  end if;
  update settlement_requests set status='approved', approved_amount=p_approved_amount,
    compliance_notes=coalesce(p_notes, compliance_notes), reviewed_by=v_c, reviewed_at=now()
    where id = p_id;
  insert into notifications(user_id,title,message,type)
    select m.owner_user_id,'Settlement approved','Your settlement was approved for ' || p_approved_amount || ' ' || v_s.token_symbol::text,'success'
    from merchants m where m.id = v_s.merchant_id;
  insert into admin_audit_logs(admin_user_id,action,target_table,target_id,details)
    values (v_c,'approve_settlement','settlement_requests',p_id,jsonb_build_object('amount',p_approved_amount));
end $$;

CREATE OR REPLACE FUNCTION public.admin_reject_settlement(p_id uuid, p_reason text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
declare v_c uuid := auth.uid(); v_s record;
begin
  if not has_role(v_c,'admin') then raise exception 'Forbidden'; end if;
  select * into v_s from settlement_requests where id = p_id for update;
  if not found then raise exception 'Not found'; end if;
  if v_s.status in ('paid','cancelled','rejected') then raise exception 'Already finalized'; end if;
  -- Release held back to available
  update merchant_balances
    set held_balance = greatest(0, held_balance - v_s.requested_amount),
        available_balance = available_balance + v_s.requested_amount,
        updated_at = now()
    where merchant_id = v_s.merchant_id and token_symbol = v_s.token_symbol;
  update settlement_requests set status='rejected', rejection_reason=p_reason, reviewed_by=v_c, reviewed_at=now()
    where id = p_id;
  insert into notifications(user_id,title,message,type)
    select m.owner_user_id,'Settlement rejected', coalesce(p_reason,'Your settlement was rejected.'),'warning'
    from merchants m where m.id = v_s.merchant_id;
  insert into admin_audit_logs(admin_user_id,action,target_table,target_id,details)
    values (v_c,'reject_settlement','settlement_requests',p_id,jsonb_build_object('reason',p_reason));
end $$;

CREATE OR REPLACE FUNCTION public.admin_mark_settlement_paid(p_id uuid, p_reference text, p_notes text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
declare v_c uuid := auth.uid(); v_s record; v_amt numeric;
begin
  if not has_role(v_c,'admin') then raise exception 'Forbidden'; end if;
  select * into v_s from settlement_requests where id = p_id for update;
  if not found then raise exception 'Not found'; end if;
  if v_s.status <> 'approved' then raise exception 'Must be approved first'; end if;
  v_amt := coalesce(v_s.approved_amount, v_s.requested_amount);
  -- Remove from held (manual payout outside system)
  update merchant_balances
    set held_balance = greatest(0, held_balance - v_amt), updated_at = now()
    where merchant_id = v_s.merchant_id and token_symbol = v_s.token_symbol;
  update settlement_requests set status='paid', payment_reference=p_reference,
    compliance_notes=coalesce(p_notes, compliance_notes), paid_by=v_c, paid_at=now()
    where id = p_id;
  insert into notifications(user_id,title,message,type)
    select m.owner_user_id,'Settlement paid','Your settlement of ' || v_amt || ' ' || v_s.token_symbol::text || ' has been paid.','success'
    from merchants m where m.id = v_s.merchant_id;
  insert into admin_audit_logs(admin_user_id,action,target_table,target_id,details)
    values (v_c,'mark_settlement_paid','settlement_requests',p_id,jsonb_build_object('reference',p_reference,'amount',v_amt));
end $$;

CREATE OR REPLACE FUNCTION public.admin_hold_merchant_balance(p_merchant_id uuid, p_token token_symbol, p_amount numeric, p_reason text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
declare v_c uuid := auth.uid();
begin
  if not has_role(v_c,'admin') then raise exception 'Forbidden'; end if;
  perform _ensure_merchant_balance(p_merchant_id, p_token);
  update merchant_balances
    set available_balance = available_balance - p_amount,
        held_balance = held_balance + p_amount, updated_at = now()
    where merchant_id = p_merchant_id and token_symbol = p_token
      and available_balance >= p_amount;
  if not found then raise exception 'Insufficient available balance to hold'; end if;
  insert into notifications(user_id,title,message,type)
    select m.owner_user_id,'Balance placed on hold', coalesce(p_reason,'Admin placed balance on hold.'),'warning'
    from merchants m where m.id = p_merchant_id;
  insert into admin_audit_logs(admin_user_id,action,target_table,target_id,details)
    values (v_c,'hold_merchant_balance','merchant_balances',p_merchant_id,
      jsonb_build_object('token',p_token,'amount',p_amount,'reason',p_reason));
end $$;

CREATE OR REPLACE FUNCTION public.admin_release_merchant_balance(p_merchant_id uuid, p_token token_symbol, p_amount numeric, p_reason text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
declare v_c uuid := auth.uid();
begin
  if not has_role(v_c,'admin') then raise exception 'Forbidden'; end if;
  update merchant_balances
    set held_balance = held_balance - p_amount,
        available_balance = available_balance + p_amount, updated_at = now()
    where merchant_id = p_merchant_id and token_symbol = p_token
      and held_balance >= p_amount;
  if not found then raise exception 'Insufficient held balance'; end if;
  insert into notifications(user_id,title,message,type)
    select m.owner_user_id,'Balance released', coalesce(p_reason,'Held balance was released.'),'success'
    from merchants m where m.id = p_merchant_id;
  insert into admin_audit_logs(admin_user_id,action,target_table,target_id,details)
    values (v_c,'release_merchant_balance','merchant_balances',p_merchant_id,
      jsonb_build_object('token',p_token,'amount',p_amount,'reason',p_reason));
end $$;

CREATE OR REPLACE FUNCTION public.log_report_export(
  p_report_type text, p_date_from timestamptz, p_date_to timestamptz,
  p_filters jsonb, p_file_name text, p_row_count integer
) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
declare v_c uuid := auth.uid(); v_id uuid;
begin
  if not has_role(v_c,'admin') then raise exception 'Forbidden'; end if;
  insert into report_exports(admin_user_id,report_type,date_from,date_to,filters,file_name,row_count)
    values (v_c,p_report_type,p_date_from,p_date_to,coalesce(p_filters,'{}'::jsonb),p_file_name,coalesce(p_row_count,0))
    returning id into v_id;
  insert into admin_audit_logs(admin_user_id,action,target_table,target_id,details)
    values (v_c,'export_report','report_exports',v_id,
      jsonb_build_object('type',p_report_type,'rows',p_row_count,'file',p_file_name));
  return v_id;
end $$;

-- =============== BACKFILL existing merchant balances from token_transactions ===============
INSERT INTO merchant_balances(merchant_id, token_symbol, available_balance, lifetime_volume)
SELECT m.id, tt.token,
       COALESCE(SUM(tt.amount) FILTER (WHERE tt.tx_type = 'merchant_settlement'), 0)
         + COALESCE(SUM(tt.amount) FILTER (WHERE tt.tx_type = 'refund_debit'), 0),
       COALESCE(SUM(tt.amount) FILTER (WHERE tt.tx_type = 'merchant_settlement'), 0)
FROM merchants m
JOIN wallets w ON w.user_id = m.owner_user_id
JOIN token_transactions tt ON tt.wallet_id = w.id
WHERE tt.tx_type IN ('merchant_settlement','refund_debit')
GROUP BY m.id, tt.token
ON CONFLICT (merchant_id, token_symbol) DO NOTHING;
