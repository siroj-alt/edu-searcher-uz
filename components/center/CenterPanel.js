'use client';
import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from '../../lib/supabase';
import { useMe, signOut } from '../../lib/auth';
import Overview from './Overview';
import Students from './Students';
import Payments from './Payments';
import CenterInfo from './CenterInfo';
import Diary from './Diary';
import AppFeatures from './AppFeatures';
import Applications from '../shared/Applications';
import Today from './Today';
import Crm from './Crm';
import Schedule from './Schedule';
import Finance from './Finance';
import Certificates from './Certificates';
import Staff from './Staff';
import Settings from './Settings';
import Scanner from '../pro/Scanner';
import HomeworkReview from '../pro/HomeworkReview';
import { Ico, IC } from '../pro/util';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const FIELDS = 'id,name,description,refund_policy,contract_status,contract_end,contacts_visible,owner_id,logo_url,cover_url,is_hidden,is_verified,docs_verified,is_sponsored';
const initials = (n) => String(n || '').split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase() || 'M';
const Ic = ({ d }) => <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>;
const ICONS = {
  umumiy: 'M4 20V10M10 20V4M16 20v-7M22 20H2',
  arizalar: 'M4 13l2.5-7h11L20 13M4 13v6h16v-6M4 13h4.5l1 2h5l1-2H20',
  oquvchilar: 'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21a7 7 0 0 1 14 0M17 4.5a3.5 3.5 0 0 1 0 6.5M22 21a6 6 0 0 0-4-5.6',
  tolovlar: 'M3 7h18v12H3zM3 11h18M16 15h2',
  malumot: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.6 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.6-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z',
  eye: 'M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
  out: 'M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3M10 17l5-5-5-5M15 12H4'
};

// O'quv markazining alohida boshqaruv paneli
export default function CenterPanel({ centerParam = '' }) {
  const me = useMe();
  const [centers, setCenters] = useState(null);
  const [cid, setCid] = useState('');
  const [tab, setTab] = useState('bugun');
  const [appView, setAppView] = useState('oqim');
  const [menu, setMenu] = useState(false);
  const [ov, setOv] = useState(null);
  const [days, setDays] = useState(30);

  const loadCenters = useCallback(async () => {
    if (!me) return;
    let q = supabase.from('centers').select(FIELDS);
    q = me.role === 'admin' && UUID_RE.test(centerParam) ? q.eq('id', centerParam) : q.eq('owner_id', me.id);
    const { data } = await q.order('name').limit(50);
    setCenters(data || []);
    setCid((cur) => ((data || []).some((c) => c.id === cur) ? cur : (data || [])[0]?.id || ''));
  }, [me, centerParam]);
  useEffect(() => { loadCenters(); }, [loadCenters]);

  const loadOv = useCallback(async () => {
    if (!cid) return;
    const { data, error } = await supabase.rpc('center_overview', { p_center: cid, p_days: days });
    setOv(error ? { error: true, applications: {}, events: {}, daily: [], days } : data);
  }, [cid, days]);
  useEffect(() => { setOv(null); loadOv(); }, [loadOv]);

  if (me === undefined || (me && centers === null)) return <div className="wrap page"><div className="card muted">Yuklanmoqda...</div></div>;
  if (!me) {
    return (
      <div className="wrap page">
        <div className="card empty-state">
          <h1 className="h2">O'quv markazi kabineti</h1>
          <p className="muted">Markazingiz paneliga ro'yxatdan o'tishda yaratgan login va parolingiz bilan kiring.</p>
          <p className="row-btns" style={{ marginTop: 14 }}><Link className="btn" href="/kirish?next=/markaz-kabineti">Kirish</Link><Link className="btn ghost" href="/markaz-royxat">Markazni ro'yxatdan o'tkazish</Link></p>
        </div>
      </div>
    );
  }
  const center = centers.find((c) => c.id === cid);
  if (!center) {
    return (
      <div className="wrap page">
        <div className="card empty-state">
          <h1 className="h2">Bu hisobga o'quv markazi biriktirilmagan</h1>
          <p className="muted">Markazingizni STIR (INN) bilan ro'yxatdan o'tkazing yoki saytdagi mavjud markazni hisobingizga biriktiring. So'rov yuborgan bo'lsangiz, holatini ro'yxatdan o'tish sahifasida ko'rasiz.</p>
          <p className="row-btns" style={{ marginTop: 14 }}><Link className="btn" href="/markaz-royxat">Markazni ro'yxatdan o'tkazish</Link><Link className="btn ghost" href="/kabinet">Shaxsiy kabinet</Link></p>
        </div>
      </div>
    );
  }

  const expired = center.contract_status === 'expired' || (center.contract_end && new Date(center.contract_end + 'T23:59:59') < new Date());
  const nNew = ov?.applications?.new || 0, nPay = ov?.payments_pending || 0;
  const GROUPS = [
    ['Asosiy', [['bugun', 'Bugun', IC.today], ['arizalar', 'Arizalar', IC.crm, nNew], ['oquvchilar', "O'quvchilar", IC.people], ['statistika', 'Statistika', IC.chart]]],
    ["O'quv jarayoni", [['jadval', 'Dars jadvali', IC.calendar], ['kundalik', 'Kundalik', IC.diary], ['vazifalar', 'Uy vazifalari', IC.book], ['sertifikat', 'Sertifikatlar', IC.cert]]],
    ['Kirish va pul', [['kirish', 'Kirish nazorati', IC.scan], ['tolovlar', "To'lovlar", IC.wallet, nPay], ['moliya', 'Moliya', IC.chart]]],
    ['Markaz', [['xodimlar', 'Xodimlar', IC.staff], ['ilova', 'Ilova uchun', IC.app], ['sozlamalar', 'Sozlamalar', IC.gear], ['malumot', "Ma'lumotlar", IC.info]]]
  ];
  const ALL = GROUPS.flatMap((g) => g[1]);
  const cur = ALL.find((x) => x[0] === tab) || ALL[0];
  const go = (k) => { setTab(k); setMenu(false); try { window.scrollTo({ top: 0, behavior: 'smooth' }); } catch {} };
  const status = center.is_hidden ? ['off', 'Saytda yashirilgan'] : center.is_verified ? ['ok', "Saytda ko'rinadi · Tasdiqlangan"] : ['ok', "Saytda ko'rinadi"];
  return (
    <div className="wrap page cx">
      <header className="cab-top">
        <div className="cab-id">
          {center.logo_url ? <img className="cab-av" src={center.logo_url} alt="" /> : <span className="cab-av ph" aria-hidden="true">{initials(center.name)}</span>}
          <div className="cab-nm">
            <small>O'quv markazi kabineti</small>
            {centers.length > 1 ? (
              <select className="cpick" value={cid} onChange={(e) => { setCid(e.target.value); setTab('bugun'); }} aria-label="Markazni tanlang">
                {centers.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            ) : <h1>{center.name}</h1>}
            <span className={'cab-st ' + status[0]}><i aria-hidden="true" />{status[1]}</span>
          </div>
        </div>
        <div className="cab-acts">
          <Link className="cab-act" href={`/centers/${center.id}`} target="_blank"><Ic d={ICONS.eye} /><span>Saytda ko'rish</span></Link>
          <button type="button" className="cab-act" onClick={() => signOut()}><Ic d={ICONS.out} /><span>Chiqish</span></button>
        </div>
      </header>
      {expired ? <p className="formmsg err" style={{ marginBottom: 14 }}>Shartnoma muddati tugagan: tahrirlash va arizalar bilan ishlash vaqtincha yopiq. Sayt ma'muriyatiga murojaat qiling.</p> : null}

      <div className="cx-shell">
        <button type="button" className="cx-menubtn" aria-expanded={menu} aria-controls="cx-side" onClick={() => setMenu((v) => !v)}>
          <Ico d={cur[2]} /><span>{cur[1]}</span><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>
        </button>
        <nav id="cx-side" className={'cx-side' + (menu ? ' open' : '')} aria-label="Kabinet bo'limlari">
          {GROUPS.map(([g, items]) => (
            <div key={g} className="cx-grp">
              <span className="cx-grp-t">{g}</span>
              {items.map(([k, v, ic, n]) => (
                <button key={k} type="button" className={'cx-nav' + (tab === k ? ' on' : '')} aria-current={tab === k ? 'page' : undefined} onClick={() => go(k)}>
                  <Ico d={ic} /><span>{v}</span>{n ? <em>{n > 99 ? '99+' : n}</em> : null}
                </button>
              ))}
            </div>
          ))}
        </nav>
        <main className="cx-main">
          {tab !== 'bugun' ? <h2 className="cx-h">{cur[1]}</h2> : null}
          {tab === 'bugun' ? <Today center={center} ov={ov} onTab={go} /> : null}
          {tab === 'statistika' ? <Overview ov={ov} days={days} onDays={setDays} onTab={go} /> : null}
          {tab === 'arizalar' ? (
            <>
              <div className="tabs">
                <button type="button" className={'tab' + (appView === 'oqim' ? ' on' : '')} onClick={() => setAppView('oqim')}>Oqim (bosqichlar)</button>
                <button type="button" className={'tab' + (appView === 'royxat' ? ' on' : '')} onClick={() => setAppView('royxat')}>Ro'yxat va qabul qilish</button>
              </div>
              {appView === 'oqim' ? <Crm centerId={center.id} onAccept={() => setAppView('royxat')} onChange={loadOv} /> : <Applications centerId={center.id} onChange={loadOv} />}
            </>
          ) : null}
          {tab === 'oquvchilar' ? <Students centerId={center.id} onChange={loadOv} /> : null}
          {tab === 'jadval' ? <Schedule centerId={center.id} /> : null}
          {tab === 'kundalik' ? <Diary centerId={center.id} /> : null}
          {tab === 'vazifalar' ? <HomeworkReview centerId={center.id} /> : null}
          {tab === 'sertifikat' ? <Certificates centerId={center.id} /> : null}
          {tab === 'kirish' ? <Scanner centerId={center.id} /> : null}
          {tab === 'tolovlar' ? <Payments centerId={center.id} onChange={loadOv} /> : null}
          {tab === 'moliya' ? <Finance centerId={center.id} /> : null}
          {tab === 'xodimlar' ? <Staff centerId={center.id} /> : null}
          {tab === 'ilova' ? <AppFeatures center={center} onChange={loadCenters} /> : null}
          {tab === 'sozlamalar' ? <Settings centerId={center.id} /> : null}
          {tab === 'malumot' ? <CenterInfo center={center} onChange={loadCenters} /> : null}
        </main>
      </div>
    </div>
  );
}
