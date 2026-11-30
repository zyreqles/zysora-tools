import { useMemo, useState } from 'react';
import { useData } from '../lib/data';
import { CLASSES, ELEMENTS } from '../lib/assets';
import { useCollection } from '../lib/collection';
import { ChipGroup, ElementBadge, Loading, PageHead, TrekkerCard } from '../components/ui';

export default function Trekkers() {
  const { data, error } = useData('trekkers');
  const col = useCollection();
  const [q, setQ] = useState('');
  const [el, setEl] = useState('');
  const [cls, setCls] = useState('');
  const [star, setStar] = useState('');
  const [style, setStyle] = useState('');
  const [sort, setSort] = useState<'new' | 'name' | 'star'>('new');

  const styles = useMemo(() => [...new Set((data?.trekkers || []).map((t) => t.style).filter(Boolean))].sort(), [data]);
  const list = useMemo(() => {
    const l = (data?.trekkers || []).filter(
      (t) =>
        (!q || t.name.toLowerCase().includes(q.toLowerCase()) || t.tag.some((x) => x.toLowerCase().includes(q.toLowerCase()))) &&
        (!el || t.element === el) &&
        (!cls || t.class === cls) &&
        (!star || String(t.star) === star) &&
        (!style || t.style === style),
    );
    if (sort === 'name') l.sort((a, b) => a.name.localeCompare(b.name));
    if (sort === 'star') l.sort((a, b) => b.star - a.star || b.id - a.id);
    return l;
  }, [data, q, el, cls, star, style, sort]);

  if (!data) return <Loading error={error} />;
  return (
    <>
      <PageHead eyebrow="Library" title="Trekkers">
        Browse every trekker by element, role and style. Open one for skills, potentials, talents, stats, gifts and upgrade costs.
      </PageHead>
      <div className="filters">
        <input className="input" placeholder="Search name or tag…" value={q} onChange={(e) => setQ(e.target.value)} style={{ width: 220 }} />
        <span className="sep" />
        <ChipGroup options={ELEMENTS} value={el as any} onChange={setEl} render={(e) => <><ElementBadge element={e} size={16} />{e}</>} />
      </div>
      <div className="filters">
        <ChipGroup options={CLASSES} value={cls as any} onChange={setCls} allLabel="All roles" />
        <span className="sep" />
        <ChipGroup options={['5', '4'] as const} value={star as any} onChange={setStar} render={(s) => `${s}★`} allLabel="All rarities" />
        <span className="sep" />
        <select className="input" value={style} onChange={(e) => setStyle(e.target.value)} aria-label="Style">
          <option value="">All styles</option>
          {styles.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
        <select className="input" value={sort} onChange={(e) => setSort(e.target.value as any)} aria-label="Sort">
          <option value="new">Newest first</option>
          <option value="name">Name</option>
          <option value="star">Rarity</option>
        </select>
        <span className="faint small">{list.length} shown</span>
      </div>
      <div className="grid cards">
        {list.map((t) => (
          <TrekkerCard key={t.id} t={t} owned={col.trekkers[t.id] ? true : undefined} />
        ))}
      </div>
      {!list.length && <div className="empty">No trekkers match these filters.</div>}
    </>
  );
}
