'use client';

import { useEffect } from 'react';

// Sahifa yuklanmasa (masalan, baza vaqtincha javob bermasa) oq ekran o'rniga shu ko'rinadi.
export default function Error({ error, reset }) {
  useEffect(() => { console.error('page error', error?.digest || error?.message || error); }, [error]);
  return (
    <main style={{ minHeight: '60vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 16, padding: 24, textAlign: 'center' }}>
      <h1 style={{ fontSize: 22, margin: 0 }}>Sahifa hozir yuklanmadi</h1>
      <p style={{ margin: 0, opacity: 0.75, maxWidth: 420 }}>Ma'lumotlar bazasi vaqtincha javob bermadi. Bir necha soniyadan keyin qayta urinib ko'ring.</p>
      <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', justifyContent: 'center' }}>
        <button type="button" onClick={() => reset()} style={{ padding: '10px 20px', borderRadius: 12, border: 'none', background: '#16a34a', color: '#fff', fontSize: 15, cursor: 'pointer' }}>Qayta urinish</button>
        <a href="/" style={{ padding: '10px 20px', borderRadius: 12, border: '1px solid currentColor', fontSize: 15, textDecoration: 'none', color: 'inherit' }}>Bosh sahifa</a>
      </div>
    </main>
  );
}
