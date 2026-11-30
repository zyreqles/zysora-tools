import { Link, useParams } from 'react-router-dom';
import { useData } from '../lib/data';
import { Markdown } from '../components/Markdown';
import { ElementBadge, Loading, TrekkerCard } from '../components/ui';
import { I } from '../components/icons';
import { useCollection } from '../lib/collection';
import { alternates, coreTeam } from '../lib/types';

export default function BuildDetail() {
  const { id } = useParams();
  const { data, error } = useData('builds', 'trekkers', 'discs');
  const col = useCollection();
  if (!data) return <Loading error={error} />;
  const b = data.builds.find((x) => x.id === id);
  if (!b) return <div className="empty">Build not found.</div>;
  const toT = (ids: number[]) => ids.map((m) => data.trekkers.find((t) => t.id === m)!).filter(Boolean);
  const core = toT(coreTeam(b));
  const alts = toT(alternates(b));
  const builderLink = `/builder?main=${b.members[0]}&s=${b.members.slice(1, 3).join(',')}&d=${b.discs.slice(0, 3).join(',')}`;
  return (
    <>
      <div className="eyebrow">
        <Link to="/builds">Community Builds</Link> / {b.element}
      </div>
      <h1 className="row" style={{ gap: 10 }}>
        <ElementBadge element={b.element} size={28} /> {b.title} {b.wip && <span className="tag warn">Work in progress</span>}
      </h1>
      <div className="row" style={{ marginBottom: 18 }}>
        <Link className="btn primary" to={builderLink}>
          <I.team width={16} /> Open in Team Builder
        </Link>
        <a className="btn" href={b.source} target="_blank" rel="noreferrer">
          <I.ext width={16} /> Source on GitHub
        </a>
      </div>
      <div className="grid build-grid">
        <article className="panel">
          <Markdown source={b.body} ctx={{ trekkers: data.trekkers, discs: data.discs }} />
        </article>
        <aside className="stack" style={{ position: 'sticky', top: 80 }}>
          <div className="panel tight">
            <div className="eyebrow">Team</div>
            <div className="grid" style={{ gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              {core.map((t) => (
                <TrekkerCard key={t.id} t={t} owned={Object.keys(col.trekkers).length ? !!col.trekkers[t.id] : undefined} />
              ))}
            </div>
            {alts.length > 0 && (
              <>
                <div className="eyebrow mt">Alternates</div>
                <p className="tiny faint" style={{ marginTop: -4 }}>Substitutes from the guide if you're missing a support.</p>
                <div className="grid" style={{ gridTemplateColumns: '1fr 1fr 1fr', gap: 6 }}>
                  {alts.map((t) => (
                    <TrekkerCard key={t.id} t={t} owned={Object.keys(col.trekkers).length ? !!col.trekkers[t.id] : undefined} />
                  ))}
                </div>
              </>
            )}
          </div>
        </aside>
      </div>
    </>
  );
}
