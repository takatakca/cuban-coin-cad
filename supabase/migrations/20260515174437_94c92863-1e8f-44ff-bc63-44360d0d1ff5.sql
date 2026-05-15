
-- =========================================================
-- PHASE 4: Conversions, Refunds, Disputes
-- =========================================================

-- ---------- ENUMS ----------
do $$ begin
  create type conversion_status as enum ('pending','completed','failed','reversed');
exception when duplicate_object then null; end $$;

do $$ begin
  create type refund_status as enum ('requested','approved','rejected','completed');
exception when duplicate_object then null; end $$;

do $$ begin
  create type dispute_status as enum ('open','merchant_responded','admin_review','resolved','rejected');
exception when duplicate_object then null; end $$;

-- Extend token_tx_type if values missing (safe additions)
do $$ begin
  alter type tx_type add value if not exists 'conversion_debit';
exception when others then null; end $$;
do $$ begin
  alter type tx_type add value if not exists 'conversion_credit';
exception when others then null; end $$;
do $$ begin
  alter type tx_type add value if not exists 'refund_credit';
exception when others then null; end $$;
do $$ begin
  alter type tx_type add value if not exists 'refund_debit';
exception when others then null; end $$;

-- ---------- APP SETTINGS ----------
create table if not exists public.app_settings (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now(),
  updated_by uuid
);
alter table public.app_settings enable row level security;

drop policy if exists "anyone reads settings" on public.app_settings;
create policy "anyone reads settings" on public.app_settings
  for select using (true);

drop policy if exists "admins manage settings" on public.app_settings;
create policy "admins manage settings" on public.app_settings
  for all using (has_role(auth.uid(),'admin'))
  with check (has_role(auth.uid(),'admin'));

insert into public.app_settings(key,value) values
  ('cct_to_ccpt_rate', to_jsonb(1.0)),
  ('ccpt_conversion_enabled', to_jsonb(true)),
  ('max_daily_conversion', to_jsonb(100000)),
  ('refund_approval_required', to_jsonb(true)),
  ('dispute_auto_escalate_hours', to_jsonb(72))
on conflict (key) do nothing;

-- Ensure CCPT balance row exists for every wallet
insert into public.wallet_balances (wallet_id, token, balance)
  select w.id, 'CCPT'::token_symbol, 0
  from public.wallets w
  where not exists (
    select 1 from public.wallet_balances wb
    where wb.wallet_id = w.id and wb.token = 'CCPT'
  );

-- Patch handle_new_user (already creates CCPT row, but ensure for new wallets going forward)
-- (no change needed; existing handle_new_user already inserts CCPT row)

-- ---------- TOKEN CONVERSIONS ----------
create table if not exists public.token_conversions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  from_token token_symbol not null,
  to_token token_symbol not null,
  from_amount numeric not null check (from_amount > 0),
  to_amount numeric not null check (to_amount > 0),
  conversion_rate numeric not null,
  status conversion_status not null default 'pending',
  idempotency_key text,
  reason text,
  created_at timestamptz not null default now(),
  completed_at timestamptz,
  reversed_at timestamptz,
  unique (user_id, idempotency_key)
);
alter table public.token_conversions enable row level security;

drop policy if exists "view own conversions" on public.token_conversions;
create policy "view own conversions" on public.token_conversions
  for select using (user_id = auth.uid() or has_role(auth.uid(),'admin'));

drop policy if exists "admins manage conversions" on public.token_conversions;
create policy "admins manage conversions" on public.token_conversions
  for all using (has_role(auth.uid(),'admin'))
  with check (has_role(auth.uid(),'admin'));

-- ---------- CONVERT CCT -> CCPT RPC ----------
create or replace function public.convert_cct_to_ccpt(p_amount numeric, p_idempotency_key text)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user uuid := auth.uid();
  v_wallet uuid;
  v_balance numeric;
  v_rate numeric;
  v_enabled boolean;
  v_max_daily numeric;
  v_today numeric;
  v_to_amount numeric;
  v_kyc record;
  v_id uuid;
  v_existing uuid;
begin
  if v_user is null then raise exception 'Not authenticated'; end if;
  if p_amount is null or p_amount <= 0 then raise exception 'Invalid amount'; end if;
  if p_idempotency_key is null or length(p_idempotency_key) < 6 then
    raise exception 'Idempotency key required';
  end if;

  -- Idempotency: return existing row if any
  select id into v_existing from public.token_conversions
    where user_id = v_user and idempotency_key = p_idempotency_key;
  if v_existing is not null then return v_existing; end if;

  -- Risk gate
  select * into v_kyc from public.kyc_cases where user_id = v_user;
  if v_kyc.risk_level = 'blocked' then
    perform public.record_fraud_event(v_user,'blocked_conversion','high',null,null,
      jsonb_build_object('amount',p_amount));
    raise exception 'Account is blocked';
  end if;

  -- Settings
  select coalesce((value)::text::boolean,true) into v_enabled
    from public.app_settings where key='ccpt_conversion_enabled';
  if not coalesce(v_enabled,true) then raise exception 'Conversion disabled'; end if;

  select coalesce((value)::text::numeric,1) into v_rate
    from public.app_settings where key='cct_to_ccpt_rate';
  if v_rate is null or v_rate <= 0 then v_rate := 1; end if;

  select coalesce((value)::text::numeric,100000) into v_max_daily
    from public.app_settings where key='max_daily_conversion';

  select coalesce(sum(from_amount),0) into v_today
    from public.token_conversions
    where user_id = v_user
      and status in ('pending','completed')
      and created_at >= date_trunc('day', now());
  if v_today + p_amount > v_max_daily then
    raise exception 'Daily conversion limit exceeded';
  end if;

  -- Wallet + balance lock
  select id into v_wallet from public.wallets where user_id = v_user;
  if v_wallet is null then raise exception 'No wallet'; end if;

  select balance into v_balance from public.wallet_balances
    where wallet_id = v_wallet and token = 'CCT' for update;
  if v_balance is null or v_balance < p_amount then
    raise exception 'Insufficient CCT balance';
  end if;

  v_to_amount := p_amount * v_rate;

  -- Ensure CCPT row exists
  insert into public.wallet_balances(wallet_id,token,balance) values (v_wallet,'CCPT',0)
    on conflict do nothing;

  update public.wallet_balances set balance = balance - p_amount, updated_at = now()
    where wallet_id = v_wallet and token = 'CCT';
  update public.wallet_balances set balance = balance + v_to_amount, updated_at = now()
    where wallet_id = v_wallet and token = 'CCPT';

  insert into public.token_conversions(user_id,from_token,to_token,from_amount,to_amount,
    conversion_rate,status,idempotency_key,completed_at)
    values (v_user,'CCT','CCPT',p_amount,v_to_amount,v_rate,'completed',p_idempotency_key,now())
    returning id into v_id;

  insert into public.token_transactions(wallet_id,token,amount,tx_type,memo)
    values (v_wallet,'CCT',-p_amount,'conversion_debit','CCT→CCPT conversion');
  insert into public.token_transactions(wallet_id,token,amount,tx_type,memo)
    values (v_wallet,'CCPT',v_to_amount,'conversion_credit','CCT→CCPT conversion');

  insert into public.notifications(user_id,title,message,type)
    values (v_user,'Conversion completed',
      'Converted ' || p_amount || ' CCT to ' || v_to_amount || ' CCPT.','success');

  return v_id;
end; $$;

-- ---------- UPDATE PURCHASE_PRODUCT TO SUPPORT CCPT ----------
create or replace function public.purchase_product(
  p_product_id uuid,
  p_quantity integer default 1,
  p_token token_symbol default 'CCT'
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user uuid := auth.uid();
  v_product record; v_merchant record;
  v_wallet_id uuid; v_balance numeric; v_total numeric; v_order_id uuid;
  v_kyc record;
  v_token token_symbol;
begin
  if v_user is null then raise exception 'Not authenticated'; end if;
  if p_quantity < 1 then raise exception 'Invalid quantity'; end if;

  select * into v_kyc from public.kyc_cases where user_id = v_user;
  if v_kyc.risk_level = 'blocked' then
    perform public.record_fraud_event(v_user,'blocked_checkout','high',null,null,
      jsonb_build_object('product_id',p_product_id));
    raise exception 'Account is blocked';
  end if;

  select * into v_product from public.products where id=p_product_id and active=true;
  if not found then raise exception 'Product not available'; end if;

  select * into v_merchant from public.merchants where id=v_product.merchant_id and status='approved';
  if not found then raise exception 'Merchant not available'; end if;
  if v_merchant.risk_level = 'blocked' then raise exception 'Merchant is blocked'; end if;

  -- Cuba enforcement: must be approved for Cuba redemption AND paid in CCPT
  if v_merchant.country = 'CU' then
    if v_merchant.cuba_redemption_allowed = false then
      raise exception 'Merchant not approved for Cuba redemption';
    end if;
    v_token := 'CCPT';
  else
    v_token := coalesce(p_token, 'CCT');
  end if;

  v_total := v_product.price_cct * p_quantity;

  select id into v_wallet_id from public.wallets where user_id = v_user;
  if v_wallet_id is null then raise exception 'No wallet'; end if;

  select balance into v_balance from public.wallet_balances
    where wallet_id = v_wallet_id and token = v_token for update;
  if v_balance is null or v_balance < v_total then
    raise exception 'Insufficient % balance', v_token;
  end if;

  update public.wallet_balances set balance = balance - v_total, updated_at = now()
    where wallet_id = v_wallet_id and token = v_token;

  insert into public.orders(customer_user_id,merchant_id,total_cct,status)
    values (v_user, v_merchant.id, v_total, 'paid') returning id into v_order_id;
  insert into public.order_items(order_id,product_id,quantity,unit_price_cct)
    values (v_order_id, v_product.id, p_quantity, v_product.price_cct);
  insert into public.token_transactions(wallet_id,token,amount,tx_type,related_order_id,memo)
    values (v_wallet_id, v_token, -v_total, 'marketplace_spend', v_order_id, v_product.title);

  declare v_mw uuid;
  begin
    select id into v_mw from public.wallets where user_id = v_merchant.owner_user_id;
    if v_mw is not null then
      insert into public.wallet_balances(wallet_id,token,balance) values (v_mw,v_token,0)
        on conflict do nothing;
      update public.wallet_balances set balance = balance + v_total, updated_at = now()
        where wallet_id = v_mw and token = v_token;
      insert into public.token_transactions(wallet_id,token,amount,tx_type,related_order_id,memo)
        values (v_mw, v_token, v_total, 'merchant_settlement', v_order_id, v_product.title);
    end if;
  end;
  return v_order_id;
end; $$;

-- ---------- REFUNDS ----------
create table if not exists public.refunds (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null,
  user_id uuid not null,
  merchant_id uuid not null,
  token_symbol token_symbol not null default 'CCT',
  amount numeric not null check (amount > 0),
  reason text,
  status refund_status not null default 'requested',
  requested_by uuid not null,
  reviewed_by uuid,
  merchant_notes text,
  admin_notes text,
  created_at timestamptz not null default now(),
  reviewed_at timestamptz,
  completed_at timestamptz
);
alter table public.refunds enable row level security;

drop policy if exists "view own refunds" on public.refunds;
create policy "view own refunds" on public.refunds
  for select using (
    user_id = auth.uid()
    or exists (select 1 from public.merchants m where m.id = refunds.merchant_id and m.owner_user_id = auth.uid())
    or has_role(auth.uid(),'admin')
  );

drop policy if exists "customer create refund" on public.refunds;
create policy "customer create refund" on public.refunds
  for insert with check (user_id = auth.uid() and requested_by = auth.uid());

drop policy if exists "merchant updates refund notes" on public.refunds;
create policy "merchant updates refund notes" on public.refunds
  for update using (
    exists (select 1 from public.merchants m where m.id = refunds.merchant_id and m.owner_user_id = auth.uid())
  );

drop policy if exists "admins manage refunds" on public.refunds;
create policy "admins manage refunds" on public.refunds
  for all using (has_role(auth.uid(),'admin'))
  with check (has_role(auth.uid(),'admin'));

-- Refund RPCs
create or replace function public.request_refund(p_order_id uuid, p_amount numeric, p_reason text)
returns uuid
language plpgsql security definer set search_path = public as $$
declare v_user uuid := auth.uid(); v_order record; v_existing int; v_id uuid;
        v_token token_symbol;
begin
  if v_user is null then raise exception 'Not authenticated'; end if;
  select * into v_order from public.orders where id = p_order_id;
  if not found or v_order.customer_user_id <> v_user then raise exception 'Order not found'; end if;
  if p_amount is null or p_amount <= 0 or p_amount > v_order.total_cct then
    raise exception 'Invalid refund amount';
  end if;
  select count(*) into v_existing from public.refunds
    where order_id = p_order_id and status in ('requested','approved','completed');
  if v_existing > 0 then raise exception 'A refund is already in progress for this order'; end if;

  -- Pick token from the original spend transaction (default CCT)
  select tt.token into v_token from public.token_transactions tt
    where tt.related_order_id = p_order_id and tt.tx_type = 'marketplace_spend'
    order by tt.created_at limit 1;
  if v_token is null then v_token := 'CCT'; end if;

  insert into public.refunds(order_id,user_id,merchant_id,token_symbol,amount,reason,requested_by)
    values (p_order_id, v_user, v_order.merchant_id, v_token, p_amount, p_reason, v_user)
    returning id into v_id;

  insert into public.notifications(user_id,title,message,type)
    values (v_user,'Refund requested','Your refund request was submitted.','info');

  -- Notify merchant owner
  insert into public.notifications(user_id,title,message,type)
    select m.owner_user_id,'Refund requested','A customer requested a refund.','warning'
    from public.merchants m where m.id = v_order.merchant_id;

  return v_id;
end; $$;

create or replace function public.merchant_note_refund(p_refund_id uuid, p_notes text)
returns void language plpgsql security definer set search_path = public as $$
declare v_user uuid := auth.uid();
begin
  if v_user is null then raise exception 'Not authenticated'; end if;
  if not exists (
    select 1 from public.refunds r join public.merchants m on m.id = r.merchant_id
    where r.id = p_refund_id and m.owner_user_id = v_user
  ) then raise exception 'Forbidden'; end if;
  update public.refunds set merchant_notes = p_notes where id = p_refund_id;
end; $$;

create or replace function public.approve_refund(p_refund_id uuid, p_admin_notes text)
returns void language plpgsql security definer set search_path = public as $$
declare v_caller uuid := auth.uid(); v_r record; v_wallet uuid; v_mwallet uuid;
begin
  if not has_role(v_caller,'admin') then raise exception 'Forbidden'; end if;
  select * into v_r from public.refunds where id = p_refund_id for update;
  if not found then raise exception 'Refund not found'; end if;
  if v_r.status not in ('requested') then raise exception 'Already processed'; end if;

  select id into v_wallet from public.wallets where user_id = v_r.user_id;
  if v_wallet is null then raise exception 'No wallet'; end if;

  insert into public.wallet_balances(wallet_id,token,balance) values (v_wallet,v_r.token_symbol,0)
    on conflict do nothing;
  update public.wallet_balances set balance = balance + v_r.amount, updated_at = now()
    where wallet_id = v_wallet and token = v_r.token_symbol;
  insert into public.token_transactions(wallet_id,token,amount,tx_type,related_order_id,memo)
    values (v_wallet, v_r.token_symbol, v_r.amount, 'refund_credit', v_r.order_id, 'Refund approved');

  -- Debit merchant if balance present
  select w.id into v_mwallet from public.merchants m join public.wallets w on w.user_id = m.owner_user_id
    where m.id = v_r.merchant_id;
  if v_mwallet is not null then
    insert into public.wallet_balances(wallet_id,token,balance) values (v_mwallet,v_r.token_symbol,0)
      on conflict do nothing;
    update public.wallet_balances set balance = balance - v_r.amount, updated_at = now()
      where wallet_id = v_mwallet and token = v_r.token_symbol;
    insert into public.token_transactions(wallet_id,token,amount,tx_type,related_order_id,memo)
      values (v_mwallet, v_r.token_symbol, -v_r.amount, 'refund_debit', v_r.order_id, 'Refund debit');
  end if;

  update public.refunds set status='completed', reviewed_by=v_caller, reviewed_at=now(),
    completed_at=now(), admin_notes=p_admin_notes where id = p_refund_id;
  update public.orders set status='refunded', updated_at=now() where id = v_r.order_id;

  insert into public.notifications(user_id,title,message,type)
    values (v_r.user_id,'Refund approved',
      'Your refund of ' || v_r.amount || ' ' || v_r.token_symbol || ' was credited.','success');

  insert into public.admin_audit_logs(admin_user_id,action,target_table,target_id,details)
    values (v_caller,'approve_refund','refunds',p_refund_id,
      jsonb_build_object('amount',v_r.amount,'token',v_r.token_symbol));
end; $$;

create or replace function public.reject_refund(p_refund_id uuid, p_admin_notes text)
returns void language plpgsql security definer set search_path = public as $$
declare v_caller uuid := auth.uid(); v_r record;
begin
  if not has_role(v_caller,'admin') then raise exception 'Forbidden'; end if;
  select * into v_r from public.refunds where id = p_refund_id;
  if not found then raise exception 'Refund not found'; end if;
  update public.refunds set status='rejected', reviewed_by=v_caller, reviewed_at=now(),
    admin_notes=p_admin_notes where id = p_refund_id;
  insert into public.notifications(user_id,title,message,type)
    values (v_r.user_id,'Refund rejected', coalesce(p_admin_notes,'Your refund was not approved.'),'warning');
  insert into public.admin_audit_logs(admin_user_id,action,target_table,target_id,details)
    values (v_caller,'reject_refund','refunds',p_refund_id,jsonb_build_object('notes',p_admin_notes));
end; $$;

-- ---------- DISPUTES ----------
create table if not exists public.disputes (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null,
  user_id uuid not null,
  merchant_id uuid not null,
  status dispute_status not null default 'open',
  reason text,
  customer_message text,
  merchant_response text,
  admin_resolution text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  resolved_at timestamptz
);
alter table public.disputes enable row level security;

drop policy if exists "view own disputes" on public.disputes;
create policy "view own disputes" on public.disputes
  for select using (
    user_id = auth.uid()
    or exists (select 1 from public.merchants m where m.id = disputes.merchant_id and m.owner_user_id = auth.uid())
    or has_role(auth.uid(),'admin')
  );

drop policy if exists "customer create dispute" on public.disputes;
create policy "customer create dispute" on public.disputes
  for insert with check (user_id = auth.uid());

drop policy if exists "merchant respond dispute" on public.disputes;
create policy "merchant respond dispute" on public.disputes
  for update using (
    exists (select 1 from public.merchants m where m.id = disputes.merchant_id and m.owner_user_id = auth.uid())
  );

drop policy if exists "admins manage disputes" on public.disputes;
create policy "admins manage disputes" on public.disputes
  for all using (has_role(auth.uid(),'admin'))
  with check (has_role(auth.uid(),'admin'));

create or replace function public.open_dispute(p_order_id uuid, p_reason text, p_message text)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_user uuid := auth.uid(); v_order record; v_id uuid; v_existing int;
begin
  if v_user is null then raise exception 'Not authenticated'; end if;
  select * into v_order from public.orders where id = p_order_id;
  if not found or v_order.customer_user_id <> v_user then raise exception 'Order not found'; end if;
  select count(*) into v_existing from public.disputes
    where order_id = p_order_id and status in ('open','merchant_responded','admin_review');
  if v_existing > 0 then raise exception 'Dispute already open'; end if;

  insert into public.disputes(order_id,user_id,merchant_id,reason,customer_message)
    values (p_order_id, v_user, v_order.merchant_id, p_reason, p_message)
    returning id into v_id;
  update public.orders set status='disputed', updated_at=now() where id = p_order_id;

  insert into public.notifications(user_id,title,message,type)
    values (v_user,'Dispute opened','Your dispute has been opened.','info');
  insert into public.notifications(user_id,title,message,type)
    select m.owner_user_id,'Dispute opened','A customer opened a dispute on an order.','warning'
    from public.merchants m where m.id = v_order.merchant_id;
  return v_id;
end; $$;

create or replace function public.merchant_respond_dispute(p_dispute_id uuid, p_response text)
returns void language plpgsql security definer set search_path = public as $$
declare v_user uuid := auth.uid(); v_d record;
begin
  if v_user is null then raise exception 'Not authenticated'; end if;
  select * into v_d from public.disputes where id = p_dispute_id;
  if not found then raise exception 'Dispute not found'; end if;
  if not exists (select 1 from public.merchants m where m.id = v_d.merchant_id and m.owner_user_id = v_user) then
    raise exception 'Forbidden';
  end if;
  update public.disputes set merchant_response = p_response, status='merchant_responded',
    updated_at = now() where id = p_dispute_id;
  insert into public.notifications(user_id,title,message,type)
    values (v_d.user_id,'Merchant responded','The merchant responded to your dispute.','info');
end; $$;

create or replace function public.resolve_dispute(p_dispute_id uuid, p_status dispute_status, p_resolution text)
returns void language plpgsql security definer set search_path = public as $$
declare v_caller uuid := auth.uid(); v_d record;
begin
  if not has_role(v_caller,'admin') then raise exception 'Forbidden'; end if;
  if p_status not in ('resolved','rejected','admin_review') then
    raise exception 'Invalid status';
  end if;
  select * into v_d from public.disputes where id = p_dispute_id;
  if not found then raise exception 'Dispute not found'; end if;
  update public.disputes set status = p_status, admin_resolution = p_resolution,
    updated_at = now(), resolved_at = case when p_status in ('resolved','rejected') then now() else null end
    where id = p_dispute_id;
  insert into public.notifications(user_id,title,message,type)
    values (v_d.user_id,'Dispute ' || p_status::text,
      coalesce(p_resolution,'Admin updated your dispute.'),
      case when p_status='resolved' then 'success'::notification_type
           when p_status='rejected' then 'warning'::notification_type
           else 'info'::notification_type end);
  insert into public.admin_audit_logs(admin_user_id,action,target_table,target_id,details)
    values (v_caller,'resolve_dispute','disputes',p_dispute_id,
      jsonb_build_object('status',p_status,'resolution',p_resolution));
end; $$;

-- Admin settings setter
create or replace function public.set_app_setting(p_key text, p_value jsonb)
returns void language plpgsql security definer set search_path = public as $$
declare v_caller uuid := auth.uid();
begin
  if not has_role(v_caller,'admin') then raise exception 'Forbidden'; end if;
  insert into public.app_settings(key,value,updated_by,updated_at)
    values (p_key,p_value,v_caller,now())
  on conflict (key) do update set value = excluded.value, updated_by = v_caller, updated_at = now();
  insert into public.admin_audit_logs(admin_user_id,action,target_table,target_id,details)
    values (v_caller,'set_setting','app_settings',null,jsonb_build_object('key',p_key,'value',p_value));
end; $$;
