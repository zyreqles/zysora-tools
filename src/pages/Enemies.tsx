import { useMemo, useState } from 'react';
import { useData } from '../lib/data';
import { ELEMENTS, enemyImg } from '../lib/assets';
import { fmtNum } from '../lib/format';
import { ChipGroup, ElementBadge, Img, Loading, PageHead } from '../components/ui';
import { WeakResist } from './Combat';

export default function Enemies() {
  const { data, error } = useData('enemies');
  const [q, setQ] = useState('');
  const [weak, setWeak] = useState('');
  const [mode, setMode] = useState('');
  const [type, setType] = useState('');
  const modes = useMemo(() => [...new Set((data?.enemies || []).flatMap((e) => e.foundIn))].sort(), [data]);
  const types = useMemo(() => [...new Set((data?.enemies || []).map((e) => e.type).filter(Boolean) as string[])].sort(), [data]);
  const list = useMemo(
    () =>
      (data?.enemies || []).filter(
        (e) =>
          (!q || e.name.toLowerCase().includes(q.toLowerCase())) &&
          (!weak || e.weakTo.includes(weak)) &&
          (!mode || e.foundIn.includes(mode)) &&
          (!type || e.type === type),
      ),
    [data, q, weak, mode, type],
  );
  if (!data) return <Loading error={error} />;
  return (
    <>
      <PageHead eyebrow="Library" title="Enemies">
        Every enemy found in Monolith, raids, Boss Blitz and other modes, with weaknesses and resistances. Filter by weakness to plan an element.
      </PageHead>
      <div className="filters">
        <input className="input" placeholder="Search enemies…" value={q} onChange={(e) => setQ(e.target.value)} style={{ width: 220 }} />
        <span className="sep" />
        <ChipGroup options={ELEMENTS} value={weak as any} onChange={setWeak} allLabel="Any weakness" render={(e) => <><ElementBadge element={e} size={16} />{e}</>} />
      </div>
      <div className="filters">
        <select className="input" value={mode} onChange={(e) => setMode(e.target.value)} aria-label="Mode">
          <option value="">All modes</option>
          {modes.map((m) => <option key={m}>{m}</option>)}
        </select>
        <select className="input" value={type} onChange={(e) => setType(e.target.value)} aria-label="Type">
          <option value="">All types</option>
          {types.map((m) => <option key={m}>{m}</option>)}
        </select>
        <span className="faint small">{list.length} shown</span>
      </div>
      <div className="grid three">
        {list.map((e) => (
          <div key={e.name + e.icon} className="panel tight row" style={{ gap: 12, alignItems: 'flex-start' }}>
            <Img src={enemyImg(e.icon)} alt="" style={{ width: 64, height: 64, borderRadius: 12, objectFit: 'cover', background: 'var(--panel-2)', flex: 'none' }} />
            <div style={{ minWidth: 0, flex: 1 }}>
              <div style={{ fontWeight: 600 }}>{e.name}</div>
              <div className="tiny faint" style={{ marginBottom: 4 }}>{e.type} · {e.foundIn.join(', ')}</div>
              <WeakResist weak={e.weakTo} resist={e.resistTo} />
              {e.stat && <div className="tiny faint" style={{ marginTop: 4 }}>DEF {fmtNum(e.stat.DEF)} · Resilience {fmtNum(e.stat.Resilience)}</div>}
            </div>
          </div>
        ))}
      </div>
    </>
  );
}
