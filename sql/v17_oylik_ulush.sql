-- v17: platforma haqi — o'quvchining HAR OYLIK to'lovidan ulush (avval: faqat birinchi oylikdan).
-- Umumiy ulush: site_settings.billing_rate (0..1). Markaz uchun alohida ulush: center_commissions.
-- Jadval RLS bilan yopiq (siyosat yo'q) — faqat quyidagi SECURITY DEFINER funksiyalar o'qiydi/yozadi.

create table if not exists public.center_commissions (
  center_id uuid primary key references public.centers(id) on delete cascade,
  rate numeric not null check (rate >= 0 and rate <= 1),
  updated_at timestamptz not null default now()
);
alter table public.center_commissions enable row level security;

create or replace function public.admin_set_center_commission(p_center uuid, p_rate numeric)
returns void language plpgsql security definer set search_path to 'public' as $$
begin
  if not is_admin() then raise exception 'Ruxsat yo''q' using errcode = '42501'; end if;
  if p_rate is null then
    delete from center_commissions where center_id = p_center;
  else
    if p_rate < 0 or p_rate > 1 then raise exception 'Ulush 0 dan 100 foizgacha bo''lishi kerak' using errcode = 'P0001'; end if;
    insert into center_commissions (center_id, rate, updated_at) values (p_center, p_rate, now())
    on conflict (center_id) do update set rate = excluded.rate, updated_at = now();
  end if;
end $$;
revoke all on function public.admin_set_center_commission(uuid, numeric) from public, anon;
grant execute on function public.admin_set_center_commission(uuid, numeric) to authenticated;

-- Oylik hisob: tasdiqlangan (paid) to'lovlardan ulush, markazlar kesimida
create or replace function public.admin_billing(p_month date)
returns json language plpgsql stable security definer set search_path to 'public' as $$
declare
  m0 date := date_trunc('month', coalesce(p_month, current_date))::date;
  m1 date := (date_trunc('month', coalesce(p_month, current_date)) + interval '1 month')::date;
  v_rate numeric := coalesce((select (value #>> '{}')::numeric from site_settings where key = 'billing_rate'), 0.1);
begin
  if not is_admin() then raise exception 'Ruxsat yo''q' using errcode = '42501'; end if;
  return (
    with f as (
      select p.id as pid, p.amount as base, p.period, p.center_id as cid, en.full_name, en.course_name, en.student_confirmed, a.code,
        coalesce(cc.rate, v_rate) as rate,
        case
          when en.student_confirmed = false then 'rad'
          when en.ended_on is not null and en.ended_on - en.started_on < 14 then 'qisqa'
          else 'ok' end as state,
        round(p.amount * coalesce(cc.rate, v_rate))::int as amount
      from payments p
      join enrollments en on en.id = p.enrollment_id
      join applications a on a.id = en.application_id
      left join center_commissions cc on cc.center_id = p.center_id
      where p.status = 'paid' and p.period >= m0 and p.period < m1
    )
    select json_build_object(
      'month', to_char(m0, 'YYYY-MM'), 'rate', v_rate, 'flat', 0,
      'total', coalesce((select sum(amount) from f where state = 'ok'), 0),
      'centers', coalesce((select json_agg(x order by x.amount desc) from (
        select ce.id, ce.name, ce.contract_status, ce.contract_start,
          (ce.contract_start is null or ce.contract_start > m0 - 90) as trial,
          coalesce(cc.rate, v_rate) as rate,
          count(*) filter (where f.state = 'ok') as ok_count,
          count(*) filter (where f.state <> 'ok') as skipped,
          coalesce(sum(f.base) filter (where f.state = 'ok'), 0) as base,
          coalesce(sum(f.amount) filter (where f.state = 'ok'), 0) as amount,
          json_agg(json_build_object('code', f.code, 'name', f.full_name, 'course', f.course_name, 'fee', f.base,
            'start', f.period, 'state', f.state, 'confirmed', f.student_confirmed, 'amount', f.amount) order by f.period, f.pid) as items
        from f join centers ce on ce.id = f.cid
        left join center_commissions cc on cc.center_id = ce.id
        group by ce.id, cc.rate) x), '[]'::json)
    )
  );
end $$;

-- Markazlarga to'lov paneli: har markaz uchun ulush, sinov davri va shu oyda ushlab qolingan xizmat haqi
create or replace function public.admin_payout_summary(p_month date default null)
returns json language plpgsql stable security definer set search_path to 'public' as $$
declare
  v_m date := date_trunc('month', coalesce(p_month, (now() at time zone 'Asia/Tashkent')::date))::date;
  v_rate numeric := coalesce((select (value #>> '{}')::numeric from site_settings where key = 'billing_rate'), 0.1);
begin
  if not public.is_admin() then raise exception 'Ruxsat yo''q' using errcode = 'P0001'; end if;
  return json_build_object('month', v_m, 'rate', v_rate, 'centers', coalesce((
    select json_agg(x order by (x->>'balance')::bigint desc, x->>'name') from (
      select json_build_object(
        'id', c.id, 'name', c.name,
        'month_collected', coalesce((select sum(amount) from payments p where p.center_id = c.id and p.status = 'paid' and p.period = v_m), 0),
        'month_paid_out', coalesce((select sum(amount) from center_payouts o where o.center_id = c.id and o.period = v_m), 0),
        'month_fee', coalesce((select sum(fee) from center_payouts o where o.center_id = c.id and o.period = v_m), 0),
        'rate', coalesce((select rate from center_commissions cc where cc.center_id = c.id), v_rate),
        'rate_custom', exists (select 1 from center_commissions cc where cc.center_id = c.id),
        'trial', (c.contract_start is null or c.contract_start > v_m - 90),
        'pending', (select count(*) from payments p where p.center_id = c.id and p.status = 'pending'),
        'account', (select json_build_object('holder', a.holder, 'bank_name', a.bank_name, 'account_no', a.account_no, 'mfo', a.mfo, 'inn', a.inn, 'card_number', a.card_number, 'note', a.note, 'updated_at', a.updated_at) from center_payout_accounts a where a.center_id = c.id)
      )::jsonb || public._center_balance(c.id)::jsonb as x
      from centers c
      where exists (select 1 from payments p where p.center_id = c.id)
         or exists (select 1 from center_payouts o where o.center_id = c.id)
         or exists (select 1 from center_payout_accounts a where a.center_id = c.id)
    ) t), '[]'::json));
end $$;
