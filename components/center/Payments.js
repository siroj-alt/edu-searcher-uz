'use client';
import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { rpcMsg, fmtSum, fmtDay, fmtMonth, PAY_METHOD, PAY_STATUS } from '../../lib/auth';

const digits = (v) => String(v || '').replace(/\D/g, '');

// Markaz: o'quvchilar to'lovlari (EduSearcher orqali), markazga o'tkazmalar va markazning hisob raqami
export default function Payments({ centerId }) {
  const [rows, setRows] = useState(null);
  const [info, setInfo] = useState(null);
  const [err, setErr] = useState('');

  const load = useCallback(async () => {
    const [p, i] = await Promise.all([
      supabase.from('payments')
        .select('id,period,amount,method,status,note,created_at,confirmed_at,enrollments(full_name,phone,course_name,group_name)')
        .eq('center_id', centerId).order('created_at', { ascending: false }).limit(500),
      supabase.rpc('center_payouts_info', { p_center: centerId })
    ]);
    if (p.error) { setErr("To'lovlarni yuklab bo'lmadi."); setRows([]); } else { setErr(''); setRows(p.data || []); }
    setInfo(i.error ? { error: rpcMsg(i.error) } : i.data);
  }, [centerId]);
  useEffect(() => { setRows(null); setInfo(null); load(); }, [load]);

  const pending = (rows || []).filter((r) => r.status === 'pending');
  const table = (list) => (
    <div className="card ascroll" style={{ padding: 0 }}>
      <table className="atable">
        <thead><tr><th>Sana</th><th>O'quvchi</th><th>Kurs</th><th>Oy</th><th>Summa</th><th>Usul</th><th>Holat</th></tr></thead>
        <tbody>
          {list.map((r) => (
            <tr key={r.id} className={r.status === 'pending' ? 'new' : ''}>
              <td style={{ whiteSpace: 'nowrap' }}>{fmtDay(r.created_at)}</td>
              <td><b>{r.enrollments?.full_name}</b><div className="muted">{r.enrollments?.phone}</div></td>
              <td>{r.enrollments?.course_name}{r.enrollments?.group_name ? <div className="muted">{r.enrollments.group_name}</div> : null}</td>
              <td style={{ whiteSpace: 'nowrap' }}>{fmtMonth(r.period)}</td>
              <td style={{ whiteSpace: 'nowrap' }}><b>{fmtSum(r.amount)}</b></td>
              <td>{PAY_METHOD[r.method] || r.method}</td>
              <td><span className={'pillst ' + (r.status === 'rejected' ? 'rejected' : '')}>{PAY_STATUS[r.status]}</span></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );

  return (
    <>
      <div className="card" style={{ marginTop: 6 }}>
        <b>To'lovlar EduSearcher orqali qabul qilinadi</b>
        <p className="muted" style={{ margin: '4px 0 0' }}>O'quvchilar barcha markazlar uchun yagona EduSearcher rekvizitlariga to'laydi. To'lovni EduSearcher ma'muriyati tasdiqlaydi, so'ng pul quyidagi hisob raqamingizga o'tkaziladi. Birinchi to'lov tasdiqlangach o'quvchi to'liq qabul qilinadi va ID karta oladi.</p>
      </div>
      {err ? <div className="formmsg err" style={{ margin: '12px 0' }} role="alert">{err}</div> : null}

      <div className="sec"><h2>Hisob-kitob</h2><i /></div>
      {info === null ? <div className="card muted">Yuklanmoqda...</div> : info.error ? <div className="formmsg err">{info.error}</div> : (
        <div className="two">
          <div className="card"><div className="muted">O'quvchilardan tushgan (tasdiqlangan)</div><b style={{ fontSize: 22 }}>{fmtSum(info.collected)}</b></div>
          <div className="card"><div className="muted">Sizga o'tkazilgan{info.fee ? ` · xizmat haqi ${fmtSum(info.fee)}` : ''}</div><b style={{ fontSize: 22 }}>{fmtSum(info.paid_out)}</b>
            <div className="muted">O'tkazilishi kutilmoqda: <b>{fmtSum(info.balance)}</b></div></div>
        </div>
      )}

      <div className="sec"><h2>Pul qabul qiladigan hisob raqamingiz</h2><i /></div>
      {info && !info.error ? <PayoutAccount centerId={centerId} acc={info.account} onSaved={load} /> : null}

      {info && !info.error && info.payouts?.length ? (
        <>
          <div className="sec"><h2>Sizga o'tkazilgan to'lovlar</h2><i /></div>
          <div className="card ascroll" style={{ padding: 0 }}>
            <table className="atable">
              <thead><tr><th>Sana</th><th>Oy</th><th>Summa</th><th>Xizmat haqi</th><th>Hujjat</th></tr></thead>
              <tbody>{info.payouts.map((p) => (
                <tr key={p.id}><td>{fmtDay(p.paid_on)}</td><td>{fmtMonth(p.period)}</td><td><b>{fmtSum(p.amount)}</b></td><td>{fmtSum(p.fee)}</td><td>{p.reference || ''}{p.note ? <div className="muted">{p.note}</div> : null}</td></tr>
              ))}</tbody>
            </table>
          </div>
        </>
      ) : null}

      <div className="sec"><h2>O'quvchilar to'lovlari{pending.length ? ` (${pending.length} ta tekshirilmoqda)` : ''}</h2><i /></div>
      {rows === null ? <div className="card muted">Yuklanmoqda...</div> : rows.length ? table(rows) : <div className="card muted">Hali to'lov yo'q.</div>}
    </>
  );
}

// Markaz hisob raqamini faqat kiritadi; saqlangandan keyin u yashirin (oxirgi 4 raqam) ko'rinadi.
function PayoutAccount({ centerId, acc, onSaved }) {
  const [edit, setEdit] = useState(!acc?.exists);
  const [f, setF] = useState({ holder: acc?.holder || '', bank: acc?.bank_name || '', account: '', mfo: '', inn: '', card: '', note: '' });
  const [st, setSt] = useState({ busy: false, err: '', ok: '' });
  const set = (k, max) => (e) => setF({ ...f, [k]: max ? digits(e.target.value).slice(0, max) : e.target.value });

  async function save(e) {
    e.preventDefault();
    const fail = (m) => setSt({ busy: false, err: m, ok: '' });
    if (f.holder.trim().length < 2) return fail('Hisob egasini (tashkilot yoki tadbirkor nomini) kiriting.');
    if (!f.account && !f.card) return fail('Hisob raqami yoki karta raqamini kiriting.');
    if (f.account && f.account.length !== 20) return fail("Hisob raqami 20 ta raqamdan iborat bo'lishi kerak.");
    if (f.account && f.mfo.length !== 5) return fail("MFO 5 ta raqamdan iborat bo'lishi kerak.");
    if (f.inn && f.inn.length !== 9) return fail("STIR 9 ta raqamdan iborat bo'lishi kerak.");
    if (f.card && f.card.length !== 16) return fail("Karta raqami 16 ta raqamdan iborat bo'lishi kerak.");
    setSt({ busy: true, err: '', ok: '' });
    const { error } = await supabase.rpc('center_set_payout_account', {
      p_center: centerId, p_holder: f.holder.trim(), p_bank: f.bank.trim() || null, p_account: f.account || null, p_mfo: f.mfo || null,
      p_inn: f.inn || null, p_card: f.card || null, p_note: f.note.trim() || null
    });
    if (error) return fail(rpcMsg(error, "Saqlanmadi. Ma'lumotlarni tekshiring."));
    setSt({ busy: false, err: '', ok: "Saqlandi. Hisob raqamingiz faqat EduSearcher ma'muriyatiga ko'rinadi." });
    setEdit(false);
    setF((x) => ({ ...x, account: '', mfo: '', inn: '', card: '' }));
    onSaved();
  }

  if (!edit && acc?.exists) {
    return (
      <div className="card stack">
        <div><b>{acc.holder}</b>{acc.bank_name ? <span className="muted"> · {acc.bank_name}</span> : null}</div>
        <div className="muted">{[acc.account ? `Hisob raqami ${acc.account}` : '', acc.card ? `Karta ${acc.card}` : '', acc.has_inn ? 'STIR kiritilgan' : ''].filter(Boolean).join(' · ')}</div>
        <div className="muted">Xavfsizlik uchun to'liq raqam bu yerda ko'rsatilmaydi — uni faqat EduSearcher ma'muriyati ko'radi.{acc.updated_at ? ` Oxirgi o'zgarish: ${fmtDay(acc.updated_at)}.` : ''}</div>
        <button type="button" className="btn ghost sm" style={{ alignSelf: 'flex-start' }} onClick={() => { setEdit(true); setSt({ busy: false, err: '', ok: '' }); }}>Yangi hisob raqamini kiritish</button>
        {st.ok ? <div className="formmsg ok">{st.ok}</div> : null}
      </div>
    );
  }
  return (
    <form className="card stack" onSubmit={save}>
      <p className="muted" style={{ margin: 0 }}>EduSearcher o'quvchilardan tushgan pulni shu hisobga o'tkazadi. Kiritilgan raqam boshqa hech kimga, jumladan o'quvchilarga ko'rinmaydi.</p>
      <div className="two">
        <label>Hisob egasi (MChJ yoki YaTT nomi)<input value={f.holder} onChange={set('holder')} maxLength={120} autoComplete="off" /></label>
        <label>Bank nomi<input value={f.bank} onChange={set('bank')} maxLength={120} autoComplete="off" /></label>
      </div>
      <div className="two">
        <label>Hisob raqami (20 raqam)<input value={f.account} onChange={set('account', 20)} inputMode="numeric" autoComplete="off" /></label>
        <label>MFO (5 raqam)<input value={f.mfo} onChange={set('mfo', 5)} inputMode="numeric" autoComplete="off" /></label>
      </div>
      <div className="two">
        <label>STIR (ixtiyoriy)<input value={f.inn} onChange={set('inn', 9)} inputMode="numeric" autoComplete="off" /></label>
        <label>Yoki karta raqami (16 raqam)<input value={f.card} onChange={set('card', 16)} inputMode="numeric" autoComplete="off" /></label>
      </div>
      <label>Izoh (ixtiyoriy)<input value={f.note} onChange={set('note')} maxLength={300} /></label>
      <div className="row" style={{ justifyContent: 'flex-start' }}>
        <button className="btn sm" disabled={st.busy}>Saqlash</button>
        {acc?.exists ? <button type="button" className="btn ghost sm" onClick={() => setEdit(false)}>Bekor qilish</button> : null}
      </div>
      {st.err ? <div className="formmsg err" role="alert">{st.err}</div> : null}
    </form>
  );
}
