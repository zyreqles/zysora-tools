import { useMemo, useState } from 'react';
import { useData } from '../lib/data';
import { ELEMENTS } from '../lib/assets';
import { useCollection } from '../lib/collection';
import { ChipGroup, DiscCard, ElementBadge, Loading, PageHead } from '../components/ui';

export default function Discs() {
  const { data, error } = useData('discs');
  const col = useCollection();
  const [q, setQ] = useState('');
  const [el, setEl] = useState('');
  const [star, setStar] = useState('');
  const [tag, setTag] = useState('');
  const [note, setNote] = useState('');
  const [f2p, setF2p] = useState(false);

  const tags = useMemo(() => [...new Set((data?.discs || []).flatMap((d) => d.tag))].sort(), [data]);
  const notes = useMemo(() => [...new Set((data?.discs || []).flatMap((d) => Object.keys(d.supportNote.at(-1) || {})))].sort(), [data]);
  const list = useMemo(
    () =>
      (data?.discs || []).filter(
        (d) =>
          (!q || d.name.toLowerCase().includes(q.toLowerCase()) || d.char.some((c) => c.toLowerCase().includes(q.toLowerCase()))) &&
          (!el || d.element === el) &&
          (!star || String(d.star) === star) &&
          (!tag || d.tag.includes(tag)) &&
          (!note || (d.supportNote.at(-1) || {})[note]) &&
          (!f2p || d.source.includes('f2p')),
      ),
    [data, q, el, star, tag, note, f2p],
  );

  if (!data) return <Loading error={error} />;
  return (
    <>
      <PageHead eyebrow="Library" title="Discs">
        Filter discs by element, tag or the Musical Notes they supply, then open one to see its Melody (main) and Harmony skills.
      </PageHead>
      <div className="filters">
        <input className="input" placeholder="Search disc or trekker…" value={q} onChange={(e) => setQ(e.target.value)} style={{ width: 220 }} />
        <span className="sep" />
        <ChipGroup options={[...ELEMENTS, 'None'] as const} value={el as any} onChange={setEl} render={(e) => <><ElementBadge element={e} size={16} />{e}</>} />
      </div>
      <div className="filters">
        <ChipGroup options={['5', '4', '3'] as const} value={star as any} onChange={setStar} render={(s) => `${s}★`} allLabel="All rarities" />
        <span className="sep" />
        <select className="input" value={tag} onChange={(e) => setTag(e.target.value)} aria-label="Tag">
          <option value="">All tags</option>
          {tags.map((t) => <option key={t}>{t}</option>)}
        </select>
        <select className="input" value={note} onChange={(e) => setNote(e.target.value)} aria-label="Musical note">
          <option value="">Any musical note</option>
          {notes.map((n) => <option key={n}>{n}</option>)}
        </select>
        <button className={`chip ${f2p ? 'on' : ''}`} onClick={() => setF2p((x) => !x)}>Free-to-play only</button>
        <span className="faint small">{list.length} shown</span>
      </div>
      <div className="grid cards">
        {list.map((d) => <DiscCard key={d.id} d={d} owned={col.discs[d.id] ? true : undefined} />)}
      </div>
      {!list.length && <div className="empty">No discs match these filters.</div>}
    </>
  );
}
