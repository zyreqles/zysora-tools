import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { indexBy, useData } from '../lib/data';
import { enemyCrop, enemyImg, img } from '../lib/assets';
import { fmtDate, fmtNum } from '../lib/format';
import { Img, Loading, PageHead, Tabs, Thumb } from '../components/ui';

const REGIONS: Record<string, string> = { all: 'All regions', en: 'Global (EN)', jp: 'Japan', kr: 'Korea', tw: 'Taiwan', cn: 'China' };

export default function Rankings() {
  const { kind = 'blitz' } = useParams();
  const { data, error } = useData('rankings', 'trekkers', 'discs');
  const [region, setRegion] = useState('all');
  const [floor, setFloor] = useState('all');
  const [view, setView] = useState<'top' | 'usage'>('usage');

  const tById = useMemo(() => indexBy(data?.trekkers || [], (t) => t.id), [data]);
  const dById = useMemo(() => indexBy(data?.discs || [], (d) => d.id), [data]);
  if (!data) return <Loading error={error} />;
  const season = data.rankings?.seasons.find((s) => s.kind === kind);
  const title = kind === 'raid' ? 'Raid Ranking' : 'Boss Blitz Ranking';
  if (!season) return <><PageHead eyebrow="Combat" title={title} /><div className="empty">No ranking data available right now.</div></>;
  const r = season.regions[region] || Object.values(season.regions)[0];
  const floors = Object.keys(r.usage || {});
  const f = floors.includes(floor) ? floor : 'all';

  const Head = ({ id, size = 34 }: { id: number; size?: number }) => {
    const t = tById.get(id);
    return (
      <Link to={`/trekkers/${id}`} title={t?.name} className="portrait" style={{ width: size, height: size, borderRadius: 8 }}>
        <Img src={img.face(id)} alt={t?.name || String(id)} crop="face" />
      </Link>
    );
  };

  return (
    <>
      <PageHead eyebrow="Combat" title={`${title} · ${season.name}`} actions={<Link className="btn" to={kind === 'raid' ? '/raids' : '/blitz'}>Boss details →</Link>}>
        Top 100 per region and the teams they ran. Data comes from the community leaderboard tracker{r.refreshed ? `, refreshed ${fmtDate(new Date(r.refreshed).toISOString(), true)}` : ''}.
        {r.total ? ` ${fmtNum(r.total)} ranked players.` : ''}
      </PageHead>
      <div className="row" style={{ gap: 10, marginBottom: 12 }}>
        {Object.entries(season.floors).map(([id, fl]) => (
          <div key={id} className="panel tight row" style={{ gap: 10 }}>
            <Thumb src={enemyImg(fl.icon)} crop={enemyCrop(fl.icon)} size={44} radius={8} position="50% 20%" className="tile" />
            <strong className="small">{fl.name}</strong>
          </div>
        ))}
      </div>
      <div className="filters">
        {Object.keys(season.regions).map((k) => (
          <button key={k} className={`chip ${region === k ? 'on' : ''}`} onClick={() => setRegion(k)}>{REGIONS[k] || k.toUpperCase()}</button>
        ))}
      </div>
      <Tabs value={view} onChange={setView} tabs={[{ id: 'usage', label: 'Team & trekker usage' }, { id: 'top', label: 'Top 100' }]} />

      {view === 'usage' ? (
        <>
          {floors.length > 1 && (
            <div className="filters">
              {floors.map((fl) => (
                <button key={fl} className={`chip ${f === fl ? 'on' : ''}`} onClick={() => setFloor(fl)}>
                  {fl === 'all' ? 'All bosses' : season.floors[fl]?.name || `Boss ${fl}`}
                </button>
              ))}
            </div>
          )}
          <div className="grid two">
            <section className="panel">
              <h2>Most-used trekkers</h2>
              <div className="stack" style={{ gap: 8 }}>
                {(r.usage[f] || []).slice(0, 15).map((u) => {
                  const max = r.usage[f][0]?.count || 1;
                  return (
                    <div key={u.id} className="row" style={{ gap: 10 }}>
                      <Head id={u.id!} />
                      <div style={{ flex: 1 }}>
                        <div className="row small" style={{ justifyContent: 'space-between' }}><span>{tById.get(u.id!)?.name || u.name}</span><span className="faint">{u.count}</span></div>
                        <div className="bar"><i style={{ width: `${(u.count / max) * 100}%` }} /></div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
            <section className="panel">
              <h2>Most-used teams</h2>
              <div className="stack" style={{ gap: 8 }}>
                {(r.teams[f] || []).slice(0, 12).map((u) => (
                  <div key={u.key} className="row" style={{ gap: 6 }}>
                    {(u.members || []).map((m, i) => (
                      <span key={m} style={i === 0 ? { outline: '2px solid var(--accent)', borderRadius: 8 } : undefined}><Head id={m} size={40} /></span>
                    ))}
                    <span className="small" style={{ marginLeft: 8, flex: 1 }}>{u.name}</span>
                    <span className="tag">{u.count}</span>
                    {u.main && <Link className="btn sm" to={`/builder?main=${u.main}&s=${(u.members || []).slice(1).join(',')}`}>Open</Link>}
                  </div>
                ))}
              </div>
              <p className="tiny faint mt" style={{ marginBottom: 0 }}>Gold outline = main trekker.</p>
            </section>
          </div>
        </>
      ) : (
        <div className="table-wrap">
          <table className="data">
            <thead><tr><th>#</th><th>Player</th><th className="num">Score</th><th>Teams</th></tr></thead>
            <tbody>
              {r.rank.map((p) => (
                <tr key={p.rank + p.name}>
                  <td><strong>{p.rank}</strong></td>
                  <td>{p.name}</td>
                  <td className="num">{fmtNum(p.score)}</td>
                  <td>
                    <div className="stack" style={{ gap: 6 }}>
                      {p.teams.map((t, i) => (
                        <div key={i} className="row" style={{ gap: 4 }}>
                          {t.chars.map((c) => <Head key={c} id={c} size={30} />)}
                          <span style={{ width: 8 }} />
                          {t.discs.map((d) => (
                            <Link key={d} to={`/discs/${d}`} title={dById.get(d)?.name} className="portrait" style={{ width: 26, height: 26, borderRadius: 6 }}>
                              <Img src={img.disc(d)} alt={dById.get(d)?.name || ''} />
                            </Link>
                          ))}
                          <span className="tiny faint" style={{ marginLeft: 6 }}>{fmtNum(t.score)}</span>
                        </div>
                      ))}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
