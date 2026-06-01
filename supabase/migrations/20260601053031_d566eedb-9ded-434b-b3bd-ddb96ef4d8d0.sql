
-- ENUMS
do $$ begin
  create type payment_provider_status as enum ('active','disabled','pending_approval');
exception when duplicate_object then null; end $$;

do $$ begin
  create type webhook_event_status as enum ('received','processed','ignored','failed','needs_review');
exception when duplicate_object then null; end $$;

do $$ begin
  create type deposit_recon_status as enum ('unmatched','matched','confirmed','rejected','needs_review');
exception when duplicate_object then null; end $$;

do $$ begin
  create type deposit_doc_type as enum ('interac_screenshot','bank_confirmation','other');
exception when duplicate_object then null; end $$;

do $$ begin
  create type deposit_doc_status as enum ('pending','approved','rejected');
exception when duplicate_object then null; end $$;

-- PAYMENT PROVIDERS
create table if not exists public.payment_providers (
  id uuid primary key default gen_random_uuid(),
  provider_name text not null unique,
  status payment_provider_status not null default 'disabled',
  config jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
grant select on public.payment_providers to anon, authenticated;
grant all on public.payment_providers to service_role;
alter table public.payment_providers enable row level security;
create policy "anyone reads providers" on public.payment_providers for select using (true);
create policy "admins manage providers" on public.payment_providers for all
  using (has_role(auth.uid(),'admin')) with check (has_role(auth.uid(),'admin'));

insert into public.payment_providers (provider_name, status) values
  ('interac_manual','active'),
  ('interac_business','disabled'),
  ('stripe_onramp','disabled'),
  ('moonpay','disabled'),
  ('paypal_pending','pending_approval')
on conflict (provider_name) do nothing;

-- WEBHOOK EVENTS
create table if not exists public.payment_webhook_events (
  id uuid primary key default gen_random_uuid(),
  provider_name text not null,
  event_type text,
  external_event_id text,
  external_payment_id text,
  fiat_deposit_id uuid,
  payload jsonb not null default '{}'::jsonb,
  status webhook_event_status not null default 'received',
  error_message text,
  created_at timestamptz not null default now(),
  processed_at timestamptz
);
create index if not exists idx_wh_events_provider on public.payment_webhook_events(provider_name);
create index if not exists idx_wh_events_status on public.payment_webhook_events(status);
create index if not exists idx_wh_events_deposit on public.payment_webhook_events(fiat_deposit_id);
grant select on public.payment_webhook_events to authenticated;
grant all on public.payment_webhook_events to service_role;
alter table public.payment_webhook_events enable row level security;
create policy "admins manage webhook events" on public.payment_webhook_events for all
  using (has_role(auth.uid(),'admin')) with check (has_role(auth.uid(),'admin'));

-- FIAT DEPOSITS extensions
alter table public.fiat_deposits
  add column if not exists external_payment_id text,
  add column if not exists provider_name text,
  add column if not exists reconciliation_status deposit_recon_status not null default 'unmatched',
  add column if not exists matched_at timestamptz,
  add column if not exists matched_by uuid,
  add column if not exists payer_reference text,
  add column if not exists bank_confirmation_number text;

create index if not exists idx_fiat_deposits_recon on public.fiat_deposits(reconciliation_status);
create index if not exists idx_fiat_deposits_ref on public.fiat_deposits(reference_code);

-- DEPOSIT DOCUMENTS
create table if not exists public.deposit_documents (
  id uuid primary key default gen_random_uuid(),
  fiat_deposit_id uuid not null,
  user_id uuid not null,
  file_url text,
  file_name text,
  document_type deposit_doc_type not null default 'interac_screenshot',
  status deposit_doc_status not null default 'pending',
  uploaded_at timestamptz not null default now(),
  reviewed_by uuid,
  reviewed_at timestamptz
);
create index if not exists idx_dep_docs_deposit on public.deposit_documents(fiat_deposit_id);
grant select, insert on public.deposit_documents to authenticated;
grant all on public.deposit_documents to service_role;
alter table public.deposit_documents enable row level security;
create policy "view own deposit docs" on public.deposit_documents for select
  using (user_id = auth.uid() or has_role(auth.uid(),'admin'));
create policy "upload own deposit docs" on public.deposit_documents for insert
  with check (user_id = auth.uid());
create policy "admins manage deposit docs" on public.deposit_documents for all
  using (has_role(auth.uid(),'admin')) with check (has_role(auth.uid(),'admin'));

-- AUTO-CONFIRM SETTINGS (seed)
insert into public.app_settings(key,value) values
  ('auto_confirm_matched_deposits', 'false'::jsonb),
  ('maximum_auto_confirm_amount', '0'::jsonb),
  ('require_kyc_for_auto_confirm', 'true'::jsonb),
  ('allowed_auto_confirm_providers', '[]'::jsonb)
on conflict (key) do nothing;

-- RPCs
create or replace function public.upload_deposit_document(
  p_deposit_id uuid, p_file_url text, p_file_name text, p_doc_type deposit_doc_type
) returns uuid language plpgsql security definer set search_path=public as $$
declare v_user uuid := auth.uid(); v_dep record; v_id uuid;
begin
  if v_user is null then raise exception 'Not authenticated'; end if;
  select * into v_dep from public.fiat_deposits where id = p_deposit_id;
  if not found or v_dep.user_id <> v_user then raise exception 'Deposit not found'; end if;
  insert into public.deposit_documents(fiat_deposit_id,user_id,file_url,file_name,document_type)
    values (p_deposit_id, v_user, p_file_url, p_file_name, coalesce(p_doc_type,'interac_screenshot'))
    returning id into v_id;
  insert into public.notifications(user_id,title,message,type)
    values (v_user,'Proof uploaded','Your payment proof has been uploaded for review.','info');
  return v_id;
end $$;

create or replace function public.ingest_payment_webhook(
  p_provider text, p_event_type text, p_external_event_id text,
  p_external_payment_id text, p_payload jsonb,
  p_reference text, p_amount numeric, p_sender_email text
) returns uuid language plpgsql security definer set search_path=public as $$
declare
  v_provider record; v_event_id uuid; v_dep record;
  v_auto boolean; v_max numeric; v_req_kyc boolean; v_allowed jsonb;
  v_kyc record; v_wallet uuid;
begin
  select * into v_provider from public.payment_providers where provider_name = p_provider;
  if not found or v_provider.status <> 'active' then
    insert into public.payment_webhook_events(provider_name,event_type,external_event_id,external_payment_id,payload,status,error_message)
      values (p_provider,p_event_type,p_external_event_id,p_external_payment_id,coalesce(p_payload,'{}'::jsonb),'ignored','Provider not active')
      returning id into v_event_id;
    return v_event_id;
  end if;

  insert into public.payment_webhook_events(provider_name,event_type,external_event_id,external_payment_id,payload,status)
    values (p_provider,p_event_type,p_external_event_id,p_external_payment_id,coalesce(p_payload,'{}'::jsonb),'received')
    returning id into v_event_id;

  -- Attempt match
  select * into v_dep from public.fiat_deposits
    where (p_reference is not null and reference_code = p_reference)
       or (p_external_payment_id is not null and external_payment_id = p_external_payment_id)
    order by created_at desc limit 1;

  if not found then
    update public.payment_webhook_events set status='needs_review', error_message='No matching deposit'
      where id = v_event_id;
    return v_event_id;
  end if;

  -- Amount / email validation
  if p_amount is not null and abs(p_amount - v_dep.fiat_amount) > 0.01 then
    update public.payment_webhook_events set status='needs_review', fiat_deposit_id=v_dep.id, error_message='Amount mismatch'
      where id = v_event_id;
    perform public.record_fraud_event(v_dep.user_id,'deposit_amount_mismatch','medium',null,null,
      jsonb_build_object('expected',v_dep.fiat_amount,'received',p_amount,'deposit_id',v_dep.id));
    update public.fiat_deposits set reconciliation_status='needs_review' where id = v_dep.id;
    return v_event_id;
  end if;

  if p_sender_email is not null and v_dep.sender_email is not null
     and lower(p_sender_email) <> lower(v_dep.sender_email) then
    update public.payment_webhook_events set status='needs_review', fiat_deposit_id=v_dep.id, error_message='Sender email mismatch'
      where id = v_event_id;
    perform public.record_fraud_event(v_dep.user_id,'deposit_email_mismatch','medium',null,null,
      jsonb_build_object('expected',v_dep.sender_email,'received',p_sender_email,'deposit_id',v_dep.id));
    update public.fiat_deposits set reconciliation_status='needs_review' where id = v_dep.id;
    return v_event_id;
  end if;

  -- Mark matched
  update public.fiat_deposits set
    reconciliation_status='matched', matched_at=now(),
    external_payment_id = coalesce(external_payment_id, p_external_payment_id),
    provider_name = coalesce(provider_name, p_provider)
    where id = v_dep.id;
  update public.payment_webhook_events set status='processed', fiat_deposit_id=v_dep.id, processed_at=now()
    where id = v_event_id;
  insert into public.notifications(user_id,title,message,type)
    values (v_dep.user_id,'Deposit matched','Your deposit '||v_dep.reference_code||' has been matched.','info');

  -- Auto-confirm gate
  select coalesce((value)::text::boolean,false) into v_auto from public.app_settings where key='auto_confirm_matched_deposits';
  select coalesce((value)::text::numeric,0) into v_max from public.app_settings where key='maximum_auto_confirm_amount';
  select coalesce((value)::text::boolean,true) into v_req_kyc from public.app_settings where key='require_kyc_for_auto_confirm';
  select value into v_allowed from public.app_settings where key='allowed_auto_confirm_providers';

  if v_auto and v_dep.fiat_amount <= v_max
     and (v_allowed is null or v_allowed @> to_jsonb(p_provider)) then
    if v_req_kyc then
      select * into v_kyc from public.kyc_cases where user_id = v_dep.user_id;
      if v_kyc.status <> 'approved' then return v_event_id; end if;
    end if;
    -- Auto credit
    select id into v_wallet from public.wallets where user_id = v_dep.user_id;
    if v_wallet is not null then
      update public.wallet_balances set balance = balance + v_dep.token_amount, updated_at=now()
        where wallet_id = v_wallet and token = v_dep.token;
      update public.fiat_deposits set status='confirmed', reconciliation_status='confirmed',
        confirmed_at=now() where id = v_dep.id;
      insert into public.token_transactions(wallet_id,token,amount,tx_type,related_deposit_id,memo)
        values (v_wallet, v_dep.token, v_dep.token_amount, 'purchase_credit', v_dep.id,
          'Auto-confirmed via '||p_provider);
      insert into public.notifications(user_id,title,message,type)
        values (v_dep.user_id,'Deposit confirmed','Auto-confirmed '||v_dep.token_amount||' '||v_dep.token,'success');
    end if;
  end if;

  return v_event_id;
end $$;

create or replace function public.admin_match_webhook_event(p_event_id uuid, p_deposit_id uuid)
returns void language plpgsql security definer set search_path=public as $$
declare v_caller uuid := auth.uid(); v_ev record;
begin
  if not has_role(v_caller,'admin') then raise exception 'Forbidden'; end if;
  select * into v_ev from public.payment_webhook_events where id = p_event_id;
  if not found then raise exception 'Event not found'; end if;
  update public.payment_webhook_events set fiat_deposit_id=p_deposit_id, status='processed', processed_at=now(),
    error_message=null where id = p_event_id;
  update public.fiat_deposits set reconciliation_status='matched', matched_at=now(), matched_by=v_caller,
    external_payment_id=coalesce(external_payment_id, v_ev.external_payment_id),
    provider_name=coalesce(provider_name, v_ev.provider_name)
    where id = p_deposit_id;
  insert into public.admin_audit_logs(admin_user_id,action,target_table,target_id,details)
    values (v_caller,'match_webhook_event','payment_webhook_events',p_event_id,
      jsonb_build_object('deposit_id',p_deposit_id));
end $$;

create or replace function public.admin_set_deposit_recon(
  p_deposit_id uuid, p_status deposit_recon_status, p_bank_confirmation text, p_notes text
) returns void language plpgsql security definer set search_path=public as $$
declare v_caller uuid := auth.uid(); v_dep record;
begin
  if not has_role(v_caller,'admin') then raise exception 'Forbidden'; end if;
  select * into v_dep from public.fiat_deposits where id = p_deposit_id;
  if not found then raise exception 'Deposit not found'; end if;
  update public.fiat_deposits set
    reconciliation_status = coalesce(p_status, reconciliation_status),
    bank_confirmation_number = coalesce(p_bank_confirmation, bank_confirmation_number),
    admin_notes = coalesce(p_notes, admin_notes),
    matched_by = coalesce(matched_by, v_caller),
    matched_at = coalesce(matched_at, now())
    where id = p_deposit_id;
  insert into public.notifications(user_id,title,message,type)
    values (v_dep.user_id,'Deposit '||p_status::text,
      'Status: '||p_status::text,
      case when p_status='confirmed' then 'success'::notification_type
           when p_status='rejected' then 'warning'::notification_type
           else 'info'::notification_type end);
  insert into public.admin_audit_logs(admin_user_id,action,target_table,target_id,details)
    values (v_caller,'set_deposit_recon','fiat_deposits',p_deposit_id,
      jsonb_build_object('status',p_status,'bank_confirmation',p_bank_confirmation));
end $$;
