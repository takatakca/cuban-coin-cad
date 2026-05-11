
-- =====================
-- ENUMS
-- =====================
create type public.app_role as enum ('customer', 'merchant', 'admin');
create type public.country_code as enum ('CA', 'CU', 'US', 'OTHER');
create type public.token_symbol as enum ('CCT', 'CCPT');
create type public.deposit_method as enum ('interac', 'card', 'paypal', 'manual');
create type public.deposit_status as enum ('pending', 'awaiting_payment', 'confirmed', 'rejected', 'cancelled');
create type public.tx_type as enum ('purchase_credit', 'marketplace_spend', 'refund', 'merchant_settlement', 'adjustment', 'conversion');
create type public.merchant_status as enum ('pending', 'approved', 'suspended', 'rejected');
create type public.order_status as enum ('pending', 'paid', 'fulfilled', 'cancelled', 'refunded');

-- =====================
-- PROFILES
-- =====================
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  email text,
  phone text,
  country public.country_code not null default 'CA',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

-- =====================
-- USER ROLES (separate table - critical for security)
-- =====================
create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  role public.app_role not null,
  created_at timestamptz not null default now(),
  unique (user_id, role)
);

alter table public.user_roles enable row level security;

-- Security definer to avoid recursion in RLS
create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.user_roles
    where user_id = _user_id and role = _role
  )
$$;

-- =====================
-- WALLETS
-- =====================
create table public.wallets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

alter table public.wallets enable row level security;

create table public.wallet_balances (
  id uuid primary key default gen_random_uuid(),
  wallet_id uuid not null references public.wallets(id) on delete cascade,
  token public.token_symbol not null,
  balance numeric(20,4) not null default 0,
  updated_at timestamptz not null default now(),
  unique (wallet_id, token)
);

alter table public.wallet_balances enable row level security;

-- =====================
-- EXCHANGE RATES (fixed)
-- =====================
create table public.exchange_rates (
  id uuid primary key default gen_random_uuid(),
  fiat_currency text not null,
  token public.token_symbol not null,
  rate numeric(20,4) not null,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  unique (fiat_currency, token, active)
);

alter table public.exchange_rates enable row level security;

insert into public.exchange_rates (fiat_currency, token, rate) values
  ('CAD', 'CCT', 280),
  ('USD', 'CCT', 310),
  ('EUR', 'CCT', 320);

-- =====================
-- FIAT DEPOSITS
-- =====================
create table public.fiat_deposits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  fiat_currency text not null default 'CAD',
  fiat_amount numeric(20,2) not null,
  token public.token_symbol not null default 'CCT',
  token_amount numeric(20,4) not null,
  method public.deposit_method not null default 'interac',
  status public.deposit_status not null default 'pending',
  reference_code text not null unique,
  notes text,
  confirmed_by uuid references auth.users(id),
  confirmed_at timestamptz,
  created_at timestamptz not null default now()
);

alter table public.fiat_deposits enable row level security;

-- =====================
-- TOKEN TRANSACTIONS (internal ledger)
-- =====================
create table public.token_transactions (
  id uuid primary key default gen_random_uuid(),
  wallet_id uuid not null references public.wallets(id) on delete cascade,
  token public.token_symbol not null,
  amount numeric(20,4) not null, -- positive = credit, negative = debit
  tx_type public.tx_type not null,
  related_deposit_id uuid references public.fiat_deposits(id),
  related_order_id uuid,
  memo text,
  created_at timestamptz not null default now()
);

alter table public.token_transactions enable row level security;

-- =====================
-- MERCHANTS
-- =====================
create table public.merchants (
  id uuid primary key default gen_random_uuid(),
  owner_user_id uuid not null references auth.users(id) on delete cascade,
  business_name text not null,
  description text,
  country public.country_code not null,
  status public.merchant_status not null default 'pending',
  contact_email text,
  contact_phone text,
  approved_at timestamptz,
  approved_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.merchants enable row level security;

-- =====================
-- PRODUCTS
-- =====================
create table public.products (
  id uuid primary key default gen_random_uuid(),
  merchant_id uuid not null references public.merchants(id) on delete cascade,
  title text not null,
  description text,
  image_url text,
  price_cct numeric(20,4) not null,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.products enable row level security;

-- =====================
-- ORDERS / ORDER ITEMS
-- =====================
create table public.orders (
  id uuid primary key default gen_random_uuid(),
  customer_user_id uuid not null references auth.users(id) on delete cascade,
  merchant_id uuid not null references public.merchants(id),
  total_cct numeric(20,4) not null,
  status public.order_status not null default 'pending',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.orders enable row level security;

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid not null references public.products(id),
  quantity int not null check (quantity > 0),
  unit_price_cct numeric(20,4) not null,
  created_at timestamptz not null default now()
);

alter table public.order_items enable row level security;

-- =====================
-- ADMIN AUDIT LOGS
-- =====================
create table public.admin_audit_logs (
  id uuid primary key default gen_random_uuid(),
  admin_user_id uuid not null references auth.users(id),
  action text not null,
  target_table text,
  target_id uuid,
  details jsonb,
  created_at timestamptz not null default now()
);

alter table public.admin_audit_logs enable row level security;

-- =====================
-- TRIGGERS
-- =====================

-- updated_at helper
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger trg_profiles_updated before update on public.profiles
  for each row execute function public.set_updated_at();
create trigger trg_merchants_updated before update on public.merchants
  for each row execute function public.set_updated_at();
create trigger trg_products_updated before update on public.products
  for each row execute function public.set_updated_at();
create trigger trg_orders_updated before update on public.orders
  for each row execute function public.set_updated_at();

-- Auto-create profile + wallet + customer role on signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  new_wallet_id uuid;
begin
  insert into public.profiles (id, email, display_name)
  values (new.id, new.email, coalesce(new.raw_user_meta_data->>'display_name', split_part(new.email, '@', 1)));

  insert into public.user_roles (user_id, role) values (new.id, 'customer');

  insert into public.wallets (user_id) values (new.id) returning id into new_wallet_id;

  insert into public.wallet_balances (wallet_id, token, balance) values
    (new_wallet_id, 'CCT', 0),
    (new_wallet_id, 'CCPT', 0);

  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- =====================
-- RLS POLICIES
-- =====================

-- profiles
create policy "view own profile" on public.profiles for select
  using (auth.uid() = id or public.has_role(auth.uid(), 'admin'));
create policy "update own profile" on public.profiles for update
  using (auth.uid() = id);
create policy "admins manage profiles" on public.profiles for all
  using (public.has_role(auth.uid(), 'admin'))
  with check (public.has_role(auth.uid(), 'admin'));

-- user_roles
create policy "view own roles" on public.user_roles for select
  using (user_id = auth.uid() or public.has_role(auth.uid(), 'admin'));
create policy "admins manage roles" on public.user_roles for all
  using (public.has_role(auth.uid(), 'admin'))
  with check (public.has_role(auth.uid(), 'admin'));

-- wallets
create policy "view own wallet" on public.wallets for select
  using (user_id = auth.uid() or public.has_role(auth.uid(), 'admin'));
create policy "admins manage wallets" on public.wallets for all
  using (public.has_role(auth.uid(), 'admin'))
  with check (public.has_role(auth.uid(), 'admin'));

-- wallet_balances
create policy "view own balances" on public.wallet_balances for select
  using (
    exists (select 1 from public.wallets w where w.id = wallet_balances.wallet_id and w.user_id = auth.uid())
    or public.has_role(auth.uid(), 'admin')
  );
create policy "admins manage balances" on public.wallet_balances for all
  using (public.has_role(auth.uid(), 'admin'))
  with check (public.has_role(auth.uid(), 'admin'));

-- exchange_rates - publicly readable
create policy "anyone reads rates" on public.exchange_rates for select using (true);
create policy "admins manage rates" on public.exchange_rates for all
  using (public.has_role(auth.uid(), 'admin'))
  with check (public.has_role(auth.uid(), 'admin'));

-- fiat_deposits
create policy "view own deposits" on public.fiat_deposits for select
  using (user_id = auth.uid() or public.has_role(auth.uid(), 'admin'));
create policy "create own deposits" on public.fiat_deposits for insert
  with check (user_id = auth.uid());
create policy "admins manage deposits" on public.fiat_deposits for all
  using (public.has_role(auth.uid(), 'admin'))
  with check (public.has_role(auth.uid(), 'admin'));

-- token_transactions - read-only for users
create policy "view own transactions" on public.token_transactions for select
  using (
    exists (select 1 from public.wallets w where w.id = token_transactions.wallet_id and w.user_id = auth.uid())
    or public.has_role(auth.uid(), 'admin')
  );
create policy "admins manage transactions" on public.token_transactions for all
  using (public.has_role(auth.uid(), 'admin'))
  with check (public.has_role(auth.uid(), 'admin'));

-- merchants
create policy "anyone reads approved merchants" on public.merchants for select
  using (status = 'approved' or owner_user_id = auth.uid() or public.has_role(auth.uid(), 'admin'));
create policy "users create own merchant" on public.merchants for insert
  with check (owner_user_id = auth.uid());
create policy "owner updates merchant" on public.merchants for update
  using (owner_user_id = auth.uid());
create policy "admins manage merchants" on public.merchants for all
  using (public.has_role(auth.uid(), 'admin'))
  with check (public.has_role(auth.uid(), 'admin'));

-- products
create policy "anyone reads active products of approved merchants" on public.products for select
  using (
    (active = true and exists (
      select 1 from public.merchants m where m.id = products.merchant_id and m.status = 'approved'
    ))
    or exists (select 1 from public.merchants m where m.id = products.merchant_id and m.owner_user_id = auth.uid())
    or public.has_role(auth.uid(), 'admin')
  );
create policy "merchant manages own products" on public.products for all
  using (exists (select 1 from public.merchants m where m.id = products.merchant_id and m.owner_user_id = auth.uid()))
  with check (exists (select 1 from public.merchants m where m.id = products.merchant_id and m.owner_user_id = auth.uid()));
create policy "admins manage products" on public.products for all
  using (public.has_role(auth.uid(), 'admin'))
  with check (public.has_role(auth.uid(), 'admin'));

-- orders
create policy "view own orders" on public.orders for select
  using (
    customer_user_id = auth.uid()
    or exists (select 1 from public.merchants m where m.id = orders.merchant_id and m.owner_user_id = auth.uid())
    or public.has_role(auth.uid(), 'admin')
  );
create policy "customer creates own orders" on public.orders for insert
  with check (customer_user_id = auth.uid());
create policy "admins manage orders" on public.orders for all
  using (public.has_role(auth.uid(), 'admin'))
  with check (public.has_role(auth.uid(), 'admin'));

-- order_items
create policy "view own order items" on public.order_items for select
  using (
    exists (
      select 1 from public.orders o
      where o.id = order_items.order_id
        and (o.customer_user_id = auth.uid()
          or exists (select 1 from public.merchants m where m.id = o.merchant_id and m.owner_user_id = auth.uid())
          or public.has_role(auth.uid(), 'admin'))
    )
  );
create policy "customer creates order items" on public.order_items for insert
  with check (
    exists (select 1 from public.orders o where o.id = order_items.order_id and o.customer_user_id = auth.uid())
  );
create policy "admins manage order items" on public.order_items for all
  using (public.has_role(auth.uid(), 'admin'))
  with check (public.has_role(auth.uid(), 'admin'));

-- admin_audit_logs
create policy "admins read audit" on public.admin_audit_logs for select
  using (public.has_role(auth.uid(), 'admin'));
create policy "admins write audit" on public.admin_audit_logs for insert
  with check (public.has_role(auth.uid(), 'admin') and admin_user_id = auth.uid());
