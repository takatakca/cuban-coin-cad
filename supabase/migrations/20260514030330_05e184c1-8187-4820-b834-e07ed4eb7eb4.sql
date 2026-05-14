
-- Profiles: phone + email verification
alter table public.profiles
  add column if not exists preferred_phone text,
  add column if not exists phone_verified boolean not null default false,
  add column if not exists phone_verified_at timestamptz,
  add column if not exists email_verified boolean not null default false;

-- Fraud severity enum
do $$ begin
  create type fraud_severity as enum ('low','medium','high','critical');
exception when duplicate_object then null; end $$;

do $$ begin
  create type fraud_status as enum ('open','reviewed','dismissed');
exception when duplicate_object then null; end $$;

create table if not exists public.fraud_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid,
  event_type text not null,
  severity fraud_severity not null default 'low',
  ip_address text,
  user_agent text,
  metadata jsonb default '{}'::jsonb,
  status fraud_status not null default 'open',
  created_at timestamptz not null default now(),
  reviewed_by uuid,
  reviewed_at timestamptz,
  review_notes text
);

alter table public.fraud_events enable row level security;

drop policy if exists "view own fraud events" on public.fraud_events;
create policy "view own fraud events" on public.fraud_events
  for select using (user_id = auth.uid() or has_role(auth.uid(),'admin'));

drop policy if exists "admins manage fraud events" on public.fraud_events;
create policy "admins manage fraud events" on public.fraud_events
  for all using (has_role(auth.uid(),'admin')) with check (has_role(auth.uid(),'admin'));

create index if not exists idx_fraud_events_user on public.fraud_events(user_id);
create index if not exists idx_fraud_events_status on public.fraud_events(status);

-- Notifications
do $$ begin
  create type notification_type as enum ('info','success','warning','danger');
exception when duplicate_object then null; end $$;

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  title text not null,
  message text,
  type notification_type not null default 'info',
  read_at timestamptz,
  created_at timestamptz not null default now()
);

alter table public.notifications enable row level security;

drop policy if exists "view own notifications" on public.notifications;
create policy "view own notifications" on public.notifications
  for select using (user_id = auth.uid() or has_role(auth.uid(),'admin'));

drop policy if exists "update own notifications" on public.notifications;
create policy "update own notifications" on public.notifications
  for update using (user_id = auth.uid());

drop policy if exists "admins manage notifications" on public.notifications;
create policy "admins manage notifications" on public.notifications
  for all using (has_role(auth.uid(),'admin')) with check (has_role(auth.uid(),'admin'));

create index if not exists idx_notifications_user on public.notifications(user_id, created_at desc);

-- Function: record fraud event (security definer so backend can write)
create or replace function public.record_fraud_event(
  p_user_id uuid,
  p_event_type text,
  p_severity fraud_severity,
  p_ip text,
  p_ua text,
  p_metadata jsonb
) returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare v_id uuid;
begin
  insert into public.fraud_events(user_id,event_type,severity,ip_address,user_agent,metadata)
  values (p_user_id,p_event_type,p_severity,p_ip,p_ua,coalesce(p_metadata,'{}'::jsonb))
  returning id into v_id;

  -- High/critical also create a compliance flag
  if p_severity in ('high','critical') and p_user_id is not null then
    insert into public.compliance_flags(user_id, flag_type, severity, title, description)
    values (p_user_id, p_event_type,
      case p_severity when 'critical' then 'critical'::flag_severity else 'high'::flag_severity end,
      'Fraud event: ' || p_event_type,
      coalesce(p_metadata::text,''));
  end if;
  return v_id;
end; $$;

-- Function: create notification (security definer)
create or replace function public.create_notification(
  p_user_id uuid,
  p_title text,
  p_message text,
  p_type notification_type
) returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare v_id uuid;
begin
  insert into public.notifications(user_id,title,message,type)
  values (p_user_id,p_title,p_message,coalesce(p_type,'info'))
  returning id into v_id;
  return v_id;
end; $$;

create or replace function public.mark_notification_read(p_id uuid)
returns void language plpgsql security definer set search_path=public as $$
begin
  update public.notifications set read_at = now()
  where id = p_id and user_id = auth.uid();
end; $$;

create or replace function public.mark_all_notifications_read()
returns void language plpgsql security definer set search_path=public as $$
begin
  update public.notifications set read_at = now()
  where user_id = auth.uid() and read_at is null;
end; $$;

-- Phone verified marker (server-fn calls after Twilio confirms)
create or replace function public.mark_phone_verified(p_user_id uuid, p_phone text)
returns void language plpgsql security definer set search_path=public as $$
begin
  update public.profiles
    set preferred_phone = p_phone, phone = coalesce(phone, p_phone),
        phone_verified = true, phone_verified_at = now(), updated_at = now()
    where id = p_user_id;
  insert into public.notifications(user_id,title,message,type)
    values (p_user_id,'Phone verified','Your phone number has been verified.','success');
end; $$;

-- Mirror auth email_confirmed_at to profiles.email_verified on each login via trigger
create or replace function public.sync_email_verified()
returns trigger language plpgsql security definer set search_path=public as $$
begin
  update public.profiles
    set email_verified = (new.email_confirmed_at is not null)
    where id = new.id;
  return new;
end; $$;

drop trigger if exists trg_sync_email_verified on auth.users;
create trigger trg_sync_email_verified
  after update of email_confirmed_at on auth.users
  for each row execute function public.sync_email_verified();

-- Admin: block/unblock user
create or replace function public.set_user_blocked(p_user_id uuid, p_blocked boolean, p_reason text)
returns void language plpgsql security definer set search_path=public as $$
declare v_caller uuid := auth.uid();
begin
  if not has_role(v_caller,'admin') then raise exception 'Forbidden'; end if;
  update public.kyc_cases
    set risk_level = case when p_blocked then 'blocked'::risk_level else 'low'::risk_level end
    where user_id = p_user_id;
  insert into public.notifications(user_id,title,message,type)
    values (p_user_id,
      case when p_blocked then 'Account restricted' else 'Account restriction removed' end,
      coalesce(p_reason,''),
      case when p_blocked then 'danger'::notification_type else 'info'::notification_type end);
  insert into public.admin_audit_logs(admin_user_id,action,target_table,target_id,details)
    values (v_caller, case when p_blocked then 'block_user' else 'unblock_user' end,
      'kyc_cases', p_user_id, jsonb_build_object('reason',p_reason));
end; $$;

-- Admin: review fraud event
create or replace function public.review_fraud_event(p_id uuid, p_status fraud_status, p_notes text)
returns void language plpgsql security definer set search_path=public as $$
declare v_caller uuid := auth.uid();
begin
  if not has_role(v_caller,'admin') then raise exception 'Forbidden'; end if;
  update public.fraud_events
    set status = p_status, reviewed_by = v_caller, reviewed_at = now(), review_notes = p_notes
    where id = p_id;
  insert into public.admin_audit_logs(admin_user_id,action,target_table,target_id,details)
    values (v_caller,'review_fraud_event','fraud_events',p_id, jsonb_build_object('status',p_status));
end; $$;

-- Patch confirm_deposit to notify user on success
create or replace function public.confirm_deposit(p_deposit_id uuid)
returns void language plpgsql security definer set search_path=public as $$
declare
  v_caller uuid := auth.uid();
  v_dep record;
  v_wallet_id uuid;
begin
  if not public.has_role(v_caller,'admin') then raise exception 'Forbidden'; end if;
  select * into v_dep from public.fiat_deposits where id = p_deposit_id for update;
  if not found then raise exception 'Deposit not found'; end if;
  if v_dep.status = 'confirmed' then return; end if;

  select id into v_wallet_id from public.wallets where user_id = v_dep.user_id;
  if v_wallet_id is null then raise exception 'No wallet'; end if;

  update public.wallet_balances
    set balance = balance + v_dep.token_amount, updated_at = now()
    where wallet_id = v_wallet_id and token = v_dep.token;

  update public.fiat_deposits
    set status = 'confirmed', confirmed_by = v_caller, confirmed_at = now()
    where id = p_deposit_id;

  insert into public.token_transactions(wallet_id,token,amount,tx_type,related_deposit_id,memo)
    values (v_wallet_id, v_dep.token, v_dep.token_amount, 'purchase_credit', v_dep.id,
      'Interac deposit ' || v_dep.reference_code);

  insert into public.notifications(user_id,title,message,type)
    values (v_dep.user_id,'Deposit confirmed',
      'Your deposit ' || v_dep.reference_code || ' was credited: ' || v_dep.token_amount || ' ' || v_dep.token,
      'success');

  insert into public.admin_audit_logs(admin_user_id,action,target_table,target_id,details)
    values (v_caller,'confirm_deposit','fiat_deposits',p_deposit_id,
      jsonb_build_object('amount',v_dep.token_amount));
end; $$;

-- Patch approve/reject KYC and merchant to notify
create or replace function public.approve_kyc_case(p_kyc_case_id uuid)
returns void language plpgsql security definer set search_path=public as $$
declare v_caller uuid := auth.uid(); v_user uuid;
begin
  if not has_role(v_caller,'admin') then raise exception 'Forbidden'; end if;
  update public.kyc_cases set status='approved', reviewed_at=now(), reviewed_by=v_caller, rejection_reason=null
    where id = p_kyc_case_id returning user_id into v_user;
  update public.user_limits set
    daily_purchase_limit = greatest(daily_purchase_limit, 2500),
    monthly_purchase_limit = greatest(monthly_purchase_limit, 25000),
    single_transaction_limit = greatest(single_transaction_limit, 2500)
    where user_id = v_user;
  insert into public.notifications(user_id,title,message,type)
    values (v_user,'Identity verified','Your KYC was approved. Higher limits unlocked.','success');
  insert into public.admin_audit_logs(admin_user_id,action,target_table,target_id)
    values (v_caller,'approve_kyc','kyc_cases',p_kyc_case_id);
end; $$;

create or replace function public.reject_kyc_case(p_kyc_case_id uuid, p_reason text)
returns void language plpgsql security definer set search_path=public as $$
declare v_caller uuid := auth.uid(); v_user uuid;
begin
  if not has_role(v_caller,'admin') then raise exception 'Forbidden'; end if;
  update public.kyc_cases set status='rejected', reviewed_at=now(), reviewed_by=v_caller, rejection_reason=p_reason
    where id = p_kyc_case_id returning user_id into v_user;
  insert into public.notifications(user_id,title,message,type)
    values (v_user,'KYC rejected', coalesce(p_reason,'Please resubmit your documents.'),'warning');
  perform public.record_fraud_event(v_user,'kyc_rejection','medium',null,null,
    jsonb_build_object('reason',p_reason));
  insert into public.admin_audit_logs(admin_user_id,action,target_table,target_id,details)
    values (v_caller,'reject_kyc','kyc_cases',p_kyc_case_id, jsonb_build_object('reason',p_reason));
end; $$;

create or replace function public.approve_merchant(p_merchant_id uuid)
returns void language plpgsql security definer set search_path=public as $$
declare v_caller uuid := auth.uid(); v_owner uuid;
begin
  if not public.has_role(v_caller,'admin') then raise exception 'Forbidden'; end if;
  update public.merchants
    set status='approved', approved_at=now(), approved_by=v_caller
    where id = p_merchant_id
    returning owner_user_id into v_owner;
  if v_owner is not null then
    insert into public.user_roles(user_id,role) values (v_owner,'merchant') on conflict do nothing;
    insert into public.notifications(user_id,title,message,type)
      values (v_owner,'Merchant approved','Your merchant application has been approved.','success');
  end if;
  insert into public.admin_audit_logs(admin_user_id,action,target_table,target_id)
    values (v_caller,'approve_merchant','merchants',p_merchant_id);
end; $$;

-- Patch purchase_product: ensure blocked user/merchant fraud events
create or replace function public.purchase_product(p_product_id uuid, p_quantity integer default 1)
returns uuid language plpgsql security definer set search_path=public as $$
declare
  v_user uuid := auth.uid();
  v_product record; v_merchant record;
  v_wallet_id uuid; v_balance numeric; v_total numeric; v_order_id uuid;
  v_kyc record;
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
  if v_merchant.country = 'CU' and v_merchant.cuba_redemption_allowed = false then
    raise exception 'Merchant not approved for Cuba redemption';
  end if;

  v_total := v_product.price_cct * p_quantity;

  select id into v_wallet_id from public.wallets where user_id=v_user;
  if v_wallet_id is null then raise exception 'No wallet'; end if;

  select balance into v_balance from public.wallet_balances
    where wallet_id=v_wallet_id and token='CCT' for update;
  if v_balance is null or v_balance < v_total then raise exception 'Insufficient CCT balance'; end if;

  update public.wallet_balances set balance=balance-v_total, updated_at=now()
    where wallet_id=v_wallet_id and token='CCT';

  insert into public.orders(customer_user_id,merchant_id,total_cct,status)
    values (v_user,v_merchant.id,v_total,'paid') returning id into v_order_id;
  insert into public.order_items(order_id,product_id,quantity,unit_price_cct)
    values (v_order_id,v_product.id,p_quantity,v_product.price_cct);
  insert into public.token_transactions(wallet_id,token,amount,tx_type,related_order_id,memo)
    values (v_wallet_id,'CCT',-v_total,'marketplace_spend',v_order_id,v_product.title);

  declare v_mw uuid;
  begin
    select id into v_mw from public.wallets where user_id=v_merchant.owner_user_id;
    if v_mw is not null then
      update public.wallet_balances set balance=balance+v_total, updated_at=now()
        where wallet_id=v_mw and token='CCT';
      insert into public.token_transactions(wallet_id,token,amount,tx_type,related_order_id,memo)
        values (v_mw,'CCT',v_total,'merchant_settlement',v_order_id,v_product.title);
    end if;
  end;
  return v_order_id;
end; $$;

-- Backfill profiles.email_verified
update public.profiles p
  set email_verified = (u.email_confirmed_at is not null)
  from auth.users u where u.id = p.id;
