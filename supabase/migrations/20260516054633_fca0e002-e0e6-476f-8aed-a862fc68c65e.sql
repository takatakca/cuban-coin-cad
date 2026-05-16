
create type public.solana_wallet_type as enum ('phantom');
create type public.solana_mint_status as enum ('draft','active','paused');
create type public.solana_tx_type as enum ('mint','transfer','burn','sync','payment');
create type public.solana_tx_status as enum ('pending','confirmed','failed');

create table public.solana_wallet_links (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  wallet_address text not null,
  wallet_type public.solana_wallet_type not null default 'phantom',
  verified boolean not null default false,
  verified_at timestamptz,
  nonce text,
  nonce_issued_at timestamptz,
  created_at timestamptz not null default now(),
  unique (user_id, wallet_address)
);
alter table public.solana_wallet_links enable row level security;

create policy "view own wallet links" on public.solana_wallet_links
  for select using (user_id = auth.uid() or has_role(auth.uid(),'admin'));
create policy "create own wallet links" on public.solana_wallet_links
  for insert with check (user_id = auth.uid());
create policy "update own wallet links" on public.solana_wallet_links
  for update using (user_id = auth.uid());
create policy "admins manage wallet links" on public.solana_wallet_links
  for all using (has_role(auth.uid(),'admin')) with check (has_role(auth.uid(),'admin'));

create table public.solana_token_mints (
  id uuid primary key default gen_random_uuid(),
  token_symbol public.token_symbol not null,
  mint_address text not null,
  network text not null default 'devnet',
  decimals integer not null default 9,
  authority_public_key text,
  metadata_uri text,
  status public.solana_mint_status not null default 'draft',
  created_at timestamptz not null default now(),
  unique (token_symbol, network)
);
alter table public.solana_token_mints enable row level security;

create policy "anyone reads active mints" on public.solana_token_mints
  for select using (status = 'active' or has_role(auth.uid(),'admin'));
create policy "admins manage mints" on public.solana_token_mints
  for all using (has_role(auth.uid(),'admin')) with check (has_role(auth.uid(),'admin'));

create table public.solana_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid,
  token_symbol public.token_symbol,
  signature text,
  transaction_type public.solana_tx_type not null,
  amount numeric,
  from_address text,
  to_address text,
  status public.solana_tx_status not null default 'pending',
  network text not null default 'devnet',
  explorer_url text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  confirmed_at timestamptz
);
alter table public.solana_transactions enable row level security;

create policy "view own sol tx" on public.solana_transactions
  for select using (user_id = auth.uid() or has_role(auth.uid(),'admin'));
create policy "admins manage sol tx" on public.solana_transactions
  for all using (has_role(auth.uid(),'admin')) with check (has_role(auth.uid(),'admin'));

create or replace function public.link_solana_wallet(p_address text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_user uuid := auth.uid(); v_nonce text; v_id uuid;
begin
  if v_user is null then raise exception 'Not authenticated'; end if;
  if p_address is null or length(p_address) < 32 then raise exception 'Invalid address'; end if;
  v_nonce := encode(gen_random_bytes(24),'hex');
  insert into public.solana_wallet_links(user_id, wallet_address, nonce, nonce_issued_at)
    values (v_user, p_address, v_nonce, now())
  on conflict (user_id, wallet_address) do update
    set nonce = excluded.nonce, nonce_issued_at = now()
  returning id into v_id;
  return jsonb_build_object('id', v_id, 'nonce', v_nonce,
    'message', 'Canada Coin Token verification: ' || v_nonce);
end; $$;

create or replace function public.mark_solana_wallet_verified(p_user_id uuid, p_address text)
returns void language plpgsql security definer set search_path = public as $$
begin
  update public.solana_wallet_links
    set verified = true, verified_at = now(), nonce = null
    where user_id = p_user_id and wallet_address = p_address;
  insert into public.notifications(user_id,title,message,type)
    values (p_user_id,'Wallet verified','Your Phantom wallet has been verified on devnet.','success');
end; $$;

create or replace function public.upsert_solana_mint(p_token public.token_symbol, p_mint text,
  p_decimals int, p_authority text, p_metadata text, p_status public.solana_mint_status)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_caller uuid := auth.uid(); v_id uuid;
begin
  if not has_role(v_caller,'admin') then raise exception 'Forbidden'; end if;
  insert into public.solana_token_mints(token_symbol,mint_address,decimals,authority_public_key,metadata_uri,status)
    values (p_token,p_mint,coalesce(p_decimals,9),p_authority,p_metadata,coalesce(p_status,'draft'))
  on conflict (token_symbol, network) do update set
    mint_address = excluded.mint_address,
    decimals = excluded.decimals,
    authority_public_key = excluded.authority_public_key,
    metadata_uri = excluded.metadata_uri,
    status = excluded.status
  returning id into v_id;
  insert into public.admin_audit_logs(admin_user_id,action,target_table,target_id,details)
    values (v_caller,'upsert_solana_mint','solana_token_mints',v_id,
      jsonb_build_object('token',p_token,'mint',p_mint,'status',p_status));
  return v_id;
end; $$;

create or replace function public.record_solana_transaction(p_user_id uuid, p_token public.token_symbol,
  p_signature text, p_type public.solana_tx_type, p_amount numeric, p_from text, p_to text,
  p_status public.solana_tx_status, p_explorer text, p_metadata jsonb)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_id uuid;
begin
  insert into public.solana_transactions(user_id,token_symbol,signature,transaction_type,amount,
    from_address,to_address,status,explorer_url,metadata,confirmed_at)
    values (p_user_id,p_token,p_signature,p_type,p_amount,p_from,p_to,
      coalesce(p_status,'pending'),p_explorer,coalesce(p_metadata,'{}'::jsonb),
      case when p_status='confirmed' then now() else null end)
    returning id into v_id;
  return v_id;
end; $$;
