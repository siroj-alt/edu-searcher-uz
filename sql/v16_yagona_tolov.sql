-- v16: yagona to'lov tizimi, markazlarga to'lovlar, sinov darsidan keyin sotib olish, "Bugun" ekrani
-- Bir marta ishga tushiriladi. Qayta ishga tushirilsa ham xato bermaydi (idempotent).

begin;

-- ===================================================================
-- 1. Bosh admin kiritadigan yagona to'lov usullari (barcha markazlar uchun)
-- ===================================================================
create table if not exists public.platform_pay_methods (
  id bigint generated always as identity primary key,
  kind text not null check (kind in ('payme', 'click', 'card', 'bank')),
  title text not null check (char_length(title) between 2 and 80),
  pay_url text check (pay_url is null or (pay_url ~ '^https://[^\s]+$' and char_length(pay_url) <= 300)),
  card_number text check (card_number is null or card_number ~ '^[0-9]{16}$'),
  holder text check (holder is null or char_length(holder) <= 120),
  bank_name text check (bank_name is null or char_length(bank_name) <= 120),
  account_no text check (account_no is null or account_no ~ '^[0-9]{20}$'),
  mfo text check (mfo is null or mfo ~ '^[0-9]{5}$'),
  inn text check (inn is null or inn ~ '^[0-9]{9}$'),
  note text check (note is null or char_length(note) <= 300),
  sort smallint not null default 0,
  active boolean not null default true,
  updated_at timestamptz not null default now(),
  updated_by uuid,
  constraint platform_pay_methods_fields check (
    (kind in ('payme', 'click') and pay_url is not null)
    or (kind = 'card' and card_number is not null and holder is not null)
    or (kind = 'bank' and account_no is not null and mfo is not null and holder is not null)
  )
);
alter table public.platform_pay_methods enable row level security;
drop policy if exists "pay methods read" on public.platform_pay_methods;
create policy "pay methods read" on public.platform_pay_methods for select to authenticated using (active or public.is_admin());
drop policy if exists "pay methods admin" on public.platform_pay_methods;
create policy "pay methods admin" on public.platform_pay_methods for all to authenticated using (public.is_admin()) with check (public.is_admin());
revoke all on public.platform_pay_methods from anon;
grant select, insert, update, delete on public.platform_pay_methods to authenticated;

-- ===================================================================
-- 2. Markazlarning pul qabul qiladigan hisob raqamlari — faqat bosh admin ko'radi
-- ===================================================================
create table if not exists public.center_payout_accounts (
  center_id uuid primary key references public.centers(id) on delete cascade,
  holder text not null check (char_length(holder) between 2 and 120),
  bank_name text check (bank_name is null or char_length(bank_name) <= 120),
  account_no text check (account_no is null or account_no ~ '^[0-9]{20}$'),
  mfo text check (mfo is null or mfo ~ '^[0-9]{5}$'),
  inn text check (inn is null or inn ~ '^[0-9]{9}$'),
  card_number text check (card_number is null or card_number ~ '^[0-9]{16}$'),
  note text check (note is null or char_length(note) <= 300),
  updated_at timestamptz not null default now(),
  updated_by uuid,
  constraint center_payout_accounts_any check (account_no is not null or card_number is not null),
  constraint center_payout_accounts_bank check ((account_no is null) = (mfo is null))
);
alter table public.center_payout_accounts enable row level security;
drop policy if exists "payout accounts admin" on public.center_payout_accounts;
create policy "payout accounts admin" on public.center_payout_accounts for all to authenticated using (public.is_admin()) with check (public.is_admin());
revoke all on public.center_payout_accounts from anon;
grant select, insert, update, delete on public.center_payout_accounts to authenticated;

-- Markazlar avval kiritgan karta raqamlari yangi jadvalga ko'chiriladi
insert into public.center_payout_accounts (center_id, holder, card_number, note)
select i.center_id, left(coalesce(nullif(btrim(i.card_holder), ''), c.name), 120), regexp_replace(i.card_number, '\D', '', 'g'), 'Eski to''lov rekvizitlaridan ko''chirildi'
from public.center_payment_info i join public.centers c on c.id = i.center_id
where regexp_replace(coalesce(i.card_number, ''), '\D', '', 'g') ~ '^[0-9]{16}$'
  and char_length(coalesce(nullif(btrim(i.card_holder), ''), c.name)) >= 2
on conflict (center_id) do nothing;

-- Eski markaz rekvizitlari endi o'quvchilarga ham, markazga ham ko'rinmaydi — faqat bosh adminga
drop policy if exists "read payment info" on public.center_payment_info;
drop policy if exists "manage payment info" on public.center_payment_info;
drop policy if exists "payment info admin" on public.center_payment_info;
create policy "payment info admin" on public.center_payment_info for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Markaz o'z hisob raqamini kiritadi/yangilaydi (o'qiy olmaydi)
create or replace function public.center_set_payout_account(
  p_center uuid, p_holder text, p_bank text, p_account text, p_mfo text, p_inn text, p_card text, p_note text
) returns json language plpgsql security definer set search_path to 'public' as $$
declare
  v_holder text := left(btrim(coalesce(p_holder, '')), 120);
  v_acc text := nullif(regexp_replace(coalesce(p_account, ''), '\D', '', 'g'), '');
  v_mfo text := nullif(regexp_replace(coalesce(p_mfo, ''), '\D', '', 'g'), '');
  v_inn text := nullif(regexp_replace(coalesce(p_inn, ''), '\D', '', 'g'), '');
  v_card text := nullif(regexp_replace(coalesce(p_card, ''), '\D', '', 'g'), '');
begin
  if not public.can_manage_center(p_center) then raise exception 'Ruxsat yo''q' using errcode = 'P0001'; end if;
  if char_length(v_holder) < 2 then raise exception 'Hisob egasining nomini kiriting' using errcode = 'P0001'; end if;
  if v_acc is null and v_card is null then raise exception 'Hisob raqami yoki karta raqamini kiriting' using errcode = 'P0001'; end if;
  if v_acc is not null and v_acc !~ '^[0-9]{20}$' then raise exception 'Hisob raqami 20 ta raqamdan iborat bo''lishi kerak' using errcode = 'P0001'; end if;
  if v_acc is not null and (v_mfo is null or v_mfo !~ '^[0-9]{5}$') then raise exception 'Bank MFO kodi 5 ta raqamdan iborat bo''lishi kerak' using errcode = 'P0001'; end if;
  if v_acc is null then v_mfo := null; end if;
  if v_inn is not null and v_inn !~ '^[0-9]{9}$' then raise exception 'STIR (INN) 9 ta raqamdan iborat bo''lishi kerak' using errcode = 'P0001'; end if;
  if v_card is not null and v_card !~ '^[0-9]{16}$' then raise exception 'Karta raqami 16 ta raqamdan iborat bo''lishi kerak' using errcode = 'P0001'; end if;
  insert into center_payout_accounts (center_id, holder, bank_name, account_no, mfo, inn, card_number, note, updated_at, updated_by)
  values (p_center, v_holder, nullif(left(btrim(coalesce(p_bank, '')), 120), ''), v_acc, v_mfo, v_inn, v_card, nullif(left(btrim(coalesce(p_note, '')), 300), ''), now(), auth.uid())
  on conflict (center_id) do update set holder = excluded.holder, bank_name = excluded.bank_name, account_no = excluded.account_no, mfo = excluded.mfo,
    inn = excluded.inn, card_number = excluded.card_number, note = excluded.note, updated_at = now(), updated_by = auth.uid();
  return public.center_payout_account(p_center);
end $$;

-- Markaz o'z hisobini faqat yashirilgan holda ko'radi (oxirgi 4 raqam)
create or replace function public.center_payout_account(p_center uuid)
returns json language plpgsql stable security definer set search_path to 'public' as $$
declare a record;
begin
  if not public.can_manage_center(p_center) then raise exception 'Ruxsat yo''q' using errcode = 'P0001'; end if;
  select * into a from center_payout_accounts where center_id = p_center;
  if a.center_id is null then return json_build_object('exists', false); end if;
  return json_build_object('exists', true, 'holder', a.holder, 'bank_name', a.bank_name,
    'account', case when a.account_no is not null then '•••• ' || right(a.account_no, 4) end,
    'card', case when a.card_number is not null then '•••• ' || right(a.card_number, 4) end,
    'has_inn', a.inn is not null, 'updated_at', a.updated_at);
end $$;

-- ===================================================================
-- 3. Bosh admin markazlarga qilgan to'lovlar jurnali
-- ===================================================================
create table if not exists public.center_payouts (
  id bigint generated always as identity primary key,
  center_id uuid not null references public.centers(id) on delete restrict,
  period date not null check (extract(day from period) = 1),
  amount integer not null default 0 check (amount >= 0 and amount <= 1000000000),
  fee integer not null default 0 check (fee >= 0 and fee <= 1000000000),
  reference text check (reference is null or char_length(reference) <= 120),
  note text check (note is null or char_length(note) <= 300),
  paid_on date not null default ((now() at time zone 'Asia/Tashkent')::date),
  created_by uuid,
  created_at timestamptz not null default now(),
  constraint center_payouts_positive check (amount + fee > 0)
);
create index if not exists center_payouts_center_idx on public.center_payouts (center_id, period);
alter table public.center_payouts enable row level security;
drop policy if exists "payouts read" on public.center_payouts;
create policy "payouts read" on public.center_payouts for select to authenticated using (public.can_manage_center(center_id));
revoke all on public.center_payouts from anon;
revoke insert, update, delete on public.center_payouts from authenticated;
grant select on public.center_payouts to authenticated;

-- Markaz bo'yicha hisob: o'quvchilardan tushgan (tasdiqlangan) pul, markazga o'tkazilgan, ushlab qolingan xizmat haqi, qoldiq
create or replace function public._center_balance(p_center uuid)
returns json language sql stable security definer set search_path to 'public' as $$
  select json_build_object(
    'collected', coalesce((select sum(amount) from payments where center_id = p_center and status = 'paid'), 0),
    'paid_out', coalesce((select sum(amount) from center_payouts where center_id = p_center), 0),
    'fee', coalesce((select sum(fee) from center_payouts where center_id = p_center), 0),
    'balance', coalesce((select sum(amount) from payments where center_id = p_center and status = 'paid'), 0)
      - coalesce((select sum(amount + fee) from center_payouts where center_id = p_center), 0)
  )
$$;
revoke all on function public._center_balance(uuid) from public, anon, authenticated;

create or replace function public.admin_payout_summary(p_month date default null)
returns json language plpgsql stable security definer set search_path to 'public' as $$
declare v_m date := date_trunc('month', coalesce(p_month, (now() at time zone 'Asia/Tashkent')::date))::date;
begin
  if not public.is_admin() then raise exception 'Ruxsat yo''q' using errcode = 'P0001'; end if;
  return json_build_object('month', v_m, 'centers', coalesce((
    select json_agg(x order by (x->>'balance')::bigint desc, x->>'name') from (
      select json_build_object(
        'id', c.id, 'name', c.name,
        'month_collected', coalesce((select sum(amount) from payments p where p.center_id = c.id and p.status = 'paid' and p.period = v_m), 0),
        'month_paid_out', coalesce((select sum(amount) from center_payouts o where o.center_id = c.id and o.period = v_m), 0),
        'pending', (select count(*) from payments p where p.center_id = c.id and p.status = 'pending'),
        'account', (select json_build_object('holder', a.holder, 'bank_name', a.bank_name, 'account_no', a.account_no, 'mfo', a.mfo, 'inn', a.inn, 'card_number', a.card_number, 'note', a.note, 'updated_at', a.updated_at) from center_payout_accounts a where a.center_id = c.id)
      )::jsonb || public._center_balance(c.id)::jsonb as x
      from centers c
      where exists (select 1 from payments p where p.center_id = c.id)
         or exists (select 1 from center_payouts o where o.center_id = c.id)
         or exists (select 1 from center_payout_accounts a where a.center_id = c.id)
    ) t), '[]'::json));
end $$;

create or replace function public.admin_record_payout(
  p_center uuid, p_period date, p_amount integer, p_fee integer, p_reference text, p_note text, p_paid_on date default null
) returns bigint language plpgsql security definer set search_path to 'public' as $$
declare v_id bigint; v_bal bigint; v_owner uuid; v_name text;
begin
  if not public.is_admin() then raise exception 'Ruxsat yo''q' using errcode = 'P0001'; end if;
  if p_period is null then raise exception 'Qaysi oy uchun ekanini tanlang' using errcode = 'P0001'; end if;
  if coalesce(p_amount, 0) < 0 or coalesce(p_fee, 0) < 0 or coalesce(p_amount, 0) + coalesce(p_fee, 0) <= 0 then
    raise exception 'Summani kiriting' using errcode = 'P0001';
  end if;
  select (public._center_balance(p_center)->>'balance')::bigint into v_bal;
  if coalesce(p_amount, 0) + coalesce(p_fee, 0) > coalesce(v_bal, 0) then
    raise exception 'Summa markaz qoldig''idan (% so''m) oshib ketdi', coalesce(v_bal, 0) using errcode = 'P0001';
  end if;
  if not exists (select 1 from center_payout_accounts where center_id = p_center) and coalesce(p_amount, 0) > 0 then
    raise exception 'Markaz hali hisob raqamini kiritmagan' using errcode = 'P0001';
  end if;
  insert into center_payouts (center_id, period, amount, fee, reference, note, paid_on, created_by)
  values (p_center, date_trunc('month', p_period)::date, coalesce(p_amount, 0), coalesce(p_fee, 0),
    nullif(left(btrim(coalesce(p_reference, '')), 120), ''), nullif(left(btrim(coalesce(p_note, '')), 300), ''),
    coalesce(p_paid_on, (now() at time zone 'Asia/Tashkent')::date), auth.uid())
  returning id into v_id;
  select owner_id, name into v_owner, v_name from centers where id = p_center;
  if v_owner is not null and coalesce(p_amount, 0) > 0 then
    insert into user_notifications (user_id, kind, title, body, center_id, dedupe)
    values (v_owner, 'payout', 'Markazingizga to''lov o''tkazildi',
      v_name || ': ' || to_char(p_amount, 'FM999G999G999') || ' so''m (' || to_char(date_trunc('month', p_period), 'MM.YYYY') || ')', p_center, 'payout:' || v_id)
    on conflict (user_id, dedupe) do nothing;
  end if;
  return v_id;
end $$;

create or replace function public.admin_delete_payout(p_id bigint)
returns void language plpgsql security definer set search_path to 'public' as $$
begin
  if not public.is_admin() then raise exception 'Ruxsat yo''q' using errcode = 'P0001'; end if;
  delete from center_payouts where id = p_id;
end $$;

-- Markaz kabineti: o'z hisobi (tushum, olingan to'lovlar, qoldiq)
create or replace function public.center_payouts_info(p_center uuid)
returns json language plpgsql stable security definer set search_path to 'public' as $$
begin
  if not public.can_manage_center(p_center) then raise exception 'Ruxsat yo''q' using errcode = 'P0001'; end if;
  return public._center_balance(p_center)::jsonb || jsonb_build_object(
    'pending', (select count(*) from payments where center_id = p_center and status = 'pending'),
    'payouts', coalesce((select json_agg(json_build_object('id', id, 'period', period, 'amount', amount, 'fee', fee, 'reference', reference, 'note', note, 'paid_on', paid_on) order by paid_on desc, id desc)
      from (select * from center_payouts where center_id = p_center order by paid_on desc, id desc limit 36) o), '[]'::json),
    'account', public.center_payout_account(p_center));
end $$;

-- ===================================================================
-- 4. O'quvchi to'lovlari: faqat yagona usullar, tasdiqlash faqat bosh adminda
-- ===================================================================
alter table public.payments drop constraint if exists payments_method_check;
alter table public.payments add constraint payments_method_check check (method in ('payme', 'click', 'card', 'bank', 'cash', 'other'));

create or replace function public._platform_method_ok(p_method text)
returns boolean language sql stable security definer set search_path to 'public' as $$
  select exists (select 1 from platform_pay_methods where active and kind = p_method)
$$;

create or replace function public.report_payment(p_enrollment bigint, p_period date, p_method text default 'card'::text, p_note text default null::text)
returns bigint language plpgsql security definer set search_path to 'public' as $$
declare
  e public.enrollments%rowtype;
  v_period date := date_trunc('month', p_period)::date;
  v_now date := date_trunc('month', now() at time zone 'Asia/Tashkent')::date;
  v_id bigint; v_amount integer; v_disc integer; v_src text;
begin
  select * into e from enrollments where id = p_enrollment;
  if not found or e.user_id is distinct from auth.uid() then raise exception 'Kurs topilmadi' using errcode = '42501'; end if;
  if coalesce(e.monthly_fee, 0) <= 0 then raise exception 'Oylik to''lov summasi hali belgilanmagan. Markazga murojaat qiling'; end if;
  if p_method not in ('payme', 'click', 'card', 'bank') or not public._platform_method_ok(p_method) then
    raise exception 'To''lov usulini tanlang' using errcode = 'P0001';
  end if;
  if v_period < date_trunc('month', e.started_on)::date or v_period > (v_now + interval '1 month')::date then raise exception 'Bu oy uchun to''lov qilib bo''lmaydi'; end if;
  if exists (select 1 from payments where enrollment_id = e.id and period = v_period and status <> 'rejected') then raise exception 'Bu oy uchun to''lov allaqachon yuborilgan'; end if;
  v_amount := e.monthly_fee;
  -- Ilova orqali kelganlarga birinchi oy chegirmasi (markaz belgilagan bo'lsa)
  if not exists (select 1 from payments where enrollment_id = e.id and status in ('paid', 'pending')) then
    select c.app_discount into v_disc from centers c where c.id = e.center_id;
    select a.source into v_src from applications a where a.id = e.application_id;
    if coalesce(v_disc, 0) > 0 and coalesce(v_src, '') like '%app%' then
      v_amount := greatest(1000, round(e.monthly_fee * (100 - v_disc) / 100.0)::int);
    end if;
  end if;
  insert into payments (enrollment_id, center_id, user_id, period, amount, method, status, note)
  values (e.id, e.center_id, e.user_id, v_period, v_amount, p_method, 'pending', nullif(left(btrim(coalesce(p_note, '')), 300), ''))
  returning id into v_id;
  return v_id;
end $$;

create or replace function public.report_payment_part(p_enrollment bigint, p_period date, p_amount integer, p_method text, p_note text)
returns boolean language plpgsql security definer set search_path to 'public' as $$
declare e record; c record; v_paid int;
begin
  select * into e from enrollments where id = p_enrollment;
  if e.id is null or e.user_id is distinct from auth.uid() then raise exception 'Ruxsat yo''q' using errcode = 'P0001'; end if;
  select * into c from centers where id = e.center_id;
  if not c.split_payments then raise exception 'Bu markazda to''lovni bo''lib to''lash yoqilmagan' using errcode = 'P0001'; end if;
  if p_method not in ('payme', 'click', 'card', 'bank') or not public._platform_method_ok(p_method) then raise exception 'To''lov usulini tanlang' using errcode = 'P0001'; end if;
  select coalesce(sum(amount), 0) into v_paid from payments where enrollment_id = e.id and period = date_trunc('month', p_period)::date and status in ('paid', 'pending');
  if p_amount < 1000 or p_amount > coalesce(e.monthly_fee, 0) - v_paid then
    raise exception 'Summa 1 000 so''mdan katta va qolgan qarzdan (% so''m) oshmasin', coalesce(e.monthly_fee, 0) - v_paid using errcode = 'P0001';
  end if;
  insert into payments (enrollment_id, center_id, user_id, period, amount, method, status, note)
  values (e.id, e.center_id, e.user_id, date_trunc('month', p_period)::date, p_amount, p_method, 'pending', nullif(left(btrim(coalesce(p_note, '')), 300), ''));
  return true;
end $$;

-- Tasdiqlash endi faqat bosh adminda. Birinchi to'lov tasdiqlanganda o'quvchi to'liq qabul qilinadi va ID karta beriladi.
create or replace function public.confirm_payment(p_id bigint, p_status text)
returns void language plpgsql security definer set search_path to 'public' as $$
declare p public.payments%rowtype; v_first boolean; v_center text; v_course text;
begin
  select * into p from payments where id = p_id for update;
  if not found then raise exception 'To''lov topilmadi'; end if;
  if not public.is_admin() then raise exception 'To''lovlarni faqat EduSearcher ma''muriyati tasdiqlaydi' using errcode = '42501'; end if;
  if p_status not in ('paid', 'rejected') then raise exception 'Holat noto''g''ri'; end if;
  if p_status = 'paid' and p.status = 'rejected' and exists (select 1 from payments where enrollment_id = p.enrollment_id and period = p.period and status <> 'rejected' and id <> p.id) then
    raise exception 'Bu oy uchun boshqa to''lov mavjud';
  end if;
  v_first := p_status = 'paid' and not exists (select 1 from payments where enrollment_id = p.enrollment_id and status = 'paid' and id <> p.id);
  update payments set status = p_status, confirmed_at = now(), confirmed_by = auth.uid() where id = p_id;
  if p.user_id is not null and p.status is distinct from p_status then
    select c.name, e.course_name into v_center, v_course from enrollments e join centers c on c.id = e.center_id where e.id = p.enrollment_id;
    insert into user_notifications (user_id, kind, title, body, center_id, dedupe)
    values (p.user_id, case when p_status = 'paid' then 'payment_ok' else 'payment_bad' end,
      case when v_first then 'Kursga to''liq qabul qilindingiz' when p_status = 'paid' then 'To''lov tasdiqlandi' else 'To''lov tasdiqlanmadi' end,
      coalesce(v_center, '') || ', ' || coalesce(v_course, 'kurs') || ': ' || to_char(p.amount, 'FM999G999G999') || ' so''m (' || to_char(p.period, 'MM.YYYY') || ')'
        || case when v_first then E'\nID kartangiz tayyor — ilovadagi Kabinet bo''limida.' when p_status = 'rejected' then E'\nTo''lov topilmadi. Chek raqamini tekshirib, qayta yuboring.' else '' end,
      p.center_id, 'pay:' || p.id || ':' || p_status)
    on conflict (user_id, dedupe) do nothing;
  end if;
end $$;

-- Naqd yoki boshqa yo'l bilan kelgan to'lovni qo'lda yozish ham faqat bosh adminda
create or replace function public.record_payment(p_enrollment bigint, p_period date, p_amount integer, p_method text default 'bank'::text, p_note text default null::text)
returns bigint language plpgsql security definer set search_path to 'public' as $$
declare e public.enrollments%rowtype; v_period date := date_trunc('month', p_period)::date; v_id bigint;
begin
  select * into e from enrollments where id = p_enrollment;
  if not found then raise exception 'O''quvchi topilmadi'; end if;
  if not public.is_admin() then raise exception 'To''lovlarni faqat EduSearcher ma''muriyati qayd etadi' using errcode = '42501'; end if;
  if p_amount is null or p_amount <= 0 or p_amount > 100000000 then raise exception 'Summani kiriting'; end if;
  if p_method not in ('payme', 'click', 'card', 'bank', 'cash', 'other') then raise exception 'To''lov usuli noto''g''ri'; end if;
  select id into v_id from payments where enrollment_id = e.id and period = v_period and status <> 'rejected';
  if found then
    update payments set amount = p_amount, method = p_method, status = 'paid', confirmed_at = now(), confirmed_by = auth.uid(),
      note = coalesce(nullif(left(btrim(coalesce(p_note, '')), 300), ''), note) where id = v_id;
  else
    insert into payments (enrollment_id, center_id, user_id, period, amount, method, status, note, confirmed_at, confirmed_by)
    values (e.id, e.center_id, e.user_id, v_period, p_amount, p_method, 'paid', nullif(left(btrim(coalesce(p_note, '')), 300), ''), now(), auth.uid())
    returning id into v_id;
  end if;
  return v_id;
end $$;

-- Bosh admin: tasdiqlanishi kerak bo'lgan (yoki barcha) to'lovlar
create or replace function public.admin_payments(p_status text default 'pending', p_limit integer default 200)
returns json language plpgsql stable security definer set search_path to 'public' as $$
begin
  if not public.is_admin() then raise exception 'Ruxsat yo''q' using errcode = 'P0001'; end if;
  return coalesce((select json_agg(x) from (
    select p.id, p.period, p.amount, p.method, p.status, p.note, p.created_at, p.confirmed_at,
      c.id as center_id, c.name as center, e.course_name as course, e.group_name as "group", e.monthly_fee as fee,
      coalesce(nullif(e.full_name, ''), pr.full_name, pr.login) as student, coalesce(e.phone, pr.phone) as phone,
      not exists (select 1 from payments q where q.enrollment_id = p.enrollment_id and q.status = 'paid' and q.id <> p.id) as first
    from payments p join enrollments e on e.id = p.enrollment_id join centers c on c.id = p.center_id left join profiles pr on pr.id = p.user_id
    where p_status = 'all' or p.status = p_status
    order by case when p.status = 'pending' then 0 else 1 end, p.created_at desc
    limit least(greatest(coalesce(p_limit, 200), 1), 500)) x), '[]'::json);
end $$;

-- ===================================================================
-- 5. Bepul sinov darsidan keyin kursni sotib olish taklifi
-- ===================================================================
alter table public.applications add column if not exists offer_dismissed_at timestamptz;

create or replace function public.my_offers()
returns json language sql stable security definer set search_path to 'public' as $$
  select coalesce(json_agg(json_build_object(
    'id', a.id, 'code', coalesce(a.code, 'ES-' || a.id), 'center_id', a.center_id, 'center', c.name, 'logo', c.logo_url,
    'course_id', a.course_id, 'course', coalesce(k.name, a.course_name), 'price', k.price_monthly, 'discount', coalesce(c.app_discount, 0),
    'trial_at', a.trial_at) order by a.trial_at desc), '[]'::json)
  from applications a join centers c on c.id = a.center_id left join courses k on k.id = a.course_id
  where a.user_id = auth.uid() and a.trial_at is not null
    and a.trial_at < now() - interval '30 minutes' and a.trial_at > now() - interval '30 days'
    and a.status in ('new', 'contacted') and a.offer_dismissed_at is null
    and not exists (select 1 from enrollments e where e.user_id = a.user_id and e.center_id = a.center_id and e.status = 'active' and e.course_id is not distinct from a.course_id)
$$;

create or replace function public.dismiss_offer(p_application bigint)
returns void language plpgsql security definer set search_path to 'public' as $$
begin
  update applications set offer_dismissed_at = now(), crm_stage = case when crm_stage in ('new', 'called', 'no_answer', 'trial') then 'thinking' else crm_stage end, updated_at = now()
  where id = p_application and user_id = auth.uid();
  if not found then raise exception 'Taklif topilmadi' using errcode = 'P0001'; end if;
end $$;

create or replace function public.buy_course(p_application bigint)
returns json language plpgsql security definer set search_path to 'public' as $$
declare a public.applications%rowtype; v_name text; v_price integer; v_branch uuid; v_id bigint; v_owner uuid; v_center text; v_disc integer;
begin
  select * into a from applications where id = p_application for update;
  if not found or a.user_id is distinct from auth.uid() then raise exception 'Ariza topilmadi' using errcode = 'P0001'; end if;
  if a.status in ('rejected', 'cancelled') then raise exception 'Bu ariza yopilgan. Markazga qayta ariza bering' using errcode = 'P0001'; end if;
  if a.course_id is null then raise exception 'Kurs tanlanmagan. Markaz bilan bog''laning' using errcode = 'P0001'; end if;
  select name, price_monthly into v_name, v_price from courses where id = a.course_id and center_id = a.center_id;
  if not found then raise exception 'Kurs topilmadi' using errcode = 'P0001'; end if;
  if coalesce(v_price, 0) <= 0 then raise exception 'Markaz bu kurs narxini hali belgilamagan. Markaz bilan bog''laning' using errcode = 'P0001'; end if;
  if exists (select 1 from enrollments where user_id = a.user_id and center_id = a.center_id and status = 'active' and course_id is not distinct from a.course_id) then
    raise exception 'Siz bu kursga allaqachon yozilgansiz' using errcode = 'P0001';
  end if;
  if (select count(*) from branches where center_id = a.center_id) = 1 then select id into v_branch from branches where center_id = a.center_id; end if;
  insert into enrollments (center_id, user_id, application_id, course_id, course_name, group_name, full_name, phone, monthly_fee, started_on, branch_id, student_confirmed, student_confirmed_at)
  values (a.center_id, a.user_id, a.id, a.course_id, v_name, null, a.full_name, a.phone, v_price, (now() at time zone 'Asia/Tashkent')::date, v_branch, true, now())
  returning id into v_id;
  update applications set status = 'accepted', reply = null, decided_by = auth.uid(), decided_at = now(), updated_at = now() where id = a.id;
  select owner_id, name, app_discount into v_owner, v_center, v_disc from centers where id = a.center_id;
  if v_owner is not null then
    insert into user_notifications (user_id, kind, title, body, center_id, dedupe)
    values (v_owner, 'enroll', 'Yangi o''quvchi kursni tanladi', a.full_name || ' — ' || v_name || E'\nBirinchi oylik to''lovdan keyin to''liq qabul qilinadi. Guruhini belgilang.', a.center_id, 'buy:' || v_id)
    on conflict (user_id, dedupe) do nothing;
  end if;
  return json_build_object('enrollment_id', v_id, 'fee', v_price,
    'first', case when coalesce(v_disc, 0) > 0 and coalesce(a.source, '') like '%app%' then greatest(1000, round(v_price * (100 - v_disc) / 100.0)::int) else v_price end);
end $$;

-- ===================================================================
-- 6. "Bugun" ekrani uchun bitta so'rov
-- ===================================================================
create or replace function public.my_today()
returns json language plpgsql stable security definer set search_path to 'public' as $$
declare
  v_uid uuid := auth.uid();
  v_now timestamp := now() at time zone 'Asia/Tashkent';
  v_today date := v_now::date;
  v_dow int := extract(isodow from v_now)::int;
begin
  if v_uid is null then raise exception 'Avval hisobingizga kiring' using errcode = 'P0001'; end if;
  return json_build_object(
    'items', coalesce((select json_agg(json_build_object(
        'enrollment_id', e.id, 'center_id', e.center_id, 'center', c.name, 'course', e.course_name, 'group', e.group_name, 'fee', e.monthly_fee,
        'pay', public._enr_pay_state(e.id),
        'paid_once', coalesce(e.monthly_fee, 0) = 0 or exists (select 1 from payments py where py.enrollment_id = e.id and py.status = 'paid'),
        'attendance', (select json_build_object('lessons', count(*), 'present', count(*) filter (where status in ('present', 'late'))) from attendance av where av.enrollment_id = e.id and av.lesson_date > v_today - 30),
        'last_grade', (select json_build_object('grade', g, 'date', d) from (
            select av.grade g, av.lesson_date d from attendance av where av.enrollment_id = e.id and av.grade is not null
            union all select s.grade, s.graded_at::date from homework_submissions s where s.enrollment_id = e.id and s.grade is not null
            order by 2 desc limit 1) lg),
        'homework', coalesce((select json_agg(json_build_object('id', h.id, 'title', h.title, 'due', h.due_on, 'done', exists (select 1 from homework_submissions s where s.homework_id = h.id and s.enrollment_id = e.id)) order by h.due_on nulls last, h.created_at desc)
            from (select * from homework h where h.center_id = e.center_id
                    and (h.enrollment_id = e.id or (h.enrollment_id is null and (h.course_id is null or h.course_id = e.course_id) and (h.group_name is null or h.group_name = e.group_name)))
                    and (h.due_on is null or h.due_on >= v_today - 1) and h.created_at > now() - interval '21 days'
                  order by h.created_at desc limit 5) h), '[]'::json)
      ) order by e.started_on desc)
      from enrollments e join centers c on c.id = e.center_id where e.user_id = v_uid and e.status = 'active'), '[]'::json),
    'next', (select json_build_object('enrollment_id', x.eid, 'center_id', x.center_id, 'center', x.center, 'course', x.course, 'group', x.group_name,
                'date', x.d, 'starts', to_char(x.starts, 'HH24:MI'), 'ends', to_char(x.ends, 'HH24:MI'), 'room', x.room, 'teacher', x.teacher, 'branch', x.branch,
                'lat', x.lat, 'lng', x.lng)
      from (
        select e.id eid, e.center_id, c.name center, e.course_name course, s.group_name, s.starts, s.ends, s.room, t.full_name teacher, b.address branch,
          b.lat, b.lng,
          (v_today + ((s.weekday - v_dow + 7) % 7) + case when s.weekday = v_dow and s.ends <= v_now::time then 7 else 0 end) as d
        from enrollments e
        join center_schedule s on s.center_id = e.center_id and s.group_name = e.group_name
        join centers c on c.id = e.center_id
        left join center_teachers t on t.id = s.teacher_id
        left join branches b on b.id = coalesce(s.branch_id, e.branch_id)
        where e.user_id = v_uid and e.status = 'active'
      ) x
      where not exists (select 1 from lesson_changes l join center_schedule s2 on s2.id = l.schedule_id where l.on_date = x.d and l.kind = 'cancel' and s2.center_id = x.center_id and s2.group_name = x.group_name and s2.starts = x.starts)
      order by x.d, x.starts limit 1),
    'offers', public.my_offers()
  );
end $$;

-- ===================================================================
-- 7. Huquqlar
-- ===================================================================
revoke all on function public.center_set_payout_account(uuid, text, text, text, text, text, text, text) from public, anon;
revoke all on function public.center_payout_account(uuid) from public, anon;
revoke all on function public.admin_payout_summary(date) from public, anon;
revoke all on function public.admin_record_payout(uuid, date, integer, integer, text, text, date) from public, anon;
revoke all on function public.admin_delete_payout(bigint) from public, anon;
revoke all on function public.center_payouts_info(uuid) from public, anon;
revoke all on function public._platform_method_ok(text) from public, anon, authenticated;
revoke all on function public.admin_payments(text, integer) from public, anon;
revoke all on function public.my_offers() from public, anon;
revoke all on function public.dismiss_offer(bigint) from public, anon;
revoke all on function public.buy_course(bigint) from public, anon;
revoke all on function public.my_today() from public, anon;
grant execute on function public.center_set_payout_account(uuid, text, text, text, text, text, text, text) to authenticated;
grant execute on function public.center_payout_account(uuid) to authenticated;
grant execute on function public.admin_payout_summary(date) to authenticated;
grant execute on function public.admin_record_payout(uuid, date, integer, integer, text, text, date) to authenticated;
grant execute on function public.admin_delete_payout(bigint) to authenticated;
grant execute on function public.center_payouts_info(uuid) to authenticated;
grant execute on function public.admin_payments(text, integer) to authenticated;
grant execute on function public.my_offers() to authenticated;
grant execute on function public.dismiss_offer(bigint) to authenticated;
grant execute on function public.buy_course(bigint) to authenticated;
grant execute on function public.my_today() to authenticated;

commit;
