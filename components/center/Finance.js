'use client';
import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { rpcMsg, fmtSum } from '../../lib/auth';
import { dmy } from '../pro/util';

const MON = ['Yan', 'Fev', 'Mar', 'Apr', 'May', 'Iyun', 'Iyul', 'Avg', 'Sen', 'Okt', 'Noy', 'Dek'];
const ym = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;

// Moliya hisoboti: kutilgan va yig'ilgan pul, 6 oylik tushum, qarzdorlar, kurslar kesimida, oilaviy chegirmalar
export default function Finance({ centerId }) {
  const [month, setMonth] = useState(ym());
  const [d, setD] = useState(null);
  const [fam, setFam] = useState(null);
  const [def, setDef] = useState(10);
  const [msg, setMsg] = useState({ ok: '', err: '' });
  const load = useCallback(async () => {
    const [f, c, s] = await Promise.all([
      supabase.rpc('center_finance', { p_center: centerId, p_month: month + '-01' }),
      supabase.rpc('center_family_candidates', { p_center: centerId }),
      supabase.rpc('center_get_settings', { p_center: centerId })
    ]);
    if (f.error) setMsg({ ok: '', err: rpcMsg(f.error) }); else setD(f.data);
    setFam(c.data || []); if (s.data?.family_discount) setDef(s.data.family_discount);
  }, [centerId, month]);
  useEffect(() => { setD(null); load(); }, [load]);

  async function discount(x, pct) {
    const { error } = await supabase.rpc('center_set_discount', { p_enrollment: x.enrollment_id, p_pct: pct });
    if (error) return setMsg({ ok: '', err: rpcMsg(error) });
    setMsg({ ok: pct ? `${x.name}: ${pct}% chegirma qo'llandi, oylik to'lov yangilandi.` : `${x.name}: chegirma olib tashlandi.`, err: '' }); load();
  }

  if (!d) return <div className="card muted">{msg.err || 'Yuklanmoqda...'}</div>;
  const pct = d.expected ? Math.min(100, Math.round((d.collected / d.expected) * 100)) : 0;
  const max = Math.max(1, ...d.series.map((s) => s.collected));
  const debt = d.debtors.reduce((a, x) => a + (x.debt || 0), 0);
  return (
    <>
      <label className="cx-month">Oy<input type="month" value={month} max={ym()} onChange={(e) => e.target.value && setMonth(e.target.value)} /></label>
      {msg.ok ? <div className="formmsg ok">{msg.ok}</div> : null}
      {msg.err ? <div className="formmsg err">{msg.err}</div> : null}
      <div className="cx-kpis money">
        <div className="cx-kpi"><span className="k">Yig'ildi</span><b>{fmtSum(d.collected)}</b><small>{pct}% · kutilgan {fmtSum(d.expected)}</small></div>
        <div className="cx-kpi"><span className="k">Tasdiq kutmoqda</span><b>{fmtSum(d.pending)}</b><small>o'quvchilar to'ladim degan</small></div>
        <div className={'cx-kpi' + (debt ? ' warn' : '')}><span className="k">Qarzdorlik</span><b>{fmtSum(debt)}</b><small>{d.debtors.length} nafar o'quvchi</small></div>
        <div className="cx-kpi"><span className="k">Faol o'quvchilar</span><b>{d.active}</b><small>{d.discounts ? `chegirmalar: ${fmtSum(d.discounts)}` : 'oylik to\'lov bilan'}</small></div>
      </div>

      <div className="cx-cols">
        <section className="card cx-panel">
          <div className="cx-ph"><h3>6 oylik tushum</h3></div>
          <div className="cx-chart" role="img" aria-label="Oxirgi 6 oy tushumi">
            {d.series.map((s) => {
              const m = Number(String(s.month).slice(5, 7)) - 1;
              return (
                <div key={s.month} className="cx-cbar" title={`${MON[m]}: ${fmtSum(s.collected)}`}>
                  <span className="v">{s.collected ? (s.collected / 1e6).toFixed(1) + ' mln' : '0'}</span>
                  <i style={{ height: `${Math.max(2, (s.collected / max) * 100)}%` }} />
                  <span className="m">{MON[m]}</span>
                </div>
              );
            })}
          </div>
        </section>
        <section className="card cx-panel">
          <div className="cx-ph"><h3>Kurslar kesimida</h3></div>
          {d.by_course.length ? (
            <ul className="cx-bycourse">
              {d.by_course.map((c) => {
                const p = c.expected ? Math.round((c.collected / c.expected) * 100) : 0;
                return (
                  <li key={c.course}>
                    <div><b>{c.course}</b><span className="muted">{c.students} o'quvchi · {fmtSum(c.collected)} / {fmtSum(c.expected)}</span></div>
                    <div className="cx-bar"><i style={{ width: Math.min(100, p) + '%' }} /></div>
                  </li>
                );
              })}
            </ul>
          ) : <p className="muted">Faol o'quvchi yo'q.</p>}
        </section>
      </div>

      <section className="card cx-panel">
        <div className="cx-ph"><h3>Qarzdorlar</h3></div>
        {!d.debtors.length ? <p className="muted">Qarzdor yo'q — hammasi vaqtida to'lagan.</p> : (
          <div className="cx-tablewrap">
            <table className="cx-table">
              <thead><tr><th>O'quvchi</th><th>Kurs</th><th>Qarz</th><th>Holat</th><th /></tr></thead>
              <tbody>
                {d.debtors.map((x) => (
                  <tr key={x.enrollment_id}>
                    <td><b>{x.name}</b></td>
                    <td>{x.course}{x.group ? ` · ${x.group}` : ''}</td>
                    <td><b>{fmtSum(x.debt)}</b></td>
                    <td><span className={'cx-pill ' + (x.state === 'debt' ? 'bad' : 'warn')}>{x.state === 'debt' ? `${x.overdue} kun kechikdi` : 'Imtiyoz kunlari'}</span><small className="muted"> · muddat {dmy(x.due_on)}</small></td>
                    <td>{x.phone ? <a className="btn sm ghost" href={`tel:${String(x.phone).replace(/[^\d+]/g, '')}`}>Qo'ng'iroq</a> : null}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="card cx-panel">
        <div className="cx-ph"><h3>Oilaviy chegirma</h3></div>
        <p className="muted">Bir oiladan (ota-onasi bitta) markazingizda bir nechta farzand o'qisa, ular shu yerda chiqadi. Chegirma qo'llansa, oylik to'lov o'zi kamayadi va o'quvchiga xabar boradi.</p>
        {fam === null ? <p className="muted">Yuklanmoqda...</p> : !fam.length ? <p className="muted">Hozircha aka-uka / opa-singil o'quvchilar yo'q.</p> : (
          <ul className="cx-fam">
            {fam.map((x) => (
              <li key={x.enrollment_id}>
                <div><b>{x.name}</b><span className="muted">{x.course}{x.group ? ` · ${x.group}` : ''} · birga o'qiydi: {(x.siblings || []).join(', ')}</span>
                  <span>{x.discount ? <>{fmtSum(x.base_fee)} → <b>{fmtSum(x.fee)}</b> ({x.discount}%)</> : fmtSum(x.fee || 0)}</span></div>
                <div className="row">
                  {x.discount ? <button type="button" className="btn sm ghost" onClick={() => discount(x, 0)}>Olib tashlash</button> : <button type="button" className="btn sm" onClick={() => discount(x, def)}>{def}% chegirma</button>}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
