'use client';
import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { rpcMsg, fmtSum, fmtDay, fmtMonth, PAY_METHOD, PAY_STATUS, PLATFORM_KINDS } from '../../lib/auth';

const TABS = [['tasdiq', "To'lovlarni tasdiqlash"], ['usullar', "To'lov usullari"], ['markazlar', 'Markazlarga to\'lov']];
const digits = (v) => String(v || '').replace(/\D/g, '');
const nz = (v) => (String(v || '').trim() ? String(v).trim() : null);
const group4 = (v) => digits(v).replace(/(\d{4})(?=\d)/g, '$1 ');
const ping = () => { try { window.dispatchEvent(new Event('es-admin-counts')); } catch { /* */ } };

// Bosh admin: o'quvchilar to'lovlari, yagona rekvizitlar va markazlarga o'tkazmalar
export default function PaymentsAdmin() {
  const [tab, setTab] = useState('tasdiq');
  const [pending, setPending] = useState(0);
  const loadCount = useCallback(async () => {
    const { count } = await supabase.from('payments').select('id', { count: 'exact', head: true }).eq('status', 'pending');
    setPending(count || 0);
  }, []);
  useEffect(() => { loadCount(); }, [loadCount]);
  return (
    <>
      <div className="tabs">
        {TABS.map(([k, v]) => (
          <button key={k} type="button" className={'tab' + (tab === k ? ' on' : '')} onClick={() => setTab(k)}>
            {v}{k === 'tasdiq' && pending ? <em className="tcnt">{pending}</em> : null}
          </button>
        ))}
      </div>
      {tab === 'tasdiq' ? <Confirm onChange={() => { loadCount(); ping(); }} /> : null}
      {tab === 'usullar' ? <Methods /> : null}
      {tab === 'markazlar' ? <Payouts /> : null}
    </>
  );
}

// ===== 1. O'quvchilar yuborgan to'lovlarni tasdiqlash =====
function Confirm({ onChange }) {
  const [status, setStatus] = useState('pending');
  const [rows, setRows] = useState(null);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(0);
  const load = useCallback(async () => {
    const { data, error } = await supabase.rpc('admin_payments', { p_status: status, p_limit: 300 });
    if (error) { setErr(rpcMsg(error, "To'lovlarni yuklab bo'lmadi.")); setRows([]); return; }
    setErr(''); setRows(data || []);
  }, [status]);
  useEffect(() => { setRows(null); load(); }, [load]);

  async function decide(r, st) {
    const q = st === 'paid'
      ? `${r.student}: ${fmtSum(r.amount)} tushganini hisobda ko'rdingizmi? Tasdiqlansa o'quvchiga xabar boradi${r.first ? ' va ID karta beriladi' : ''}.`
      : `${r.student} to'lovini rad etasizmi? O'quvchi qayta yuborishi mumkin bo'ladi.`;
    if (!confirm(q)) return;
    setBusy(r.id);
    const { error } = await supabase.rpc('confirm_payment', { p_id: r.id, p_status: st });
    setBusy(0);
    if (error) return setErr(rpcMsg(error));
    load(); onChange();
  }

  return (
    <>
      <div className="tabs chips" style={{ marginBottom: 12 }}>
        {[['pending', 'Kutilmoqda'], ['paid', 'Tasdiqlangan'], ['rejected', 'Rad etilgan'], ['all', 'Hammasi']].map(([k, v]) => (
          <button key={k} type="button" className={'tab' + (status === k ? ' on' : '')} onClick={() => setStatus(k)}>{v}</button>
        ))}
      </div>
      {err ? <div className="formmsg err" role="alert" style={{ marginBottom: 12 }}>{err}</div> : null}
      {rows === null ? <div className="card muted">Yuklanmoqda...</div> : !rows.length ? (
        <div className="card muted">{status === 'pending' ? "Tasdiq kutayotgan to'lov yo'q. O'quvchi ilovada yoki saytda «To'lov qildim» ni bossa, to'lov shu yerda paydo bo'ladi." : "To'lov topilmadi."}</div>
      ) : (
        <div className="card ascroll" style={{ padding: 0 }}>
          <table className="atable">
            <thead><tr><th>Yuborilgan</th><th>O'quvchi</th><th>Markaz / kurs</th><th>Oy</th><th>Summa</th><th>Usul / chek</th><th /></tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} className={r.status === 'pending' ? 'new' : ''}>
                  <td style={{ whiteSpace: 'nowrap' }}>{fmtDay(r.created_at)}</td>
                  <td><b>{r.student}</b><div className="muted">{r.phone}</div>{r.first ? <div className="muted">Birinchi to'lov</div> : null}</td>
                  <td>{r.center}<div className="muted">{[r.course, r.group].filter(Boolean).join(' · ')}</div></td>
                  <td style={{ whiteSpace: 'nowrap' }}>{fmtMonth(r.period)}</td>
                  <td style={{ whiteSpace: 'nowrap' }}><b>{fmtSum(r.amount)}</b>{r.fee && r.fee !== r.amount ? <div className="muted">oylik {fmtSum(r.fee)}</div> : null}</td>
                  <td>{PAY_METHOD[r.method] || r.method}{r.note ? <div className="muted">{r.note}</div> : null}</td>
                  <td>
                    <div className="acts">
                      {r.status === 'pending' ? (
                        <>
                          <button type="button" className="btn sm" disabled={busy === r.id} onClick={() => decide(r, 'paid')}>Tasdiqlash</button>
                          <button type="button" className="btn ghost sm" disabled={busy === r.id} onClick={() => decide(r, 'rejected')}>Rad etish</button>
                        </>
                      ) : (
                        <>
                          <span className={'pillst ' + (r.status === 'rejected' ? 'rejected' : '')}>{PAY_STATUS[r.status]}</span>
                          {r.status === 'paid' ? <button type="button" className="btn ghost sm" disabled={busy === r.id} onClick={() => decide(r, 'rejected')}>Bekor qilish</button> : null}
                          {r.status === 'rejected' ? <button type="button" className="btn ghost sm" disabled={busy === r.id} onClick={() => decide(r, 'paid')}>Tasdiqlash</button> : null}
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}

// ===== 2. Yagona to'lov usullari (barcha markazlar uchun) =====
const EMPTY = { kind: 'card', title: '', pay_url: '', card_number: '', holder: '', bank_name: '', account_no: '', mfo: '', inn: '', note: '', sort: '0', active: true };
function Methods() {
  const [rows, setRows] = useState(null);
  const [edit, setEdit] = useState(null);
  const [err, setErr] = useState('');
  const load = useCallback(async () => {
    const { data, error } = await supabase.from('platform_pay_methods').select('*').order('sort').order('id');
    if (error) { setErr(rpcMsg(error, "Yuklab bo'lmadi.")); setRows([]); return; }
    setErr(''); setRows(data || []);
  }, []);
  useEffect(() => { load(); }, [load]);

  async function toggle(r) {
    const { error } = await supabase.from('platform_pay_methods').update({ active: !r.active, updated_at: new Date().toISOString() }).eq('id', r.id);
    if (error) return setErr(rpcMsg(error));
    load();
  }
  async function remove(r) {
    if (!confirm(`«${r.title}» o'chirilsinmi? O'quvchilar bu usulni boshqa ko'rmaydi.`)) return;
    const { error } = await supabase.from('platform_pay_methods').delete().eq('id', r.id);
    if (error) return setErr(rpcMsg(error));
    load();
  }

  return (
    <>
      <p className="muted" style={{ margin: '0 0 12px' }}>Barcha markazlarning o'quvchilari faqat shu yerda kiritilgan usullar orqali to'laydi. Markazlarning o'z rekvizitlari o'quvchilarga ko'rsatilmaydi.</p>
      {err ? <div className="formmsg err" role="alert" style={{ marginBottom: 12 }}>{err}</div> : null}
      {rows === null ? <div className="card muted">Yuklanmoqda...</div> : (
        <div className="stack">
          {!rows.length ? <div className="card"><b>Hali to'lov usuli yo'q.</b><p className="muted">Kamida bitta usul qo'shmaguningizcha o'quvchilar to'lov yubora olmaydi.</p></div> : null}
          {rows.map((r) => (
            <div key={r.id} className="card" style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap', opacity: r.active ? 1 : 0.6 }}>
              <div style={{ flex: '1 1 260px', minWidth: 0 }}>
                <b>{r.title}</b> <span className="pillst">{PLATFORM_KINDS[r.kind]}</span>{r.active ? null : <span className="pillst rejected">O'chirilgan</span>}
                <div className="muted" style={{ wordBreak: 'break-all' }}>
                  {r.kind === 'card' ? `${group4(r.card_number)} · ${r.holder}` : r.kind === 'bank' ? `${r.holder} · h/r ${r.account_no} · MFO ${r.mfo}${r.inn ? ` · STIR ${r.inn}` : ''}${r.bank_name ? ` · ${r.bank_name}` : ''}` : r.pay_url}
                </div>
                {r.note ? <div className="muted">{r.note}</div> : null}
              </div>
              <div className="acts">
                <button type="button" className="btn ghost sm" onClick={() => setEdit({ ...EMPTY, ...Object.fromEntries(Object.entries(r).map(([k, v]) => [k, v ?? ''])), sort: String(r.sort ?? 0) })}>Tahrirlash</button>
                <button type="button" className="btn ghost sm" onClick={() => toggle(r)}>{r.active ? "O'chirish" : 'Yoqish'}</button>
                <button type="button" className="btn ghost sm" onClick={() => remove(r)}>Olib tashlash</button>
              </div>
            </div>
          ))}
          {edit ? <MethodForm v={edit} onDone={() => { setEdit(null); load(); }} onCancel={() => setEdit(null)} />
            : <button type="button" className="btn sm" style={{ alignSelf: 'flex-start' }} onClick={() => setEdit({ ...EMPTY })}>To'lov usulini qo'shish</button>}
        </div>
      )}
    </>
  );
}

function MethodForm({ v, onDone, onCancel }) {
  const [f, setF] = useState(v);
  const [st, setSt] = useState({ busy: false, err: '' });
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  async function save(e) {
    e.preventDefault();
    const fail = (m) => setSt({ busy: false, err: m });
    const row = {
      kind: f.kind, title: String(f.title).trim(), note: nz(f.note), sort: Math.max(0, Math.min(99, Number(f.sort) || 0)), active: !!f.active,
      pay_url: null, card_number: null, holder: null, bank_name: null, account_no: null, mfo: null, inn: null, updated_at: new Date().toISOString()
    };
    if (row.title.length < 2) return fail("Nomini kiriting (masalan: «Uzcard / Humo karta»).");
    if (f.kind === 'payme' || f.kind === 'click') {
      row.pay_url = String(f.pay_url).trim();
      if (!/^https:\/\/\S+$/i.test(row.pay_url)) return fail("To'lov havolasi https:// bilan boshlanishi kerak.");
    } else if (f.kind === 'card') {
      row.card_number = digits(f.card_number); row.holder = nz(f.holder);
      if (!/^\d{16}$/.test(row.card_number)) return fail("Karta raqami 16 ta raqamdan iborat bo'lishi kerak.");
      if (!row.holder) return fail('Karta egasini kiriting.');
    } else {
      row.account_no = digits(f.account_no); row.mfo = digits(f.mfo); row.inn = digits(f.inn) || null; row.holder = nz(f.holder); row.bank_name = nz(f.bank_name);
      if (!row.holder) return fail('Hisob egasini (tashkilot nomini) kiriting.');
      if (!/^\d{20}$/.test(row.account_no)) return fail("Hisob raqami 20 ta raqamdan iborat bo'lishi kerak.");
      if (!/^\d{5}$/.test(row.mfo)) return fail("MFO 5 ta raqamdan iborat bo'lishi kerak.");
      if (row.inn && !/^\d{9}$/.test(row.inn)) return fail("STIR 9 ta raqamdan iborat bo'lishi kerak.");
    }
    setSt({ busy: true, err: '' });
    const q = v.id ? supabase.from('platform_pay_methods').update(row).eq('id', v.id) : supabase.from('platform_pay_methods').insert(row);
    const { error } = await q;
    if (error) return fail(rpcMsg(error, "Saqlanmadi. Ma'lumotlarni tekshiring."));
    onDone();
  }

  return (
    <form className="card stack" onSubmit={save}>
      <b>{v.id ? "To'lov usulini tahrirlash" : "Yangi to'lov usuli"}</b>
      <div className="two">
        <label>Turi
          <select value={f.kind} onChange={set('kind')}>
            {Object.entries(PLATFORM_KINDS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
          </select>
        </label>
        <label>Nomi (o'quvchiga ko'rinadi)<input value={f.title} onChange={set('title')} maxLength={80} placeholder={f.kind === 'card' ? 'Uzcard / Humo karta' : f.kind === 'bank' ? "Bank o'tkazmasi (yuridik shaxslar)" : f.kind === 'payme' ? "Payme orqali to'lash" : "Click orqali to'lash"} /></label>
      </div>
      {f.kind === 'payme' || f.kind === 'click' ? (
        <label>To'lov havolasi<input value={f.pay_url} onChange={set('pay_url')} maxLength={300} placeholder={f.kind === 'payme' ? 'https://payme.uz/...' : 'https://my.click.uz/...'} /></label>
      ) : f.kind === 'card' ? (
        <div className="two">
          <label>Karta raqami<input value={group4(f.card_number)} onChange={(e) => setF({ ...f, card_number: digits(e.target.value).slice(0, 16) })} inputMode="numeric" placeholder="8600 0000 0000 0000" /></label>
          <label>Karta egasi<input value={f.holder} onChange={set('holder')} maxLength={120} placeholder="Ism familiya yoki tashkilot" /></label>
        </div>
      ) : (
        <>
          <div className="two">
            <label>Hisob egasi (tashkilot)<input value={f.holder} onChange={set('holder')} maxLength={120} placeholder="Smart Combinator MChJ" /></label>
            <label>Bank nomi<input value={f.bank_name} onChange={set('bank_name')} maxLength={120} /></label>
          </div>
          <div className="two">
            <label>Hisob raqami (20 raqam)<input value={f.account_no} onChange={(e) => setF({ ...f, account_no: digits(e.target.value).slice(0, 20) })} inputMode="numeric" /></label>
            <label>MFO<input value={f.mfo} onChange={(e) => setF({ ...f, mfo: digits(e.target.value).slice(0, 5) })} inputMode="numeric" /></label>
          </div>
          <label>STIR (ixtiyoriy)<input value={f.inn} onChange={(e) => setF({ ...f, inn: digits(e.target.value).slice(0, 9) })} inputMode="numeric" /></label>
        </>
      )}
      <div className="two">
        <label>Izoh (ixtiyoriy)<input value={f.note} onChange={set('note')} maxLength={300} placeholder="Masalan: izohga ariza raqamini yozing" /></label>
        <label>Tartib raqami<input value={f.sort} onChange={(e) => setF({ ...f, sort: digits(e.target.value).slice(0, 2) })} inputMode="numeric" /></label>
      </div>
      <label style={{ flexDirection: 'row', alignItems: 'center', gap: 8, display: 'flex' }}><input type="checkbox" checked={!!f.active} onChange={(e) => setF({ ...f, active: e.target.checked })} style={{ width: 'auto' }} /> O'quvchilarga ko'rsatilsin</label>
      <div className="row" style={{ justifyContent: 'flex-start' }}>
        <button className="btn sm" disabled={st.busy}>Saqlash</button>
        <button type="button" className="btn ghost sm" onClick={onCancel}>Bekor qilish</button>
      </div>
      {st.err ? <div className="formmsg err" role="alert">{st.err}</div> : null}
    </form>
  );
}

// ===== 3. Markazlarga to'lov: tushum, o'tkazilgan, qoldiq =====
const monthOf = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
function Payouts() {
  const [month, setMonth] = useState(monthOf(new Date()));
  const [d, setD] = useState(null);
  const [err, setErr] = useState('');
  const [open, setOpen] = useState('');
  const [hist, setHist] = useState({});
  const load = useCallback(async () => {
    const { data, error } = await supabase.rpc('admin_payout_summary', { p_month: month + '-01' });
    if (error) { setErr(rpcMsg(error, "Hisobni yuklab bo'lmadi.")); setD({ centers: [] }); return; }
    setErr(''); setD(data);
  }, [month]);
  useEffect(() => { setD(null); load(); }, [load]);

  async function loadHist(id) {
    const { data } = await supabase.from('center_payouts').select('*').eq('center_id', id).order('paid_on', { ascending: false }).order('id', { ascending: false }).limit(50);
    setHist((h) => ({ ...h, [id]: data || [] }));
  }
  async function del(p) {
    if (!confirm(`${fmtSum(p.amount)} (${fmtDay(p.paid_on)}) yozuvi o'chirilsinmi? Faqat xato kiritilgan bo'lsa o'chiring.`)) return;
    const { error } = await supabase.rpc('admin_delete_payout', { p_id: p.id });
    if (error) return setErr(rpcMsg(error));
    loadHist(p.center_id); load();
  }

  const list = d?.centers || [];
  const tot = list.reduce((s, c) => ({ col: s.col + Number(c.collected || 0), out: s.out + Number(c.paid_out || 0) + Number(c.fee || 0), bal: s.bal + Number(c.balance || 0) }), { col: 0, out: 0, bal: 0 });
  return (
    <>
      <p className="muted" style={{ margin: '0 0 12px' }}>O'quvchilar to'lagan pul avval EduSearcher hisobiga tushadi. Shu yerda har bir markazning qoldig'ini ko'rib, o'zingiz o'tkazasiz va o'tkazmani yozib qo'yasiz. Markazlarning hisob raqamlari faqat sizga ko'rinadi.</p>
      <div className="row" style={{ justifyContent: 'flex-start', gap: 10, marginBottom: 12, flexWrap: 'wrap' }}>
        <label style={{ display: 'flex', alignItems: 'center', gap: 8 }}>Oy <input type="month" value={month} onChange={(e) => e.target.value && setMonth(e.target.value)} style={{ width: 'auto' }} /></label>
      </div>
      {err ? <div className="formmsg err" role="alert" style={{ marginBottom: 12 }}>{err}</div> : null}
      {d === null ? <div className="card muted">Yuklanmoqda...</div> : (
        <>
          <div className="two" style={{ marginBottom: 12 }}>
            <div className="card"><div className="muted">Jami tushum (tasdiqlangan)</div><b style={{ fontSize: 22 }}>{fmtSum(tot.col)}</b></div>
            <div className="card"><div className="muted">Markazlarga o'tkazilishi kerak (qoldiq)</div><b style={{ fontSize: 22 }}>{fmtSum(tot.bal)}</b></div>
          </div>
          {!list.length ? <div className="card muted">Hali tushum yo'q.</div> : null}
          <div className="stack">
            {list.map((c) => (
              <div key={c.id} className="card stack">
                <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'flex-start' }}>
                  <div style={{ flex: '1 1 240px', minWidth: 0 }}>
                    <b>{c.name}</b>
                    <div className="muted">Shu oy tushum: {fmtSum(c.month_collected)} · Shu oy o'tkazildi: {fmtSum(c.month_paid_out)}{c.pending ? ` · ${c.pending} ta to'lov tasdiq kutmoqda` : ''}</div>
                    <div className="muted">Jami tushum {fmtSum(c.collected)} · o'tkazilgan {fmtSum(c.paid_out)} · xizmat haqi {fmtSum(c.fee)}</div>
                    <RateRow c={c} onSaved={load} />
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div className="muted">Qoldiq</div>
                    <b style={{ fontSize: 20, color: Number(c.balance) > 0 ? 'var(--accent)' : undefined }}>{fmtSum(c.balance)}</b>
                  </div>
                </div>
                {c.account ? (
                  <div className="muted" style={{ wordBreak: 'break-all' }}>
                    <b>{c.account.holder}</b>
                    {c.account.account_no ? ` · h/r ${c.account.account_no} · MFO ${c.account.mfo}` : ''}
                    {c.account.inn ? ` · STIR ${c.account.inn}` : ''}
                    {c.account.bank_name ? ` · ${c.account.bank_name}` : ''}
                    {c.account.card_number ? ` · karta ${group4(c.account.card_number)}` : ''}
                    {c.account.note ? ` · ${c.account.note}` : ''}
                  </div>
                ) : <div className="formmsg err">Markaz hali hisob raqamini kiritmagan — markaz kabinetidagi «To'lovlar» bo'limida kiritishi kerak.</div>}
                <div className="acts">
                  <button type="button" className="btn sm" disabled={Number(c.balance) <= 0} onClick={() => setOpen(open === c.id ? '' : c.id)}>To'lov qildim</button>
                  <button type="button" className="btn ghost sm" onClick={() => (hist[c.id] ? setHist((h) => ({ ...h, [c.id]: undefined })) : loadHist(c.id))}>{hist[c.id] ? 'Tarixni yopish' : "O'tkazmalar tarixi"}</button>
                </div>
                {open === c.id ? <PayoutForm c={c} month={month} onDone={() => { setOpen(''); load(); if (hist[c.id]) loadHist(c.id); }} onCancel={() => setOpen('')} /> : null}
                {hist[c.id] ? (hist[c.id].length ? (
                  <div className="ascroll"><table className="atable">
                    <thead><tr><th>Sana</th><th>Oy</th><th>O'tkazildi</th><th>Xizmat haqi</th><th>Hujjat / izoh</th><th /></tr></thead>
                    <tbody>{hist[c.id].map((p) => (
                      <tr key={p.id}><td>{fmtDay(p.paid_on)}</td><td>{fmtMonth(p.period)}</td><td><b>{fmtSum(p.amount)}</b></td><td>{fmtSum(p.fee)}</td>
                        <td>{p.reference || ''}{p.note ? <div className="muted">{p.note}</div> : null}</td>
                        <td><button type="button" className="btn ghost sm" onClick={() => del(p)}>O'chirish</button></td></tr>
                    ))}</tbody>
                  </table></div>
                ) : <div className="muted">Hali o'tkazma yo'q.</div>) : null}
              </div>
            ))}
          </div>
        </>
      )}
    </>
  );
}

const pctText = (r) => String(Math.round(Number(r || 0) * 1000) / 10).replace('.', ',') + '%';

// Markaz uchun alohida ulush (bo'sh = umumiy ulush)
function RateRow({ c, onSaved }) {
  const [v, setV] = useState('');
  const [edit, setEdit] = useState(false);
  const [st, setSt] = useState({ busy: false, err: '' });
  async function save(clear) {
    const n = clear ? null : Number(String(v).replace(',', '.'));
    if (!clear && !(n >= 0 && n <= 100 && String(v).trim() !== '')) return setSt({ busy: false, err: "Ulush 0 dan 100 gacha bo'lsin." });
    setSt({ busy: true, err: '' });
    const { error } = await supabase.rpc('admin_set_center_commission', { p_center: c.id, p_rate: clear ? null : Math.round(n * 10) / 1000 });
    if (error) return setSt({ busy: false, err: rpcMsg(error) });
    setSt({ busy: false, err: '' }); setEdit(false); onSaved();
  }
  return (
    <div className="muted" style={{ marginTop: 4 }}>
      Ulush: <b>{pctText(c.rate)}</b>{c.rate_custom ? ' (shu markaz uchun alohida)' : ' (umumiy)'}{c.trial ? ' · sinov davri' : ''}{' '}
      {edit ? (
        <span style={{ display: 'inline-flex', gap: 6, alignItems: 'center', flexWrap: 'wrap' }}>
          <input value={v} onChange={(e) => setV(e.target.value)} inputMode="decimal" placeholder="%" style={{ width: 70 }} aria-label="Markaz uchun ulush, foiz" />
          <button type="button" className="btn sm" disabled={st.busy} onClick={() => save(false)}>Saqlash</button>
          {c.rate_custom ? <button type="button" className="btn ghost sm" disabled={st.busy} onClick={() => save(true)}>Umumiyga qaytarish</button> : null}
          <button type="button" className="btn ghost sm" onClick={() => setEdit(false)}>Yopish</button>
        </span>
      ) : <button type="button" className="btn ghost sm" onClick={() => { setV(String(Math.round(Number(c.rate || 0) * 1000) / 10).replace('.', ',')); setEdit(true); }}>O'zgartirish</button>}
      {st.err ? <span className="formmsg err" role="alert"> {st.err}</span> : null}
    </div>
  );
}

function PayoutForm({ c, month, onDone, onCancel }) {
  const today = new Date().toISOString().slice(0, 10);
  // Xizmat haqi taklifi: shu oy tushumidan ulush (sinov davrida 0), shu oyda allaqachon ushlab qolingani ayriladi
  const sugFee = c.trial ? 0 : Math.min(Math.max(0, Number(c.balance) || 0), Math.max(0, Math.round(Number(c.month_collected || 0) * Number(c.rate || 0)) - Number(c.month_fee || 0)));
  const sugAmount = Math.max(0, (Number(c.balance) || 0) - sugFee);
  const [f, setF] = useState({ amount: String(sugAmount), fee: String(sugFee), period: month, reference: '', note: '', paid_on: today });
  const [st, setSt] = useState({ busy: false, err: '' });
  const amount = Number(digits(f.amount)) || 0, fee = Number(digits(f.fee)) || 0;
  async function save(e) {
    e.preventDefault();
    if (amount + fee <= 0) return setSt({ busy: false, err: 'Summani kiriting.' });
    if (amount + fee > Number(c.balance)) return setSt({ busy: false, err: `Summa qoldiqdan (${fmtSum(c.balance)}) oshmasin.` });
    if (!confirm(`${c.name}ga ${fmtSum(amount)} o'tkazildi deb yozilsinmi?${fee ? ` Xizmat haqi: ${fmtSum(fee)}.` : ''}`)) return;
    setSt({ busy: true, err: '' });
    const { error } = await supabase.rpc('admin_record_payout', { p_center: c.id, p_period: f.period + '-01', p_amount: amount, p_fee: fee, p_reference: f.reference.trim() || null, p_note: f.note.trim() || null, p_paid_on: f.paid_on || null });
    if (error) return setSt({ busy: false, err: rpcMsg(error) });
    onDone();
  }
  return (
    <form className="stack" onSubmit={save} style={{ borderTop: '1px solid var(--line)', paddingTop: 12 }}>
      <div className="two">
        <label>Markazga o'tkazilgan summa<input value={f.amount} onChange={(e) => setF({ ...f, amount: digits(e.target.value).slice(0, 10) })} inputMode="numeric" /></label>
        <label>Ushlab qolingan xizmat haqi<input value={f.fee} onChange={(e) => setF({ ...f, fee: digits(e.target.value).slice(0, 10) })} inputMode="numeric" /></label>
      </div>
      <div className="two">
        <label>Qaysi oy uchun<input type="month" value={f.period} onChange={(e) => e.target.value && setF({ ...f, period: e.target.value })} /></label>
        <label>O'tkazilgan sana<input type="date" value={f.paid_on} max={today} onChange={(e) => setF({ ...f, paid_on: e.target.value })} /></label>
      </div>
      <div className="two">
        <label>To'lov hujjati raqami<input value={f.reference} onChange={(e) => setF({ ...f, reference: e.target.value })} maxLength={120} placeholder="Masalan: 0045 yoki tranzaksiya ID" /></label>
        <label>Izoh (ixtiyoriy)<input value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} maxLength={300} /></label>
      </div>
      <div className="muted">{c.trial ? 'Sinov davri: xizmat haqi olinmaydi.' : `Xizmat haqi taklifi: shu oy tushumi ${fmtSum(c.month_collected)} × ${pctText(c.rate)}${Number(c.month_fee) ? ` − allaqachon ushlangan ${fmtSum(c.month_fee)}` : ''}. Xohlasangiz o'zgartiring.`}</div>
      <div className="muted">Qoldiq: {fmtSum(c.balance)} → yozilgandan keyin {fmtSum(Number(c.balance) - amount - fee)}</div>
      <div className="row" style={{ justifyContent: 'flex-start' }}>
        <button className="btn sm" disabled={st.busy}>Saqlash</button>
        <button type="button" className="btn ghost sm" onClick={onCancel}>Bekor qilish</button>
      </div>
      {st.err ? <div className="formmsg err" role="alert">{st.err}</div> : null}
    </form>
  );
}

