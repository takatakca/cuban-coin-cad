-- Helper: is the current statement running in a trusted (non end-user) context?
create or replace function public.guard_bypass()
returns boolean
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if current_user not in ('authenticated','anon') then
    return true;
  end if;
  if coalesce(current_setting('app.guard_bypass', true),'') = 'on' then
    return true;
  end if;
  if public.has_role(auth.uid(),'admin') then
    return true;
  end if;
  return false;
end; $$;

revoke all on function public.guard_bypass() from public, anon, authenticated;

-- =========================================================
-- 1. MERCHANTS
-- =========================================================
drop policy if exists "owner updates merchant" on public.merchants;
create policy "owner updates merchant"
  on public.merchants for update to authenticated
  using (owner_user_id = auth.uid())
  with check (owner_user_id = auth.uid());

create or replace function public.guard_merchant_admin_fields()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if public.guard_bypass() then
    return new;
  end if;
  new.id                     := old.id;
  new.owner_user_id          := old.owner_user_id;
  new.status                 := old.status;
  new.approved_by            := old.approved_by;
  new.approved_at            := old.approved_at;
  new.rejected_reason        := old.rejected_reason;
  new.settlement_allowed     := old.settlement_allowed;
  new.cuba_redemption_allowed:= old.cuba_redemption_allowed;
  new.risk_level             := old.risk_level;
  new.due_diligence_notes    := old.due_diligence_notes;
  new.solana_wallet_verified := old.solana_wallet_verified;
  new.solana_wallet_verified_at := old.solana_wallet_verified_at;
  new.created_at             := old.created_at;
  new.updated_at             := now();
  return new;
end; $$;

drop trigger if exists trg_guard_merchant_admin_fields on public.merchants;
create trigger trg_guard_merchant_admin_fields
  before update on public.merchants
  for each row execute function public.guard_merchant_admin_fields();

-- merchant_set_solana_wallet must still be able to reset verification
create or replace function public.merchant_set_solana_wallet(p_merchant_id uuid, p_address text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not exists (select 1 from merchants where id = p_merchant_id and owner_user_id = auth.uid()) then
    raise exception 'Forbidden';
  end if;
  perform set_config('app.guard_bypass','on',true);
  update merchants
    set solana_wallet_address = p_address,
        solana_wallet_verified = false,
        solana_wallet_verified_at = null,
        updated_at = now()
    where id = p_merchant_id;
  perform set_config('app.guard_bypass','off',true);
end; $$;

-- =========================================================
-- 2. PROFILES
-- =========================================================
drop policy if exists "update own profile" on public.profiles;
create policy "update own profile"
  on public.profiles for update to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

create or replace function public.guard_profile_protected_fields()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if public.guard_bypass() then
    return new;
  end if;
  new.id                := old.id;
  new.email_verified    := old.email_verified;
  new.phone_verified    := old.phone_verified;
  new.phone_verified_at := old.phone_verified_at;
  new.created_at        := old.created_at;
  new.updated_at        := now();
  return new;
end; $$;

drop trigger if exists trg_guard_profile_protected_fields on public.profiles;
create trigger trg_guard_profile_protected_fields
  before update on public.profiles
  for each row execute function public.guard_profile_protected_fields();

create or replace function public.mark_phone_verified(p_user_id uuid, p_phone text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  perform set_config('app.guard_bypass','on',true);
  update public.profiles
    set preferred_phone = p_phone, phone = coalesce(phone, p_phone),
        phone_verified = true, phone_verified_at = now(), updated_at = now()
    where id = p_user_id;
  perform set_config('app.guard_bypass','off',true);
  insert into public.notifications(user_id,title,message,type)
    values (p_user_id,'Phone verified','Your phone number has been verified.','success');
end; $$;

-- =========================================================
-- 3. REFUNDS
-- =========================================================
drop policy if exists "merchant updates refund notes" on public.refunds;
create policy "merchant updates refund notes"
  on public.refunds for update to authenticated
  using (exists (select 1 from public.merchants m
                 where m.id = refunds.merchant_id and m.owner_user_id = auth.uid()))
  with check (exists (select 1 from public.merchants m
                 where m.id = refunds.merchant_id and m.owner_user_id = auth.uid()));

create or replace function public.guard_refund_protected_fields()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if public.guard_bypass() then
    return new;
  end if;
  new.id            := old.id;
  new.order_id      := old.order_id;
  new.user_id       := old.user_id;
  new.merchant_id   := old.merchant_id;
  new.token_symbol  := old.token_symbol;
  new.amount        := old.amount;
  new.reason        := old.reason;
  new.status        := old.status;
  new.requested_by  := old.requested_by;
  new.reviewed_by   := old.reviewed_by;
  new.reviewed_at   := old.reviewed_at;
  new.completed_at  := old.completed_at;
  new.admin_notes   := old.admin_notes;
  new.created_at    := old.created_at;
  return new;
end; $$;

drop trigger if exists trg_guard_refund_protected_fields on public.refunds;
create trigger trg_guard_refund_protected_fields
  before update on public.refunds
  for each row execute function public.guard_refund_protected_fields();