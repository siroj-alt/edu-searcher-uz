'use client';
import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from '../../lib/supabase';
import { useMe, refreshMe, signOut, rpcMsg, fmtSum, fmtDay, fmtMonth, monthsFrom, thisMonth, APP_STATUS, PAY_METHOD, PAY_STATUS } from '../../lib/auth';
import SavedList from '../SavedList';
import TgLink from '../shared/TgLink';
import BranchTransfer from './BranchTransfer';
import { AccountTypeCard, ReferralCard, FamilyTab, DiaryBox, InboxTab, useInbox, IC } from './Extras';
import { ResultForm } from '../center/PublicExtras';
import PalettePicker from '../PalettePicker';
import { CertificatesTab, EnrollMore, IdCardTab, ScheduleTab, WorkLinks } from './ProTabs';

const TABS_STUDENT = [['markazlar', 'Markazlarim'], ['karta', 'ID karta'], ['jadval', 'Jadval'], ['tolov', "To'lovlar"], ['sertifikat', 'Sertifikatlar'], ['oila', 'Oila'], ['xabarlar', 'Xabarlar'], ['saqlangan', 'Saqlanganlar'], ['profil', 'Profil']];
const TABS_PARENT = [['farzandlar', 'Farzandlarim'], ['jadval', 'Jadval'], ['markazlar', 'Arizalar'], ['sertifikat', 'Sertifikatlar'], ['xabarlar', 'Xabarlar'], ['saqlangan', 'Saqlanganlar'], ['profil', 'Profil']];
const ALL_TABS = ['markazlar', 'karta', 'jadval', 'sertifikat', 'tolov', 'oila', 'xabarlar', 'saqlangan', 'profil', 'farzandlar'];
const ENR_STATUS = { active: "O'qiyapman", finished: 'Tugatilgan', left: "To'xtatilgan" };
const ext = { target: '_blank', rel: 'noopener noreferrer' };

// Foydalanuvchining shaxsiy kabineti
export default function UserCabinet({ initialTab = '' }) {
  const me = useMe();
  const [tab, setTab] = useState(ALL_TABS.includes(initialTab) ? initialTab : '');
  const inbox = useInbox(me);
  const parent = me?.accountType === 'parent';
  const TABS = parent ? TABS_PARENT : TABS_STUDENT;
  // Hisob turiga mos boshlang'ich bo'lim (va tur o'zgarsa — mos bo'limga o'tish)
  useEffect(() => {
    if (!me) return;
    setTab((t) => (t && TABS.some(([k]) => k === t) ? t : parent ? 'farzandlar' : 'markazlar'));
  }, [me, parent]); // eslint-disable-line react-hooks/exhaustive-deps
  const [d, setD] = useState(null);
  const [err, setErr] = useState('');

  const load = useCallback(async () => {
    if (!me) return;
    const [a, e, p] = await Promise.all([
      supabase.from('applications').select('id,code,center_id,course_name,status,reply,note,created_at,trial_at,centers(name)').eq('user_id', me.id).order('created_at', { ascending: false }).limit(200),
      supabase.from('enrollments').select('id,center_id,branch_id,course_name,group_name,monthly_fee,started_on,ended_on,status,centers(name)').eq('user_id', me.id).order('created_at', { ascending: false }).limit(200),
      supabase.from('payments').select('id,enrollment_id,period,amount,method,status,note,created_at').eq('user_id', me.id).order('period', { ascending: false }).limit(1000)
    ]);
    if (a.error || e.error || p.error) { setErr("Ma'lumotlarni yuklab bo'lmadi. Internetni tekshirib, sahifani yangilang."); return; }
    const ids = [...new Set((e.data || []).map((x) => x.center_id))];
    const actIds = [...new Set((e.data || []).filter((x) => x.status === 'active').map((x) => x.center_id))];
    const [info, br, trs] = await Promise.all([
      supabase.from('platform_pay_methods').select('id,kind,title,pay_url,card_number,holder,bank_name,account_no,mfo,inn,note').eq('active', true).order('sort').order('id'),
      actIds.length ? supabase.from('branches').select('id,center_id,address,district_id').in('center_id', actIds) : { data: [] },
      supabase.from('enrollment_transfers').select('id,enrollment_id,to_branch_id,status,admin_note,wanted_from,created_at,decided_at').eq('user_id', me.id).order('created_at', { ascending: false }).limit(100)
    ]);
    const dIds = [...new Set((br.data || []).map((b) => b.district_id).filter(Boolean))];
    const ds = dIds.length ? await supabase.from('districts').select('id,name').in('id', dIds) : { data: [] };
    const branches = {};
    for (const b of br.data || []) (branches[b.center_id] = branches[b.center_id] || []).push(b);
    setErr('');
    setD({
      apps: a.data || [], enr: e.data || [], pays: p.data || [], methods: info.data || [],
      branches, dist: Object.fromEntries((ds.data || []).map((x) => [x.id, x.name])), tr: trs.data || []
    });
  }, [me]);
  useEffect(() => { load(); }, [load]);

  if (me === undefined) return <div className="wrap page"><div className="card muted">Yuklanmoqda...</div></div>;
  if (!me) {
    return (
      <div className="wrap page">
        <div className="card empty-state">
          <h1 className="h2">Shaxsiy kabinet</h1>
          <p className="muted">Saqlangan markazlar, arizalar va to'lovlaringizni ko'rish uchun kabinetingizga kiring.</p>
          <p style={{ marginTop: 14 }}><Link className="btn" href="/kirish?next=/kabinet">Kirish yoki ro'yxatdan o'tish</Link></p>
        </div>
      </div>
    );
  }

  const active = (d?.enr || []).filter((x) => x.status === 'active');
  return (
    <div className="wrap page">
      <div className="cab-head">
        <div>
          <h1 className="h1s">Salom, {(me.full_name || me.login || 'foydalanuvchi').split(/\s+/)[0]}!</h1>
          <p className="muted"><span className={'acct-badge' + (parent ? ' par' : '')}>{parent ? IC.family(14) : IC.user(14)}{parent ? 'Ota-ona' : "O'quvchi"}</span>{me.login ? ` login: ${me.login}` : ''}</p>
        </div>
        <div className="row">
          {me.role === 'center_owner' ? <Link className="btn sm" href="/markaz-kabineti">Markaz kabineti</Link> : null}
          <button type="button" className="btn ghost sm" onClick={() => signOut()}>Chiqish</button>
        </div>
      </div>
      <div className="tabs">
        {TABS.map(([k, v]) => <button key={k} type="button" className={'tab' + (tab === k ? ' on' : '')} onClick={() => setTab(k)}>{v}{k === 'xabarlar' && inbox.unread ? <em className="tcnt">{inbox.unread}</em> : null}</button>)}
      </div>
      {err ? <div className="formmsg err" style={{ marginBottom: 12 }}>{err}</div> : null}
      {!me.phone && tab !== 'profil' ? (
        <div className="card note-card" style={{ marginBottom: 12 }}>
          <b>Telefon raqamingizni qo'shing</b>
          <p className="muted" style={{ margin: '4px 0 10px' }}>Arizalaringiz bo'yicha markazlar siz bilan telefon orqali bog'lanadi.</p>
          <button type="button" className="btn sm" onClick={() => setTab('profil')}>Profilni to'ldirish</button>
        </div>
      ) : null}
      {me.role === 'user' ? <TgLink compact forStudent /> : null}
      <WorkLinks />

      {tab === 'markazlar' ? (
        !d ? <div className="card muted">Yuklanmoqda...</div> : (
          <>
            <Offers onDone={() => { load(); setTab('tolov'); }} />
            {active.length ? (
              <>
                <div className="sec" style={{ marginTop: 10 }}><h2>O'qiyotgan kurslarim</h2><i /></div>
                <div className="grid2">
                  {active.map((x) => (
                    <div key={x.id} className="card" style={{ marginBottom: 0 }}>
                      <Link href={`/centers/${x.center_id}`}><b style={{ fontSize: 17 }}>{x.centers?.name || 'Markaz'}</b></Link>
                      <div className="tags">
                        <span className="tag on">{x.course_name}</span>
                        {x.group_name ? <span className="tag">{x.group_name}</span> : null}
                        <span className="tag">{fmtDay(x.started_on)} dan</span>
                      </div>
                      <div className="crow" style={{ marginTop: 8 }}>
                        <span className="muted">Oylik to'lov</span>
                        <b>{x.monthly_fee ? fmtSum(x.monthly_fee) : 'Belgilanmagan'}</b>
                      </div>
                      <BranchTransfer e={x} branches={d.branches[x.center_id] || []} dist={d.dist} transfers={d.tr} onChange={load} />
                      <EnrollActions e={x} onPay={() => setTab('tolov')} />
                      <EnrollMore e={x} />
                    </div>
                  ))}
                </div>
              </>
            ) : null}
            {parent ? <div className="card note-card" style={{ marginTop: 10 }}><b>Farzandingiz uchun ariza bering</b><p className="muted" style={{ marginTop: 4 }}>Markaz sahifasidagi formada farzandingiz ismini yozing. Arizalar holati shu yerda ko'rinadi.</p></div> : null}
            <div className="sec" style={{ marginTop: active.length ? 34 : 10 }}><h2>Arizalarim</h2><i /></div>
            {d.apps.length ? d.apps.map((a) => <AppRow key={a.id} a={a} onChange={load} />) : (
              <div className="card empty-state">
                <h2 className="h2">Hali ariza yubormagansiz</h2>
                <p className="muted">O'zingizga mos markazni toping va uning sahifasidagi «O'qishga ariza berish» formasini to'ldiring.</p>
                <p style={{ marginTop: 14 }}><Link className="btn" href="/search">Markazlarni ko'rish</Link></p>
              </div>
            )}
          </>
        )
      ) : null}

      {tab === 'farzandlar' ? <FamilyTab mode="parent" /> : null}
      {tab === 'karta' ? <IdCardTab /> : null}
      {tab === 'jadval' ? <ScheduleTab /> : null}
      {tab === 'sertifikat' ? <CertificatesTab /> : null}
      {tab === 'oila' ? <FamilyTab mode="student" /> : null}
      {tab === 'xabarlar' ? <InboxTab inbox={inbox} /> : null}

      {tab === 'tolov' ? (!d ? <div className="card muted">Yuklanmoqda...</div> : <PaymentsTab d={d} onChange={load} />) : null}

      {tab === 'saqlangan' ? (
        <>
          <p className="muted" style={{ marginBottom: 14 }}>Yoqqan markazlarni yurakcha belgisi bilan saqlang: ular kabinetingizda turadi va barcha qurilmalaringizda ko'rinadi.</p>
          <SavedList />
        </>
      ) : null}

      {tab === 'profil' ? (
        <>
          <ProfileTab me={me} />
          <div className="grid2" style={{ marginTop: 16 }}>
            <AccountTypeCard me={me} />
            <ReferralCard />
          </div>
        </>
      ) : null}
    </div>
  );
}

// Faol kurs: kundalik, natija qo'shish, to'lovlar
function EnrollActions({ e, onPay }) {
  const [open, setOpen] = useState('');
  return (
    <>
      <div className="row enr-acts">
        <button type="button" className="btn sm" onClick={onPay}>To'lovlar</button>
        <button type="button" className={'btn ghost sm' + (open === 'diary' ? ' on' : '')} onClick={() => setOpen(open === 'diary' ? '' : 'diary')}>{IC.book(16)} Kundalik</button>
        <button type="button" className={'btn ghost sm' + (open === 'res' ? ' on' : '')} onClick={() => setOpen(open === 'res' ? '' : 'res')}>{IC.trophy(16)} Natijam</button>
      </div>
      {open === 'diary' ? <DiaryBox enrollmentId={e.id} /> : null}
      {open === 'res' ? <div style={{ marginTop: 10 }}><ResultForm centerId={e.center_id} centerName={e.centers?.name} /></div> : null}
    </>
  );
}

function AppRow({ a, onChange }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  async function cancel() {
    if (!confirm('Arizani bekor qilasizmi?')) return;
    setBusy(true);
    const { error } = await supabase.rpc('cancel_application', { p_id: a.id });
    setBusy(false);
    if (error) return setErr(rpcMsg(error));
    onChange();
  }
  return (
    <div className="card">
      <div className="row">
        <div>
          <Link href={`/centers/${a.center_id}`}><b>{a.centers?.name || 'Markaz'}</b></Link>
          <div className="muted" style={{ fontSize: 14 }}>{a.course_name || "Kurs ko'rsatilmagan"} · {fmtDay(a.created_at)}{a.code ? <> · ariza raqami <b>{a.code}</b></> : null}</div>
        </div>
        <div className="row">
          <span className={'pillst ' + a.status}>{APP_STATUS[a.status] || a.status}</span>
          {a.status === 'new' || a.status === 'contacted' ? <button type="button" className="btn ghost sm" disabled={busy} onClick={cancel}>Bekor qilish</button> : null}
        </div>
      </div>
      {a.trial_at ? <p className="trial-line">Bepul sinov darsi: <b>{new Date(a.trial_at).toLocaleString('ru-RU', { timeZone: 'Asia/Tashkent', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</b></p> : null}
      {a.status === 'new' ? <p className="muted" style={{ fontSize: 13.5, marginTop: 8 }}>Ariza markazga yetkazildi. Markaz siz bilan bog'lanadi.</p> : null}
      {a.status === 'accepted' ? <p className="ok" style={{ fontSize: 13.5, marginTop: 8 }}>Siz kursga qabul qilindingiz. Kurs «O'qiyotgan kurslarim» bo'limida.</p> : null}
      {a.status === 'rejected' && a.reply ? <p className="muted" style={{ fontSize: 13.5, marginTop: 8 }}>Markaz izohi: {a.reply}</p> : null}
      {err ? <div className="formmsg err">{err}</div> : null}
    </div>
  );
}

function PaymentsTab({ d, onChange }) {
  const list = [...d.enr].sort((a, b) => (a.status === 'active' ? 0 : 1) - (b.status === 'active' ? 0 : 1));
  if (!list.length) {
    return (
      <div className="card empty-state">
        <h2 className="h2">To'lovlar hozircha yo'q</h2>
        <p className="muted">Markaz arizangizni qabul qilib, sizni kursga qo'shgach, oylik to'lovlar shu yerda paydo bo'ladi.</p>
      </div>
    );
  }
  return (
    <>
      <p className="muted" style={{ marginBottom: 14 }}>
        Barcha markazlar uchun to'lov EduSearcher'ning yagona rekvizitlariga qilinadi. To'lab bo'lgach «To'lov qildim» ni bosing — to'lov tekshirilgach holat «To'langan» bo'ladi, birinchi to'lovdan keyin esa ID karta beriladi.
      </p>
      {list.map((e) => <EnrollPay key={e.id} e={e} pays={d.pays.filter((p) => p.enrollment_id === e.id)} methods={d.methods} onChange={onChange} />)}
    </>
  );
}

function EnrollPay({ e, pays, methods, onChange }) {
  const [open, setOpen] = useState('');
  const [pick, setPick] = useState(methods[0]?.id || 0);
  const sel = methods.find((x) => x.id === pick) || methods[0];
  const method = sel?.kind || '';
  const [note, setNote] = useState('');
  const [st, setSt] = useState({ busy: false, err: '' });
  const [copied, setCopied] = useState(false);
  const byMonth = {};
  for (const p of pays) if (p.status !== 'rejected' || !byMonth[p.period]) byMonth[p.period] = p;
  const endIso = e.ended_on ? String(e.ended_on).slice(0, 7) + '-01' : null;
  // Keyingi oy faqat joriy oy to'langan (yoki tekshirilayotgan) bo'lsa ko'rsatiladi
  const cur = byMonth[thisMonth()];
  const ahead = e.status === 'active' && cur && cur.status !== 'rejected' ? 1 : 0;
  const months = monthsFrom(e.started_on, ahead).filter((m) => !endIso || m <= endIso).slice(0, 12);

  async function report(period) {
    if (!sel) return setSt({ busy: false, err: "To'lov usullari hali sozlanmagan. Birozdan so'ng qayta urinib ko'ring." });
    setSt({ busy: true, err: '' });
    const { error } = await supabase.rpc('report_payment', { p_enrollment: e.id, p_period: period, p_method: method, p_note: note.trim() || null });
    if (error) return setSt({ busy: false, err: rpcMsg(error, "To'lov yuborilmadi. Qayta urinib ko'ring.") });
    setSt({ busy: false, err: '' }); setOpen(''); setNote('');
    onChange();
  }
  function copy(v) {
    try { navigator.clipboard.writeText(String(v).replace(/\s/g, '')); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { /* nusxalab bo'lmasa raqam ko'rinib turibdi */ }
  }

  return (
    <div className="card">
      <div className="row">
        <div>
          <Link href={`/centers/${e.center_id}`}><b style={{ fontSize: 17 }}>{e.centers?.name || 'Markaz'}</b></Link>
          <div className="muted" style={{ fontSize: 14 }}>{e.course_name}{e.group_name ? ` · ${e.group_name}` : ''} · {ENR_STATUS[e.status]}</div>
        </div>
        <span className="kmb">{e.monthly_fee ? `${fmtSum(e.monthly_fee)}/oy` : 'Summa belgilanmagan'}</span>
      </div>
      {!e.monthly_fee ? <p className="muted" style={{ fontSize: 13.5, marginTop: 8 }}>Oylik to'lov summasini markaz hali belgilamagan. Markazga murojaat qiling.</p> : null}
      <div style={{ marginTop: 10 }}>
        {months.map((m) => {
          const p = byMonth[m];
          const state = p && p.status !== 'rejected' ? p.status : 'none';
          return (
            <div key={m}>
              <div className="crow">
                <span><b>{fmtMonth(m)}</b>{p && p.status === 'rejected' ? <small className="muted"> · oldingi to'lov rad etilgan</small> : null}</span>
                {state === 'none'
                  ? (e.monthly_fee ? <button type="button" className="btn sm" onClick={() => { setOpen(open === m ? '' : m); setSt({ busy: false, err: '' }); }}>{open === m ? 'Yopish' : "To'lash"}</button> : <span className="pillst rejected">To'lanmagan</span>)
                  : <span className={'pillst ' + (state === 'pending' ? 'pending' : '')}>{PAY_STATUS[state]}{state === 'paid' ? ` · ${fmtSum(p.amount)}` : ''}</span>}
              </div>
              {open === m && state === 'none' ? (
                <div className="paybox">
                  <div className="row"><span className="muted">To'lov summasi</span><b style={{ fontSize: 18 }}>{fmtSum(e.monthly_fee)}</b></div>
                  {methods.length ? (
                    <>
                      <div className="payopts" role="radiogroup" aria-label="To'lov usuli">
                        {methods.map((x) => (
                          <button key={x.id} type="button" role="radio" aria-checked={sel?.id === x.id} className={'btn sm' + (sel?.id === x.id ? '' : ' ghost')} onClick={() => setPick(x.id)}>{x.title}</button>
                        ))}
                      </div>
                      {sel ? (
                        <div className="paycard">
                          {sel.kind === 'payme' || sel.kind === 'click' ? (
                            <a className="btn sm" href={sel.pay_url} {...ext}>{sel.kind === 'payme' ? "Payme'da to'lash" : "Click'da to'lash"}</a>
                          ) : sel.kind === 'card' ? (
                            <>
                              <span className="muted">Karta raqami ({sel.holder})</span>
                              <b>{String(sel.card_number).replace(/(\d{4})(?=\d)/g, '$1 ')}</b>
                              <button type="button" className="btn ghost sm" onClick={() => copy(sel.card_number)}>{copied ? 'Nusxalandi' : 'Nusxalash'}</button>
                            </>
                          ) : (
                            <>
                              <span className="muted">{sel.holder}{sel.bank_name ? ` · ${sel.bank_name}` : ''}</span>
                              <b>{sel.account_no}</b>
                              <span className="muted">MFO {sel.mfo}{sel.inn ? ` · STIR ${sel.inn}` : ''}</span>
                              <button type="button" className="btn ghost sm" onClick={() => copy(sel.account_no)}>{copied ? 'Nusxalandi' : 'Nusxalash'}</button>
                            </>
                          )}
                        </div>
                      ) : null}
                      {sel?.note ? <p className="muted" style={{ fontSize: 13.5 }}>{sel.note}</p> : null}
                      <p className="muted" style={{ fontSize: 13.5 }}>To'lov izohiga markaz nomi va ismingizni yozing.</p>
                      <label>Chek raqami yoki izoh<input value={note} onChange={(ev) => setNote(ev.target.value)} maxLength={300} placeholder="Masalan: chek №12345" /></label>
                    </>
                  ) : <p className="muted" style={{ fontSize: 13.5 }}>To'lov usullari hali sozlanmagan. Birozdan so'ng qayta kiring.</p>}
                  <button type="button" className="btn" disabled={st.busy || !sel} onClick={() => report(m)}>{st.busy ? 'Yuborilmoqda...' : "To'lov qildim"}</button>
                  {st.err ? <div className="formmsg err">{st.err}</div> : null}
                </div>
              ) : null}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function ProfileTab({ me }) {
  const [f, setF] = useState({ full_name: me.full_name || '', phone: me.phone || '+998 ' });
  const [pw, setPw] = useState({ a: '', b: '' });
  const [msg, setMsg] = useState({ ok: '', err: '' });
  const [pmsg, setPmsg] = useState({ ok: '', err: '' });
  const [busy, setBusy] = useState('');

  async function save(e) {
    e.preventDefault(); setBusy('p'); setMsg({ ok: '', err: '' });
    const { error } = await supabase.rpc('update_my_profile', { p_full_name: f.full_name, p_phone: f.phone });
    setBusy('');
    if (error) return setMsg({ ok: '', err: rpcMsg(error) });
    await refreshMe();
    setMsg({ ok: 'Saqlandi.', err: '' });
  }
  async function changePw(e) {
    e.preventDefault(); setPmsg({ ok: '', err: '' });
    if (pw.a.length < 6) return setPmsg({ ok: '', err: "Parol kamida 6 belgidan iborat bo'lsin." });
    if (pw.a !== pw.b) return setPmsg({ ok: '', err: 'Parollar bir xil emas.' });
    setBusy('w');
    const { error } = await supabase.auth.updateUser({ password: pw.a });
    setBusy('');
    if (error) return setPmsg({ ok: '', err: "Parol o'zgartirilmadi. Qayta urinib ko'ring." });
    setPw({ a: '', b: '' }); setPmsg({ ok: "Parol o'zgartirildi.", err: '' });
  }

  return (
    <div className="grid2">
      <form className="card stack" onSubmit={save} style={{ marginBottom: 0 }}>
        <b>Shaxsiy ma'lumotlar</b>
        <label>Login<input value={me.login || me.email || ''} disabled readOnly /></label>
        <label>Ism familiya<input value={f.full_name} onChange={(e) => setF({ ...f, full_name: e.target.value })} maxLength={80} /></label>
        <label>Telefon raqam<input value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} maxLength={20} inputMode="tel" /></label>
        <button className="btn sm" disabled={busy === 'p'}>Saqlash</button>
        {msg.ok ? <div className="formmsg ok">{msg.ok}</div> : null}
        {msg.err ? <div className="formmsg err">{msg.err}</div> : null}
      </form>
      <form className="card stack" onSubmit={changePw} style={{ marginBottom: 0 }}>
        <b>Parolni o'zgartirish</b>
        <label>Yangi parol<input type="password" value={pw.a} onChange={(e) => setPw({ ...pw, a: e.target.value })} maxLength={72} autoComplete="new-password" /></label>
        <label>Yangi parolni takrorlang<input type="password" value={pw.b} onChange={(e) => setPw({ ...pw, b: e.target.value })} maxLength={72} autoComplete="new-password" /></label>
        <button className="btn sm" disabled={busy === 'w'}>Parolni o'zgartirish</button>
        {pmsg.ok ? <div className="formmsg ok">{pmsg.ok}</div> : null}
        {pmsg.err ? <div className="formmsg err">{pmsg.err}</div> : null}
      </form>
      <div className="card stack" style={{ marginBottom: 0 }}>
        <b>Ko'rinish</b>
        <p className="muted">Rejim va rang mavzusi shu qurilmada saqlanadi.</p>
        <PalettePicker />
      </div>
      <div className="card stack" style={{ marginBottom: 0 }}>
        <b>Hisobni o'chirish</b>
        <p className="muted">Profil, arizalar va sharhlaringiz butunlay o'chiriladi.</p>
        <Link className="btn danger sm" href="/hisobni-ochirish">Hisobni o'chirish</Link>
      </div>
    </div>
  );
}

// Bepul sinov darsidan keyin: kursni sotib olish taklifi
function Offers({ onDone }) {
  const [list, setList] = useState([]);
  const [busy, setBusy] = useState(0);
  const [err, setErr] = useState('');
  const load = useCallback(() => { supabase.rpc('my_offers').then(({ data }) => setList(Array.isArray(data) ? data : [])); }, []);
  useEffect(() => { load(); }, [load]);
  if (!list.length) return null;
  async function buy(o) {
    if (!confirm(`${o.center} — ${o.course}. Oylik to'lov ${o.price ? fmtSum(o.price) : '—'}. Kursga yozilasizmi? Birinchi oylik to'lovdan keyin to'liq qabul qilinasiz.`)) return;
    setBusy(o.id); setErr('');
    const { error } = await supabase.rpc('buy_course', { p_application: o.id });
    setBusy(0);
    if (error) return setErr(rpcMsg(error, "Yozilib bo'lmadi. Qayta urinib ko'ring."));
    onDone();
  }
  async function later(o) {
    setBusy(o.id);
    await supabase.rpc('dismiss_offer', { p_application: o.id });
    setBusy(0); load();
  }
  return (
    <div className="stack" style={{ marginTop: 10 }}>
      {list.map((o) => (
        <div key={o.id} className="card stack" style={{ borderColor: 'var(--accent)' }}>
          <b style={{ fontSize: 17 }}>Sinov darsi qanday o'tdi?</b>
          <span className="muted">{o.center} · {o.course}{o.price ? ` · ${fmtSum(o.price)}/oy` : ''}{o.discount ? ` · birinchi oy −${o.discount}%` : ''}</span>
          <span className="muted">Yoqqan bo'lsa, kursni hoziroq davom ettiring: birinchi oylik to'lovdan keyin to'liq qabul qilinasiz va ID karta olasiz.</span>
          <div className="acts">
            <button type="button" className="btn sm" disabled={busy === o.id || !o.price} onClick={() => buy(o)}>Kursni sotib olish</button>
            <button type="button" className="btn ghost sm" disabled={busy === o.id} onClick={() => later(o)}>Hozircha yo'q</button>
          </div>
          {!o.price ? <span className="muted">Markaz kurs narxini hali kiritmagan — markaz bilan bog'laning.</span> : null}
        </div>
      ))}
      {err ? <div className="formmsg err" role="alert">{err}</div> : null}
    </div>
  );
}
