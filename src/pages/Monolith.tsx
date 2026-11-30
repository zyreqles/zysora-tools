import { useState } from 'react';
import { useData } from '../lib/data';
import { enemyImg } from '../lib/assets';
import { fmtNum } from '../lib/format';
import { Img, Loading, PageHead, Tabs } from '../components/ui';
import { WeakResist } from './Combat';

export default function Monolith() {
  const { data, error } = useData('monolith');
  const [sel, setSel] = useState('');
  const [diff, setDiff] = useState(0);
  if (!data) return <Loading error={error} />;
  const cur = data.monolith.find((m) => String(m.id) === sel) || data.monolith[0];
  const d = cur.diff[Math.min(diff, cur.diff.length - 1)];
  return (
    <>
      <PageHead eyebrow="Library" title="Monolith">
        Every Monolith ascension and its difficulties, with the bosses you'll face and their elemental weaknesses.
      </PageHead>
      <Tabs value={String(cur.id)} onChange={(v) => { setSel(v); setDiff(0); }} tabs={data.monolith.map((m) => ({ id: String(m.id), label: m.name }))} />
      <div className="row" style={{ gap: 16, marginBottom: 16 }}>
        <Img src={enemyImg(cur.icon)} alt="" style={{ width: 200, height: 100, objectFit: 'cover', borderRadius: 12, background: 'var(--panel-2)' }} />
        <div>
          <h2>{cur.name}</h2>
          <WeakResist weak={cur.weakTo} />
        </div>
      </div>
      <div className="filters">
        {cur.diff.map((x: any, i: number) => (
          <button key={i} className={`chip ${i === diff ? 'on' : ''}`} onClick={() => setDiff(i)}>Difficulty {x.diff}</button>
        ))}
      </div>
      <div className="panel">
        <div className="row" style={{ justifyContent: 'space-between', marginBottom: 12 }}>
          <h3 style={{ margin: 0 }}>{d.name}</h3>
          <WeakResist weak={d.weakTo} resist={d.resistTo} />
        </div>
        <div className="table-wrap">
          <table className="data">
            <thead><tr><th></th><th>Enemy</th><th>Type</th><th>Weak / Resist</th><th className="num">HP</th><th className="num">ATK</th><th className="num">Resilience</th></tr></thead>
            <tbody>
              {(d.monster || []).map((m: any, i: number) => (
                <tr key={i}>
                  <td style={{ width: 52 }}><Img src={enemyImg(m.icon)} alt="" style={{ width: 40, height: 40, borderRadius: 8, objectFit: 'cover' }} /></td>
                  <td>{m.name}</td>
                  <td><span className="tag">{m.type}</span></td>
                  <td><WeakResist weak={m.weakTo} resist={m.resistTo} /></td>
                  <td className="num">{fmtNum(m.stat?.HP)}</td>
                  <td className="num">{fmtNum(m.stat?.ATK)}</td>
                  <td className="num">{fmtNum(m.stat?.Resilience)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
