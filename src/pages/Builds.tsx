import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { indexBy, useData } from '../lib/data';
import { ELEMENTS, img } from '../lib/assets';
import { useCollection } from '../lib/collection';
import { coreTeam, alternates } from '../lib/types';
import { ChipGroup, ElementBadge, Img, Loading, PageHead } from '../components/ui';

export default function Builds() {
  const { data, error } = useData('builds', 'trekkers', 'discs');
  const col = useCollection();
  const [el, setEl] = useState('');
  const [q, setQ] = useState('');
  const [playable, setPlayable] = useState(false);
  const tById = useMemo(() => indexBy(data?.trekkers || [], (t) => t.id), [data]);
  if (!data) return <Loading error={error} />;
  const list = data.builds.filter(
    (b) =>
      (!el || b.element === el) &&
      (!q || b.title.toLowerCase().includes(q.toLowerCase()) || b.members.some((m) => tById.get(m)?.name.toLowerCase().includes(q.toLowerCase()))) &&
      (!playable || coreTeam(b).every((m) => col.trekkers[m])),
  );
  return (
    <>
      <PageHead eyebrow="Teams" title="Community Builds">
        Curated team guides from the StellaDB community: potentials, skill priorities, emblems and discs for each member.
      </PageHead>
      <div className="filters">
        <input className="input" placeholder="Search build or trekker…" value={q} onChange={(e) => setQ(e.target.value)} style={{ width: 240 }} />
        <span className="sep" />
        <ChipGroup options={ELEMENTS} value={el as any} onChange={setEl} render={(e) => <><ElementBadge element={e} size={16} />{e}</>} />
        <span className="sep" />
        <button className={`chip ${playable ? 'on' : ''}`} onClick={() => setPlayable((p) => !p)} title="Only builds where you own all 3 core trekkers">
          I own the core team
        </button>
      </div>
      <div className="grid three">
        {list.map((b) => {
          const core = coreTeam(b);
          const alts = alternates(b);
          const owned = core.filter((m) => col.trekkers[m]).length;
          const dim = (m: number) => (col.trekkers[m] || !Object.keys(col.trekkers).length ? 1 : 0.45);
          return (
            <Link key={b.id} to={`/builds/${b.id}`} className="tool-card" style={{ flexDirection: 'column', gap: 10 }}>
              <div className="row" style={{ justifyContent: 'space-between', width: '100%' }}>
                <h3 className="row" style={{ gap: 8 }}>
                  <ElementBadge element={b.element} size={20} /> {b.title}
                </h3>
                {b.wip && <span className="tag warn">WIP</span>}
              </div>
              <div className="row" style={{ gap: 6 }}>
                {core.map((m, i) => (
                  <span key={m} className="portrait" style={{ width: 46, height: 46, borderRadius: 10, opacity: dim(m), outline: i === 0 ? '2px solid var(--accent)' : undefined }} title={`${tById.get(m)?.name}${i === 0 ? ' (main)' : ''}`}>
                    <Img src={img.face(m)} alt={tById.get(m)?.name || ''} crop="face" />
                  </span>
                ))}
              </div>
              {alts.length > 0 && (
                <div className="row" style={{ gap: 4 }}>
                  <span className="tiny faint">Alternates:</span>
                  {alts.map((m) => (
                    <span key={m} className="portrait" style={{ width: 26, height: 26, borderRadius: 7, opacity: dim(m) * 0.85 }} title={`${tById.get(m)?.name} (alternate)`}>
                      <Img src={img.face(m)} alt={tById.get(m)?.name || ''} crop="face" />
                    </span>
                  ))}
                </div>
              )}
              {Object.keys(col.trekkers).length > 0 && (
                <span className="tiny faint">
                  You own {owned}/3 of the core team
                  {alts.length > 0 && `, ${alts.filter((m) => col.trekkers[m]).length}/${alts.length} alternates`}
                </span>
              )}
            </Link>
          );
        })}
      </div>
      {!list.length && <div className="empty">No builds match.</div>}
      <p className="tiny faint mt">
        Builds are written by the{' '}
        <a className="link" href="https://github.com/AutumnVN/stelladb" target="_blank" rel="noreferrer">StellaDB</a> community (AGPL-3.0) and synced automatically.
      </p>
    </>
  );
}
