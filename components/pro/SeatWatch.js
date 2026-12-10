'use client';
import { useState } from 'react';
import Link from 'next/link';
import { supabase } from '../../lib/supabase';
import { useMe, rpcMsg } from '../../lib/auth';

// Kurs qatorida: bo'sh joylar soni yoki "joy ochilsa xabar berish"
export default function SeatWatch({ courseId, seats }) {
  const me = useMe();
  const [on, setOn] = useState(false);
  const [err, setErr] = useState('');
  if (seats > 0) return <small className="seatw ok">{seats} ta bo'sh joy bor</small>;
  async function toggle() {
    const { error } = await supabase.rpc('watch_course', { p_course: courseId, p_on: !on });
    if (error) return setErr(rpcMsg(error));
    setOn(!on); setErr('');
  }
  if (me === null) return <small className="seatw">Joy yo'q · <Link href="/kirish">kirib, kutish ro'yxatiga yoziling</Link></small>;
  return (
    <small className="seatw">
      Joy yo'q · <button type="button" className="lnk" onClick={toggle} aria-pressed={on}>{on ? "Kutish ro'yxatidasiz (bekor qilish)" : 'Joy ochilsa xabar berish'}</button>
      {err ? <span className="bad"> {err}</span> : null}
    </small>
  );
}
