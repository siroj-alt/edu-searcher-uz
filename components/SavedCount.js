'use client';
import { useEffect, useState } from 'react';
import { getSaved, onSavedChange } from '../lib/saved';

// Saqlangan markazlar soni (0 bo'lsa ko'rinmaydi)
export default function SavedCount() {
  const [n, setN] = useState(0);
  useEffect(() => {
    setN(getSaved().length);
    return onSavedChange((l) => setN(l.length));
  }, []);
  return n > 0 ? <span className="cnt">{n}</span> : null;
}
