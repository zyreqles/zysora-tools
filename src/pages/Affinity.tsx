import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useData } from '../lib/data';
import { img } from '../lib/assets';
import { fmtNum } from '../lib/format';
import { Img, Loading, PageHead } from '../components/ui';

export default function Affinity() {
  const { data, error } = useData('trekkers', 'progression', 'items');
  const [params] = useSearchParams();
  const [tid, setTid] = useState(params.get('t') || '');
  const [from, setFrom] = useState(1);
  const [to, setTo] = useState(20);
  const [extraExp, setExtraExp] = useState(0);
  const [counts, setCounts] = useState<Record<number, number>>({});

  const t = useMemo(() => data?.trekkers.find((x) => String(x.id) === tid) || data?.trekkers[0], [data, tid]);
  if (!data || !t) return <Loading error={error} />;
  const aff = data.progression.affinity;
  const template = aff.templates[aff.charTemplate[t.id] ?? 2] || Object.values(aff.templates)[0] || [];
  const maxLevel = template.length - 1;
  const loved = new Set(t.loveGift);
  const hated = new Set(t.hateGift);
  const [lovePct, , hatePct] = aff.preference;

  const gifts = aff.gifts
    .map((g) => {
      const name = data.items[g.id]?.name || `Gift ${g.id}`;
      const mult = loved.has(name) ? 1 + lovePct / 100 : hated.has(name) ? 1 + hatePct / 100 : 1;
      return { ...g, name, value: Math.round(g.base * mult), loved: loved.has(name), hated: hated.has(name) };
    })
    .sort((a, b) => Number(b.loved) - Number(a.loved) || b.base - a.base);

  const needed = template.slice(from + 1, to + 1).reduce((a, b) => a + (b || 0), 0) - extraExp;
  const giftExp = gifts.reduce((a, g) => a + (counts[g.id] || 0) * g.value, 0);
  // level reached with the planned gifts
  let pool = extraExp + giftExp;
  let reached = from;
  while (reached < maxLevel && pool >= (template[reached + 1] || 0)) {
    pool -= template[reached + 1] || 0;
    reached++;
  }
  const best = gifts.filter((g) => g.loved).sort((a, b) => b.value - a.value)[0] || gifts[0];

  return (
    <>
      <PageHead eyebrow="Calculators" title="Affinity Calculator">
        Plan the gifts you need to reach an affinity level. Loved gifts give +{lovePct}% affinity{hatePct ? ` and disliked gifts ${hatePct}%` : ''}.
      </PageHead>
      <div className="grid two">
        <section className="panel">
          <div className="row" style={{ gap: 14, marginBottom: 14 }}>
            <span className="portrait" style={{ width: 64, height: 64 }}><Img src={img.face(t.id)} alt={t.name} crop="face" /></span>
            <label className="stack" style={{ gap: 4, flex: 1 }}>
              <span className="tiny faint">Trekker</span>
              <select className="input" value={t.id} onChange={(e) => setTid(e.target.value)}>
                {[...data.trekkers].sort((a, b) => a.name.localeCompare(b.name)).map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
              </select>
            </label>
          </div>
          <div className="grid" style={{ gridTemplateColumns: '1fr 1fr 1fr', gap: 10 }}>
            <label className="stack" style={{ gap: 4 }}><span className="tiny faint">Current level</span><input className="input" type="number" min={0} max={maxLevel} value={from} onChange={(e) => setFrom(Math.max(0, Math.min(maxLevel, Number(e.target.value))))} /></label>
            <label className="stack" style={{ gap: 4 }}><span className="tiny faint">Current EXP into level</span><input className="input" type="number" min={0} value={extraExp} onChange={(e) => setExtraExp(Math.max(0, Number(e.target.value)))} /></label>
            <label className="stack" style={{ gap: 4 }}><span className="tiny faint">Target level</span><input className="input" type="number" min={1} max={maxLevel} value={to} onChange={(e) => setTo(Math.max(1, Math.min(maxLevel, Number(e.target.value))))} /></label>
          </div>
          <div className="panel tight mt" style={{ background: 'var(--panel-2)' }}>
            <div className="row" style={{ justifyContent: 'space-between' }}>
              <span>Affinity needed</span>
              <strong className="timer" style={{ fontSize: '1.3rem' }}>{fmtNum(Math.max(0, needed))}</strong>
            </div>
            {best && needed > 0 && (
              <div className="small muted">
                ≈ {fmtNum(Math.ceil(needed / best.value))} × {best.name} ({fmtNum(best.value)} each{best.loved ? ', loved' : ''})
              </div>
            )}
          </div>
          <h3 className="mt">Gift planner</h3>
          <p className="small muted">Enter how many of each gift you'll give.</p>
          <div className="stack" style={{ gap: 6 }}>
            {gifts.map((g) => (
              <div key={g.id} className="row small" style={{ gap: 10 }}>
                <Img src={img.item(g.id)} alt="" style={{ width: 34, height: 34, borderRadius: 8, background: 'var(--panel-2)' }} />
                <span style={{ flex: 1 }}>
                  {g.name} {g.loved && <span className="tag good">♥ loved</span>} {g.hated && <span className="tag warn">disliked</span>}
                </span>
                <span className="faint" style={{ width: 60, textAlign: 'right' }}>+{fmtNum(g.value)}</span>
                <input className="input" type="number" min={0} style={{ width: 72 }} value={counts[g.id] || ''} placeholder="0" onChange={(e) => setCounts((c) => ({ ...c, [g.id]: Math.max(0, Number(e.target.value)) }))} />
              </div>
            ))}
          </div>
        </section>
        <section className="panel">
          <h3>Result</h3>
          <div className="row" style={{ gap: 24 }}>
            <div>
              <div className="tiny faint">Gift affinity</div>
              <div className="timer">{fmtNum(giftExp)}</div>
            </div>
            <div>
              <div className="tiny faint">Level reached</div>
              <div className="timer" style={{ color: reached >= to ? 'var(--good)' : undefined }}>{reached}</div>
            </div>
            <div>
              <div className="tiny faint">Toward next level</div>
              <div className="timer">{fmtNum(pool)}{template[reached + 1] ? <span className="faint" style={{ fontSize: '0.9rem' }}> / {fmtNum(template[reached + 1])}</span> : null}</div>
            </div>
          </div>
          <h3 className="mt">Affinity per level</h3>
          <div className="table-wrap" style={{ maxHeight: 420, overflowY: 'auto' }}>
            <table className="data">
              <thead><tr><th>Level</th><th className="num">To reach</th><th className="num">Cumulative</th></tr></thead>
              <tbody>
                {template.map((v, lv) => {
                  if (lv === 0) return null;
                  const cum = template.slice(1, lv + 1).reduce((a, b) => a + (b || 0), 0);
                  return (
                    <tr key={lv} style={lv > from && lv <= to ? { background: 'color-mix(in srgb, var(--accent) 8%, transparent)' } : undefined}>
                      <td>{lv}</td>
                      <td className="num">{fmtNum(v)}</td>
                      <td className="num">{fmtNum(cum)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </>
  );
}
