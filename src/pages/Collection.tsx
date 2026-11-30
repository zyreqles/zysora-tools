import { useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useData } from '../lib/data';
import { CLASSES, ELEMENTS } from '../lib/assets';
import { collection, useCollection } from '../lib/collection';
import { ChipGroup, DiscCard, ElementBadge, Loading, PageHead, Tabs, toast, TrekkerCard } from '../components/ui';
import { I } from '../components/icons';

export default function Collection() {
  const { data, error } = useData('trekkers', 'discs');
  const col = useCollection();
  const [tab, setTab] = useState<'trekkers' | 'discs'>('trekkers');
  const [q, setQ] = useState('');
  const [el, setEl] = useState('');
  const [cls, setCls] = useState('');
  const [star, setStar] = useState('');
  const [show, setShow] = useState<'all' | 'owned' | 'missing'>('all');
  const fileRef = useRef<HTMLInputElement>(null);

  const trekkers = useMemo(
    () =>
      (data?.trekkers || []).filter(
        (t) =>
          (!q || t.name.toLowerCase().includes(q.toLowerCase())) &&
          (!el || t.element === el) &&
          (!cls || t.class === cls) &&
          (!star || String(t.star) === star) &&
          (show === 'all' || (show === 'owned') === !!col.trekkers[t.id]),
      ),
    [data, q, el, cls, star, show, col],
  );
  const discs = useMemo(
    () =>
      (data?.discs || []).filter(
        (d) =>
          (!q || d.name.toLowerCase().includes(q.toLowerCase())) &&
          (!el || d.element === el) &&
          (!star || String(d.star) === star) &&
          (show === 'all' || (show === 'owned') === !!col.discs[d.id]),
      ),
    [data, q, el, star, show, col],
  );

  if (!data) return <Loading error={error} />;
  const ownedT = data.trekkers.filter((t) => col.trekkers[t.id]).length;
  const ownedD = data.discs.filter((d) => col.discs[d.id]).length;
  const shown = tab === 'trekkers' ? trekkers : discs;

  const download = () => {
    const blob = new Blob([collection.export()], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `stella-collection-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  };
  const upload = async (f?: File) => {
    if (!f) return;
    try {
      const r = collection.import(await f.text());
      toast(`Imported ${r.trekkers} trekkers and ${r.discs} discs`);
    } catch {
      toast("That file isn't a collection export");
    }
  };

  return (
    <>
      <PageHead
        eyebrow="My account"
        title="My Collection"
        actions={
          <>
            <button className="btn" onClick={download}><I.download width={16} /> Export</button>
            <button className="btn" onClick={() => fileRef.current?.click()}><I.upload width={16} /> Import</button>
            <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={(e) => { upload(e.target.files?.[0]); e.target.value = ''; }} />
            <Link className="btn primary" to="/builder"><I.wand width={16} /> Team Builder</Link>
          </>
        }
      >
        Click a card to mark it owned. Your collection is saved in this browser; use Export and Import to move it to another device. The Team Builder uses it
        to recommend teams from what you own.
      </PageHead>

      <div className="grid three" style={{ marginBottom: 18 }}>
        <Progress label="Trekkers" have={ownedT} total={data.trekkers.length} />
        <Progress label="Discs" have={ownedD} total={data.discs.length} />
        <div className="panel">
          <div className="eyebrow">By element</div>
          <div className="row" style={{ gap: 12 }}>
            {ELEMENTS.map((e) => {
              const tot = data.trekkers.filter((t) => t.element === e).length;
              const own = data.trekkers.filter((t) => t.element === e && col.trekkers[t.id]).length;
              return <span key={e} className="row small" style={{ gap: 4 }}><ElementBadge element={e} size={18} /> {own}/{tot}</span>;
            })}
          </div>
        </div>
      </div>

      <Tabs value={tab} onChange={setTab} tabs={[{ id: 'trekkers', label: `Trekkers (${ownedT})` }, { id: 'discs', label: `Discs (${ownedD})` }]} />
      <div className="filters">
        <input className="input" placeholder="Search…" value={q} onChange={(e) => setQ(e.target.value)} style={{ width: 200 }} />
        <span className="sep" />
        <ChipGroup options={tab === 'trekkers' ? ELEMENTS : ([...ELEMENTS, 'None'] as const)} value={el as any} onChange={setEl} render={(e) => <><ElementBadge element={e} size={16} />{e}</>} />
      </div>
      <div className="filters">
        {tab === 'trekkers' && (
          <>
            <ChipGroup options={CLASSES} value={cls as any} onChange={setCls} allLabel="All roles" />
            <span className="sep" />
          </>
        )}
        <ChipGroup options={(tab === 'trekkers' ? ['5', '4'] : ['5', '4', '3']) as readonly string[]} value={star} onChange={setStar} render={(s) => `${s}★`} allLabel="All rarities" />
        <span className="sep" />
        {(['all', 'owned', 'missing'] as const).map((s) => (
          <button key={s} className={`chip ${show === s ? 'on' : ''}`} onClick={() => setShow(s)}>{s === 'all' ? 'Show all' : s === 'owned' ? 'Owned' : 'Missing'}</button>
        ))}
        <span className="sep" />
        <button className="btn sm" onClick={() => collection.setMany(tab, shown.map((x) => x.id), true)}>Mark {shown.length} shown as owned</button>
        <button className="btn sm ghost" onClick={() => collection.setMany(tab, shown.map((x) => x.id), false)}>Unmark shown</button>
      </div>

      <div className="grid cards-sm">
        {tab === 'trekkers'
          ? trekkers.map((t) => <TrekkerCard key={t.id} t={t} owned={!!col.trekkers[t.id]} onClick={() => collection.toggle('trekkers', t.id)} />)
          : discs.map((d) => <DiscCard key={d.id} d={d} owned={!!col.discs[d.id]} onClick={() => collection.toggle('discs', d.id)} />)}
      </div>
      {!shown.length && <div className="empty">Nothing here with these filters.</div>}
      <div className="row mt">
        <button
          className="btn ghost sm"
          onClick={() => {
            if (confirm('Clear your whole collection? This cannot be undone unless you exported it.')) collection.clear();
          }}
        >
          Clear collection
        </button>
        {col.updated && <span className="tiny faint">Last changed {new Date(col.updated).toLocaleString()}</span>}
      </div>
    </>
  );
}

function Progress({ label, have, total }: { label: string; have: number; total: number }) {
  return (
    <div className="panel">
      <div className="eyebrow">{label}</div>
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <span className="timer">{have}<span className="faint" style={{ fontSize: '1rem' }}> / {total}</span></span>
        <span className="faint">{total ? Math.round((have / total) * 100) : 0}%</span>
      </div>
      <div className="bar mt" style={{ marginTop: 8 }}><i style={{ width: `${total ? (have / total) * 100 : 0}%` }} /></div>
    </div>
  );
}
