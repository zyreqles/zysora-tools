import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useData } from '../lib/data';
import { img } from '../lib/assets';
import { fmtNum } from '../lib/format';
import { Img, Loading, PageHead } from '../components/ui';

const SKILLS = ['Auto Attack', 'Main Skill', 'Support Skill', 'Ultimate'];

function NumIn({ label, value, set, min, max }: { label: string; value: number; set: (n: number) => void; min: number; max: number }) {
  return (
    <label className="stack" style={{ gap: 4 }}>
      <span className="tiny faint">{label}</span>
      <input className="input" type="number" min={min} max={max} value={value} onChange={(e) => set(Math.max(min, Math.min(max, Number(e.target.value) || min)))} />
    </label>
  );
}

export default function Resources() {
  const { data, error } = useData('trekkers', 'progression', 'items');
  const [params] = useSearchParams();
  const [tid, setTid] = useState(params.get('t') || '');
  const [lvFrom, setLvFrom] = useState(1);
  const [lvTo, setLvTo] = useState(90);
  const [prFrom, setPrFrom] = useState(0);
  const [prTo, setPrTo] = useState(8);
  const [sk, setSk] = useState(SKILLS.map(() => ({ from: 1, to: 10 })));

  const t = useMemo(() => data?.trekkers.find((x) => String(x.id) === tid) || data?.trekkers[0], [data, tid]);
  if (!data || !t) return <Loading error={error} />;
  const prog = data.progression;
  const levelTable = prog.levelExp[Object.keys(prog.levelExp)[0]] || [];
  const maxLv = levelTable.length - 1;
  const maxPr = t.upgrade.length;
  const maxSk = t.skillUpgrade.length + 1;

  // EXP
  const exp = levelTable.slice(lvFrom + 1, lvTo + 1).reduce((a, b) => a + (b || 0), 0);
  const expItems = [...prog.charExpItems].sort((a, b) => b.exp - a.exp);
  let rest = exp;
  const expPlan = expItems.map((it, i) => {
    const n = i === expItems.length - 1 ? Math.ceil(rest / it.exp) : Math.floor(rest / it.exp);
    rest -= n * it.exp;
    return { ...it, n };
  });

  // Materials
  const totals: Record<string, number> = {};
  const add = (row?: Record<string, number>, mult = 1) => row && Object.entries(row).forEach(([k, v]) => (totals[k] = (totals[k] || 0) + v * mult));
  t.upgrade.slice(prFrom, prTo).forEach((r) => add(r));
  sk.forEach(({ from, to }) => t.skillUpgrade.slice(from - 1, to - 1).forEach((r) => add(r)));
  const nameToId = new Map(Object.entries(data.items).map(([id, it]) => [it.name, id]));
  const mats = Object.entries(totals).sort((a, b) => (a[0] === 'Dorra' ? 1 : b[0] === 'Dorra' ? -1 : 0));

  return (
    <>
      <PageHead eyebrow="Calculators" title="Resource Calculator">
        Total EXP, promotion materials and skill upgrade costs to take a trekker from where they are now to where you want them.
      </PageHead>
      <div className="grid two">
        <section className="panel stack">
          <div className="row" style={{ gap: 14 }}>
            <span className="portrait" style={{ width: 64, height: 64 }}><Img src={img.face(t.id)} alt={t.name} crop="face" /></span>
            <label className="stack" style={{ gap: 4, flex: 1 }}>
              <span className="tiny faint">Trekker</span>
              <select className="input" value={t.id} onChange={(e) => setTid(e.target.value)}>
                {[...data.trekkers].sort((a, b) => a.name.localeCompare(b.name)).map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
              </select>
            </label>
          </div>
          <h3 style={{ margin: 0 }}>Level</h3>
          <div className="grid" style={{ gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            <NumIn label="From" value={lvFrom} set={setLvFrom} min={1} max={maxLv} />
            <NumIn label="To" value={lvTo} set={setLvTo} min={1} max={maxLv} />
          </div>
          <h3 style={{ margin: 0 }}>Promotion stage</h3>
          <div className="grid" style={{ gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            <NumIn label="From" value={prFrom} set={setPrFrom} min={0} max={maxPr} />
            <NumIn label="To" value={prTo} set={setPrTo} min={0} max={maxPr} />
          </div>
          <h3 style={{ margin: 0 }}>Skills</h3>
          {SKILLS.map((name, i) => (
            <div key={name} className="grid" style={{ gridTemplateColumns: '1.3fr 1fr 1fr', gap: 10, alignItems: 'end' }}>
              <span className="small">{name}</span>
              <NumIn label="From" value={sk[i].from} set={(n) => setSk((s) => s.map((x, j) => (j === i ? { ...x, from: n } : x)))} min={1} max={maxSk} />
              <NumIn label="To" value={sk[i].to} set={(n) => setSk((s) => s.map((x, j) => (j === i ? { ...x, to: n } : x)))} min={1} max={maxSk} />
            </div>
          ))}
          <div className="row">
            <button className="btn sm" onClick={() => setSk(SKILLS.map(() => ({ from: 1, to: maxSk })))}>All skills max</button>
            <button className="btn sm" onClick={() => { setLvFrom(1); setLvTo(maxLv); setPrFrom(0); setPrTo(maxPr); }}>Level & promotion max</button>
          </div>
        </section>

        <section className="stack">
          <div className="panel">
            <h3>Level EXP</h3>
            <div className="timer">{fmtNum(exp)} EXP</div>
            <div className="stack mt" style={{ gap: 6 }}>
              {expPlan.filter((x) => x.n > 0).map((x) => (
                <div key={x.id} className="row small" style={{ gap: 10 }}>
                  <Img src={img.item(x.id)} alt="" style={{ width: 32, height: 32, borderRadius: 8, background: 'var(--panel-2)' }} />
                  <span style={{ flex: 1 }}>{data.items[x.id]?.name || x.id}</span>
                  <strong>× {fmtNum(x.n)}</strong>
                </div>
              ))}
            </div>
            <p className="tiny faint mt" style={{ marginBottom: 0 }}>Uses the largest EXP items first.</p>
          </div>
          <div className="panel">
            <h3>Promotion & skill materials</h3>
            {!mats.length && <div className="faint small">Nothing needed for this range.</div>}
            <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fill,minmax(190px,1fr))', gap: 8 }}>
              {mats.map(([name, n]) => {
                const id = nameToId.get(name);
                return (
                  <div key={name} className="row small" style={{ gap: 8, padding: 6, borderRadius: 10, background: 'var(--panel-2)' }}>
                    {id ? <Img src={img.item(id)} alt="" style={{ width: 34, height: 34, borderRadius: 8 }} /> : <span style={{ width: 34 }} />}
                    <span style={{ flex: 1, minWidth: 0 }}>{name}</span>
                    <strong>{fmtNum(n)}</strong>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </div>
    </>
  );
}
