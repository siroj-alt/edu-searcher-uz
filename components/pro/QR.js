'use client';
import { useMemo } from 'react';
import { qrMatrix, qrPath } from '../../lib/qr';

// QR kod SVG (o'zimizning generator)
export default function QR({ value, size = 200, color = '#0E2A22', bg = '#FFFFFF', quiet = 2, label = 'QR kod' }) {
  const m = useMemo(() => { try { return qrMatrix(value); } catch { return null; } }, [value]);
  if (!m) return null;
  const n = m.size + quiet * 2;
  return (
    <svg width={size} height={size} viewBox={`${-quiet} ${-quiet} ${n} ${n}`} role="img" aria-label={label} shapeRendering="crispEdges">
      <rect x={-quiet} y={-quiet} width={n} height={n} fill={bg} />
      <path d={qrPath(m.rows)} fill={color} />
    </svg>
  );
}
