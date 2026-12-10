'use client';
export default function PrintButton() {
  return <button type="button" className="btn sm ghost" onClick={() => window.print()}>Chop etish yoki PDF saqlash</button>;
}
