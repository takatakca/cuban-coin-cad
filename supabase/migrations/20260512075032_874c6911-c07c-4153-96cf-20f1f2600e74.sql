
-- Enums
do $$ begin
  create type kyc_status as enum ('not_started','pending','in_review','approved','rejected','expired');
exception when duplicate_object then null; end $$;

do $$ begin
  create type kyc_level as enum ('basic','enhanced');
exception when duplicate_object then null; end $$;

do $$ begin
  create type risk_level as enum ('low','medium','high','blocked');
exception when duplicate_object then null; end $$;

do $$ begin
  create type doc_status as enum ('pending','approved','rejected');
exception when duplicate_object then null; end $$;

do $$ begin
  create type flag_severity as enum ('low','medium','high','critical');
exception when duplicate_object then null; end $$;

do $$ begin
  create type flag_status as enum ('open','reviewing','resolved','dismissed');
exception when duplicate_object then null; end $$;

-- Add 'refunded' to deposit_status if missing
alter type deposit_status add value if not exists 'refunded';

-- ===== KYC CASES =====
create table if not exists public.kyc_cases (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  status kyc_status not null default 'not_started',
  level kyc_level not null default 'basic',
  legal_first_name text,
  legal_last_name text,
  date_of_birth date,
  country text,
  province_state text,
  city text,
  address_line1 text,
  address_line2 text,
  postal_code text,
  phone text,
  email text,
  occupation text,
  source_of_funds text,
  expected_monthly_volume numeric not null default 0,
  risk_score integer not null default 0,
  risk_level risk_level not null default 'low',
  submitted_at timestamptz,
  reviewed_at timestamptz,
  reviewed_by uuid references auth.users(id),
  rejection_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index if not exists kyc_cases_user_active on public.kyc_cases(user_id);
alter table public.kyc_cases enable row level security;

drop policy if exists "view own kyc" on public.kyc_cases;
create policy "view own kyc" on public.kyc_cases for select
  using (user_id = auth.uid() or has_role(auth.uid(),'admin'));
drop policy if exists "create own kyc" on public.kyc_cases;
create policy "create own kyc" on public.kyc_cases for insert
  with check (user_id = auth.uid());
drop policy if exists "update own kyc" on public.kyc_cases;
create policy "update own kyc" on public.kyc_cases for update
  using (user_id = auth.uid() and status in ('not_started','rejected'));
drop policy if exists "admins manage kyc" on public.kyc_cases;
create policy "admins manage kyc" on public.kyc_cases for all
  using (has_role(auth.uid(),'admin')) with check (has_role(auth.uid(),'admin'));

create trigger kyc_cases_updated before update on public.kyc_cases
  for each row execute function public.set_updated_at();

-- ===== KYC DOCUMENTS =====
create table if not exists public.kyc_documents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  kyc_case_id uuid references public.kyc_cases(id) on delete cascade,
  document_type text not null check (document_type in ('government_id','proof_of_address','selfie','business_document','other')),
  file_url text,
  file_name text,
  status doc_status not null default 'pending',
  rejection_reason text,
  uploaded_at timestamptz not null default now(),
  reviewed_at timestamptz,
  reviewed_by uuid references auth.users(id)
);
alter table public.kyc_documents enable row level security;

drop policy if exists "view own kyc docs" on public.kyc_documents;
create policy "view own kyc docs" on public.kyc_documents for select
  using (user_id = auth.uid() or has_role(auth.uid(),'admin'));
drop policy if exists "upload own kyc docs" on public.kyc_documents;
create policy "upload own kyc docs" on public.kyc_documents for insert
  with check (user_id = auth.uid());
drop policy if exists "admins manage kyc docs" on public.kyc_documents;
create policy "admins manage kyc docs" on public.kyc_documents for all
  using (has_role(auth.uid(),'admin')) with check (has_role(auth.uid(),'admin'));

-- ===== COMPLIANCE FLAGS =====
create table if not exists public.compliance_flags (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  merchant_id uuid references public.merchants(id) on delete set null,
  related_transaction_id uuid,
  flag_type text not null,
  severity flag_severity not null default 'medium',
  status flag_status not null default 'open',
  title text not null,
  description text,
  created_by uuid references auth.users(id),
  resolved_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  resolved_at timestamptz
);
alter table public.compliance_flags enable row level security;

drop policy if exists "view own flags" on public.compliance_flags;
create policy "view own flags" on public.compliance_flags for select
  using (user_id = auth.uid() or has_role(auth.uid(),'admin'));
drop policy if exists "admins manage flags" on public.compliance_flags;
create policy "admins manage flags" on public.compliance_flags for all
  using (has_role(auth.uid(),'admin')) with check (has_role(auth.uid(),'admin'));

-- ===== USER LIMITS =====
create table if not exists public.user_limits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  daily_purchase_limit numeric not null default 500,
  monthly_purchase_limit numeric not null default 2000,
  single_transaction_limit numeric not null default 500,
  current_daily_volume numeric not null default 0,
  current_monthly_volume numeric not null default 0,
  last_daily_reset date not null default current_date,
  last_monthly_reset date not null default current_date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.user_limits enable row level security;

drop policy if exists "view own limits" on public.user_limits;
create policy "view own limits" on public.user_limits for select
  using (user_id = auth.uid() or has_role(auth.uid(),'admin'));
drop policy if exists "admins manage limits" on public.user_limits;
create policy "admins manage limits" on public.user_limits for all
  using (has_role(auth.uid(),'admin')) with check (has_role(auth.uid(),'admin'));

create trigger user_limits_updated before update on public.user_limits
  for each row execute function public.set_updated_at();

-- ===== MERCHANTS extension =====
alter table public.merchants
  add column if not exists legal_business_name text,
  add column if not exists trade_name text,
  add column if not exists city text,
  add column if not exists business_address text,
  add column if not exists contact_name text,
  add column if not exists business_type text,
  add column if not exists settlement_allowed boolean not null default false,
  add column if not exists cuba_redemption_allowed boolean not null default false,
  add column if not exists risk_level risk_level not null default 'low',
  add column if not exists due_diligence_notes text,
  add column if not exists rejected_reason text;

-- ===== MERCHANT DOCUMENTS =====
create table if not exists public.merchant_documents (
  id uuid primary key default gen_random_uuid(),
  merchant_id uuid not null references public.merchants(id) on delete cascade,
  document_type text not null,
  file_url text,
  file_name text,
  status doc_status not null default 'pending',
  uploaded_at timestamptz not null default now(),
  reviewed_at timestamptz,
  reviewed_by uuid references auth.users(id),
  rejection_reason text
);
alter table public.merchant_documents enable row level security;

drop policy if exists "owner views merchant docs" on public.merchant_documents;
create policy "owner views merchant docs" on public.merchant_documents for select
  using (exists (select 1 from public.merchants m where m.id = merchant_id and m.owner_user_id = auth.uid()) or has_role(auth.uid(),'admin'));
drop policy if exists "owner uploads merchant docs" on public.merchant_documents;
create policy "owner uploads merchant docs" on public.merchant_documents for insert
  with check (exists (select 1 from public.merchants m where m.id = merchant_id and m.owner_user_id = auth.uid()));
drop policy if exists "admins manage merchant docs" on public.merchant_documents;
create policy "admins manage merchant docs" on public.merchant_documents for all
  using (has_role(auth.uid(),'admin')) with check (has_role(auth.uid(),'admin'));

-- ===== FIAT DEPOSITS extension =====
alter table public.fiat_deposits
  add column if not exists exchange_rate numeric,
  add column if not exists sender_name text,
  add column if not exists sender_email text,
  add column if not exists admin_notes text;

-- ===== handle_new_user: also create user_limits =====
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare new_wallet_id uuid;
begin
  insert into public.profiles (id, email, display_name)
  values (new.id, new.email, coalesce(new.raw_user_meta_data->>'display_name', split_part(new.email,'@',1)));
  insert into public.user_roles (user_id, role) values (new.id, 'customer');
  insert into public.wallets (user_id) values (new.id) returning id into new_wallet_id;
  insert into public.wallet_balances (wallet_id, token, balance) values
    (new_wallet_id,'CCT',0),(new_wallet_id,'CCPT',0);
  insert into public.user_limits (user_id) values (new.id) on conflict do nothing;
  insert into public.kyc_cases (user_id, status) values (new.id, 'not_started') on conflict do nothing;
  return new;
end; $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Backfill for existing users
insert into public.user_limits (user_id)
  select id from auth.users where id not in (select user_id from public.user_limits)
  on conflict do nothing;
insert into public.kyc_cases (user_id, status)
  select id, 'not_started' from auth.users where id not in (select user_id from public.kyc_cases)
  on conflict do nothing;

-- ===== KYC functions =====
create or replace function public.submit_kyc_case(p_data jsonb)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_user uuid := auth.uid(); v_id uuid;
begin
  if v_user is null then raise exception 'Not authenticated'; end if;
  insert into public.kyc_cases (
    user_id, status, level, legal_first_name, legal_last_name, date_of_birth,
    country, province_state, city, address_line1, address_line2, postal_code,
    phone, email, occupation, source_of_funds, expected_monthly_volume, submitted_at
  ) values (
    v_user, 'pending', coalesce((p_data->>'level')::kyc_level,'basic'),
    p_data->>'legal_first_name', p_data->>'legal_last_name',
    nullif(p_data->>'date_of_birth','')::date,
    p_data->>'country', p_data->>'province_state', p_data->>'city',
    p_data->>'address_line1', p_data->>'address_line2', p_data->>'postal_code',
    p_data->>'phone', p_data->>'email', p_data->>'occupation',
    p_data->>'source_of_funds', coalesce((p_data->>'expected_monthly_volume')::numeric,0),
    now()
  )
  on conflict (user_id) do update set
    status = 'pending',
    level = excluded.level,
    legal_first_name = excluded.legal_first_name,
    legal_last_name = excluded.legal_last_name,
    date_of_birth = excluded.date_of_birth,
    country = excluded.country,
    province_state = excluded.province_state,
    city = excluded.city,
    address_line1 = excluded.address_line1,
    address_line2 = excluded.address_line2,
    postal_code = excluded.postal_code,
    phone = excluded.phone,
    email = excluded.email,
    occupation = excluded.occupation,
    source_of_funds = excluded.source_of_funds,
    expected_monthly_volume = excluded.expected_monthly_volume,
    submitted_at = now(),
    rejection_reason = null,
    updated_at = now()
  returning id into v_id;
  return v_id;
end; $$;

create or replace function public.approve_kyc_case(p_kyc_case_id uuid)
returns void language plpgsql security definer set search_path = public as $$
declare v_caller uuid := auth.uid(); v_user uuid;
begin
  if not has_role(v_caller,'admin') then raise exception 'Forbidden'; end if;
  update public.kyc_cases set status='approved', reviewed_at=now(), reviewed_by=v_caller, rejection_reason=null
    where id = p_kyc_case_id returning user_id into v_user;
  -- Bump verified user limits
  update public.user_limits set
    daily_purchase_limit = greatest(daily_purchase_limit, 2500),
    monthly_purchase_limit = greatest(monthly_purchase_limit, 25000),
    single_transaction_limit = greatest(single_transaction_limit, 2500)
    where user_id = v_user;
  insert into public.admin_audit_logs (admin_user_id, action, target_table, target_id)
    values (v_caller,'approve_kyc','kyc_cases',p_kyc_case_id);
end; $$;

create or replace function public.reject_kyc_case(p_kyc_case_id uuid, p_reason text)
returns void language plpgsql security definer set search_path = public as $$
declare v_caller uuid := auth.uid();
begin
  if not has_role(v_caller,'admin') then raise exception 'Forbidden'; end if;
  update public.kyc_cases set status='rejected', reviewed_at=now(), reviewed_by=v_caller, rejection_reason=p_reason
    where id = p_kyc_case_id;
  insert into public.admin_audit_logs (admin_user_id, action, target_table, target_id, details)
    values (v_caller,'reject_kyc','kyc_cases',p_kyc_case_id, jsonb_build_object('reason',p_reason));
end; $$;

create or replace function public.set_user_risk_level(p_user_id uuid, p_risk_level risk_level, p_risk_score integer)
returns void language plpgsql security definer set search_path = public as $$
declare v_caller uuid := auth.uid();
begin
  if not has_role(v_caller,'admin') then raise exception 'Forbidden'; end if;
  update public.kyc_cases set risk_level=p_risk_level, risk_score=p_risk_score where user_id=p_user_id;
  insert into public.admin_audit_logs (admin_user_id, action, target_table, target_id, details)
    values (v_caller,'set_user_risk','kyc_cases',p_user_id, jsonb_build_object('risk_level',p_risk_level,'risk_score',p_risk_score));
end; $$;

create or replace function public.create_compliance_flag(
  p_user_id uuid, p_merchant_id uuid, p_flag_type text,
  p_severity flag_severity, p_title text, p_description text
) returns uuid language plpgsql security definer set search_path = public as $$
declare v_caller uuid := auth.uid(); v_id uuid;
begin
  if not has_role(v_caller,'admin') then raise exception 'Forbidden'; end if;
  insert into public.compliance_flags (user_id, merchant_id, flag_type, severity, title, description, created_by)
    values (p_user_id, p_merchant_id, p_flag_type, p_severity, p_title, p_description, v_caller)
    returning id into v_id;
  insert into public.admin_audit_logs (admin_user_id, action, target_table, target_id)
    values (v_caller,'create_flag','compliance_flags',v_id);
  return v_id;
end; $$;

create or replace function public.set_merchant_compliance(
  p_merchant_id uuid, p_settlement boolean, p_cuba boolean, p_risk risk_level, p_notes text
) returns void language plpgsql security definer set search_path = public as $$
declare v_caller uuid := auth.uid();
begin
  if not has_role(v_caller,'admin') then raise exception 'Forbidden'; end if;
  update public.merchants set
    settlement_allowed = coalesce(p_settlement, settlement_allowed),
    cuba_redemption_allowed = coalesce(p_cuba, cuba_redemption_allowed),
    risk_level = coalesce(p_risk, risk_level),
    due_diligence_notes = coalesce(p_notes, due_diligence_notes),
    updated_at = now()
  where id = p_merchant_id;
  insert into public.admin_audit_logs (admin_user_id, action, target_table, target_id, details)
    values (v_caller,'set_merchant_compliance','merchants',p_merchant_id,
      jsonb_build_object('settlement',p_settlement,'cuba',p_cuba,'risk',p_risk));
end; $$;

create or replace function public.suspend_merchant(p_merchant_id uuid, p_reason text)
returns void language plpgsql security definer set search_path = public as $$
declare v_caller uuid := auth.uid();
begin
  if not has_role(v_caller,'admin') then raise exception 'Forbidden'; end if;
  update public.merchants set status='suspended', rejected_reason=p_reason where id=p_merchant_id;
  insert into public.admin_audit_logs (admin_user_id, action, target_table, target_id, details)
    values (v_caller,'suspend_merchant','merchants',p_merchant_id, jsonb_build_object('reason',p_reason));
end; $$;

create or replace function public.upsert_user_limits(
  p_user_id uuid, p_daily numeric, p_monthly numeric, p_single numeric
) returns void language plpgsql security definer set search_path = public as $$
declare v_caller uuid := auth.uid();
begin
  if not has_role(v_caller,'admin') then raise exception 'Forbidden'; end if;
  insert into public.user_limits (user_id, daily_purchase_limit, monthly_purchase_limit, single_transaction_limit)
    values (p_user_id, p_daily, p_monthly, p_single)
  on conflict (user_id) do update set
    daily_purchase_limit = excluded.daily_purchase_limit,
    monthly_purchase_limit = excluded.monthly_purchase_limit,
    single_transaction_limit = excluded.single_transaction_limit,
    updated_at = now();
  insert into public.admin_audit_logs (admin_user_id, action, target_table, target_id, details)
    values (v_caller,'set_user_limits','user_limits',p_user_id,
      jsonb_build_object('daily',p_daily,'monthly',p_monthly,'single',p_single));
end; $$;

-- ===== Updated purchase_product with risk + Cuba checks =====
create or replace function public.purchase_product(p_product_id uuid, p_quantity integer default 1)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  v_user uuid := auth.uid();
  v_product record; v_merchant record;
  v_wallet_id uuid; v_balance numeric; v_total numeric; v_order_id uuid;
  v_kyc record;
begin
  if v_user is null then raise exception 'Not authenticated'; end if;
  if p_quantity < 1 then raise exception 'Invalid quantity'; end if;

  select * into v_kyc from public.kyc_cases where user_id = v_user;
  if v_kyc.risk_level = 'blocked' then raise exception 'Account is blocked'; end if;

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

  insert into public.orders (customer_user_id, merchant_id, total_cct, status)
    values (v_user, v_merchant.id, v_total, 'paid') returning id into v_order_id;
  insert into public.order_items (order_id, product_id, quantity, unit_price_cct)
    values (v_order_id, v_product.id, p_quantity, v_product.price_cct);
  insert into public.token_transactions (wallet_id, token, amount, tx_type, related_order_id, memo)
    values (v_wallet_id, 'CCT', -v_total, 'marketplace_spend', v_order_id, v_product.title);

  declare v_mw uuid;
  begin
    select id into v_mw from public.wallets where user_id=v_merchant.owner_user_id;
    if v_mw is not null then
      update public.wallet_balances set balance=balance+v_total, updated_at=now()
        where wallet_id=v_mw and token='CCT';
      insert into public.token_transactions (wallet_id, token, amount, tx_type, related_order_id, memo)
        values (v_mw,'CCT',v_total,'merchant_settlement',v_order_id,v_product.title);
    end if;
  end;
  return v_order_id;
end; $$;
