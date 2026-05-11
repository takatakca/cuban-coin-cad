
-- Customer marketplace checkout: buy 1 product
create or replace function public.purchase_product(p_product_id uuid, p_quantity int default 1)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user uuid := auth.uid();
  v_product record;
  v_merchant record;
  v_wallet_id uuid;
  v_balance numeric;
  v_total numeric;
  v_order_id uuid;
begin
  if v_user is null then raise exception 'Not authenticated'; end if;
  if p_quantity < 1 then raise exception 'Invalid quantity'; end if;

  select * into v_product from public.products where id = p_product_id and active = true;
  if not found then raise exception 'Product not available'; end if;

  select * into v_merchant from public.merchants where id = v_product.merchant_id and status = 'approved';
  if not found then raise exception 'Merchant not available'; end if;

  v_total := v_product.price_cct * p_quantity;

  select id into v_wallet_id from public.wallets where user_id = v_user;
  if v_wallet_id is null then raise exception 'No wallet'; end if;

  select balance into v_balance from public.wallet_balances
    where wallet_id = v_wallet_id and token = 'CCT' for update;
  if v_balance is null or v_balance < v_total then
    raise exception 'Insufficient CCT balance';
  end if;

  -- Debit buyer
  update public.wallet_balances
    set balance = balance - v_total, updated_at = now()
    where wallet_id = v_wallet_id and token = 'CCT';

  -- Create order
  insert into public.orders (customer_user_id, merchant_id, total_cct, status)
    values (v_user, v_merchant.id, v_total, 'paid')
    returning id into v_order_id;

  insert into public.order_items (order_id, product_id, quantity, unit_price_cct)
    values (v_order_id, v_product.id, p_quantity, v_product.price_cct);

  insert into public.token_transactions (wallet_id, token, amount, tx_type, related_order_id, memo)
    values (v_wallet_id, 'CCT', -v_total, 'marketplace_spend', v_order_id, v_product.title);

  -- Credit merchant owner's wallet (CCT for now; conversion to CCPT can happen later)
  declare
    v_merchant_wallet uuid;
  begin
    select id into v_merchant_wallet from public.wallets where user_id = v_merchant.owner_user_id;
    if v_merchant_wallet is not null then
      update public.wallet_balances
        set balance = balance + v_total, updated_at = now()
        where wallet_id = v_merchant_wallet and token = 'CCT';
      insert into public.token_transactions (wallet_id, token, amount, tx_type, related_order_id, memo)
        values (v_merchant_wallet, 'CCT', v_total, 'merchant_settlement', v_order_id, v_product.title);
    end if;
  end;

  return v_order_id;
end;
$$;

revoke execute on function public.purchase_product(uuid, int) from public, anon;
grant execute on function public.purchase_product(uuid, int) to authenticated;

-- Admin: confirm a fiat deposit and credit the user's wallet
create or replace function public.confirm_deposit(p_deposit_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_caller uuid := auth.uid();
  v_dep record;
  v_wallet_id uuid;
begin
  if not public.has_role(v_caller, 'admin') then
    raise exception 'Forbidden';
  end if;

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

  insert into public.token_transactions (wallet_id, token, amount, tx_type, related_deposit_id, memo)
    values (v_wallet_id, v_dep.token, v_dep.token_amount, 'purchase_credit', v_dep.id, 'Interac deposit ' || v_dep.reference_code);

  insert into public.admin_audit_logs (admin_user_id, action, target_table, target_id, details)
    values (v_caller, 'confirm_deposit', 'fiat_deposits', p_deposit_id, jsonb_build_object('amount', v_dep.token_amount));
end;
$$;

revoke execute on function public.confirm_deposit(uuid) from public, anon;
grant execute on function public.confirm_deposit(uuid) to authenticated;

-- Admin: grant a role to a user
create or replace function public.grant_role(p_user_id uuid, p_role public.app_role)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare v_caller uuid := auth.uid();
begin
  if not public.has_role(v_caller, 'admin') then raise exception 'Forbidden'; end if;
  insert into public.user_roles (user_id, role) values (p_user_id, p_role) on conflict do nothing;
  insert into public.admin_audit_logs (admin_user_id, action, target_table, target_id, details)
    values (v_caller, 'grant_role', 'user_roles', p_user_id, jsonb_build_object('role', p_role));
end;
$$;

revoke execute on function public.grant_role(uuid, public.app_role) from public, anon;
grant execute on function public.grant_role(uuid, public.app_role) to authenticated;

-- Admin: approve a merchant
create or replace function public.approve_merchant(p_merchant_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare v_caller uuid := auth.uid(); v_owner uuid;
begin
  if not public.has_role(v_caller, 'admin') then raise exception 'Forbidden'; end if;
  update public.merchants
    set status = 'approved', approved_at = now(), approved_by = v_caller
    where id = p_merchant_id
    returning owner_user_id into v_owner;
  if v_owner is not null then
    insert into public.user_roles (user_id, role) values (v_owner, 'merchant') on conflict do nothing;
  end if;
  insert into public.admin_audit_logs (admin_user_id, action, target_table, target_id)
    values (v_caller, 'approve_merchant', 'merchants', p_merchant_id);
end;
$$;

revoke execute on function public.approve_merchant(uuid) from public, anon;
grant execute on function public.approve_merchant(uuid) to authenticated;
