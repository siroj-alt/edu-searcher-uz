import Link from 'next/link';
import { Icon } from '../lib/icons';
import { colorFor, initials } from '../lib/cats';
import { slugsOf, catNamesOf } from '../lib/points';

export default function CenterCard({ c, i = 0 }) {
  const s = slugsOf(c);
  const names = catNamesOf(c);
  return (
    <Link href={`/centers/${c.id}`} className="ccard" style={{ '--i': i % 9 }}>
      <div className="rh">
        <div className="av" style={{ background: colorFor(s[0]) }}>{initials(c.name)}</div>
        <div className="rn"><b>{c.name}</b><small><Icon name="pin" />{c.branches.length} ta filial</small></div>
        {Number(c.rating) > 0 && <span className="st"><Icon name="star" />{Number(c.rating).toFixed(1)}</span>}
      </div>
      <div className="rinfo">{names.slice(0, 4).map((n) => <span className="bd" key={n}>{n}</span>)}</div>
      <span className="more">Batafsil <Icon name="arrow" /></span>
    </Link>
  );
}
