import { useState } from 'react';
import { useData } from '../lib/data';
import { Loading, PageHead, Tabs } from '../components/ui';

export default function Emblems() {
  const { data, error } = useData('emblems');
  const [lv, setLv] = useState('');
  if (!data) return <Loading error={error} />;
  const levels = Object.keys(data.emblems);
  const cur = lv || levels[0];
  const groups = data.emblems[cur]?.attrGroup || [];
  return (
    <>
      <PageHead eyebrow="Library" title="Emblems">
        Possible substats for each emblem tier, grouped by roll category with the chance of rolling that category. Values are listed by roll
        quality. Struck-through values can no longer roll, and underlined values were changed in a recent update.
      </PageHead>
      <Tabs value={cur} onChange={setLv} tabs={levels.map((l) => ({ id: l, label: l.replace('lv', 'Lv. ') }))} />
      <div className="grid three">
        {groups.map((g, i) => (
          <section key={i} className="panel">
            <div className="row" style={{ justifyContent: 'space-between' }}>
              <h3 style={{ margin: 0 }}>Category {i + 1}</h3>
              <span className="tag gold">{g.weight} chance</span>
            </div>
            <table className="data mt">
              <tbody>
                {g.attr.map((a) => {
                  const i = a.indexOf(': ');
                  const name = i > 0 ? a.slice(0, i) : a;
                  const vals = i > 0 ? a.slice(i + 2).split(' / ') : [];
                  return (
                    <tr key={a}>
                      <td>{name}</td>
                      <td className="num small muted">
                        {vals.map((v, j) => (
                          <span key={j}>
                            {j > 0 && ' / '}
                            {v.includes('x') ? <s title="No longer rolls">{v.replace('x', '')}</s> : v.includes('*') ? <u title="Changed">{v.replace('*', '')}</u> : v}
                          </span>
                        ))}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </section>
        ))}
      </div>
    </>
  );
}
