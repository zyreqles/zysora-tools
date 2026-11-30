import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useData } from '../lib/data';
import { img } from '../lib/assets';
import { fmtNum, paramLevels, RichText } from '../lib/format';
import { collection, useCollection } from '../lib/collection';
import { DiscCard, ElementBadge, Img, Loading, Stars, Tabs } from '../components/ui';
import { I } from '../components/icons';
import type { Potential, Skill, Trekker } from '../lib/types';

type Tab = 'skills' | 'potentials' | 'talents' | 'stats' | 'profile' | 'costs';

export default function TrekkerDetail() {
  const { id } = useParams();
  const { data, error } = useData('trekkers', 'discs', 'keywords', 'builds', 'meta-usage');
  const col = useCollection();
  const [tab, setTab] = useState<Tab>('skills');
  const t = useMemo(() => data?.trekkers.find((x) => String(x.id) === id), [data, id]);

  if (!data) return <Loading error={error} />;
  if (!t) return <div className="empty">Trekker not found.</div>;
  const owned = !!col.trekkers[t.id];
  const sigDiscs = data.discs.filter((d) => d.char.includes(t.name));
  const builds = data.builds.filter((b) => b.members.includes(t.id));
  const meta = data['meta-usage'].usage[t.id];

  return (
    <>
      <div className="row" style={{ gap: 24, alignItems: 'flex-start', marginBottom: 22 }}>
        <span className="portrait" style={{ width: 160, height: 160, borderRadius: 20, boxShadow: `0 0 0 2px var(--${t.element.toLowerCase()})` }}>
          <Img src={img.head(t.id, 'XL')} alt={t.name} eager />
        </span>
        <div style={{ flex: 1, minWidth: 260 }}>
          <div className="eyebrow">
            <Link to="/trekkers">Trekkers</Link> / {t.force}
          </div>
          <h1 className="row" style={{ gap: 10 }}>
            {t.name} <ElementBadge element={t.element} size={28} />
          </h1>
          <div className="row" style={{ marginBottom: 10 }}>
            <Stars n={t.star} />
            <span className="tag gold">{t.class}</span>
            <span className="tag">{t.attackType}</span>
            <span className="tag">{t.style}</span>
            {t.source.includes('Limited') && <span className="tag warn">Limited</span>}
          </div>
          <div className="row">
            <button className={`btn ${owned ? 'primary' : ''}`} onClick={() => collection.toggle('trekkers', t.id)}>
              <I.check width={16} /> {owned ? 'Owned' : 'Mark as owned'}
            </button>
            <Link className="btn" to={`/builder?main=${t.id}`}>
              <I.wand width={16} /> Build a team around {t.name}
            </Link>
          </div>
          {meta?.teams ? (
            <p className="small faint mt" style={{ marginBottom: 0 }}>
              Main in {meta.teams} top-100 leaderboard teams across {data['meta-usage'].seasons} seasons.
            </p>
          ) : null}
        </div>
      </div>

      <Tabs
        value={tab}
        onChange={setTab}
        tabs={[
          { id: 'skills', label: 'Skills' },
          { id: 'potentials', label: 'Potentials' },
          { id: 'talents', label: 'Talents' },
          { id: 'stats', label: 'Stats' },
          { id: 'profile', label: 'Profile & gifts' },
          { id: 'costs', label: 'Upgrade costs' },
        ]}
      />

      {tab === 'skills' && <Skills t={t} keywords={data.keywords} />}
      {tab === 'potentials' && <Potentials t={t} keywords={data.keywords} />}
      {tab === 'talents' && (
        <div className="stack">
          {t.talent.map((g, i) => (
            <div key={i} className="panel">
              <h3>{g.name}</h3>
              <div className="stack">
                {g.boost.map((b, j) => (
                  <div key={j} className="skill" style={{ gridTemplateColumns: '1fr' }}>
                    <div>
                      <div className="title">{b.name}</div>
                      <div className="desc">
                        <RichText text={b.desc} params={b.params} keywords={data.keywords} />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
      {tab === 'stats' && <Stats t={t} />}
      {tab === 'profile' && (
        <div className="grid two">
          <div className="panel">
            <h3>Profile</h3>
            <table className="data">
              <tbody>
                <tr><th>Birthday</th><td>{t.birthday || '—'}</td></tr>
                <tr><th>Faction</th><td>{t.force}</td></tr>
                <tr><th>Style</th><td>{t.style}</td></tr>
                <tr><th>CV (JP)</th><td>{t.cv.jp || '—'}</td></tr>
                <tr><th>CV (CN)</th><td>{t.cv.cn || '—'}</td></tr>
                <tr><th>Obtain</th><td>{t.source.filter((s) => !['f2p', 'p2w'].includes(s)).join(', ')}</td></tr>
              </tbody>
            </table>
          </div>
          <div className="panel">
            <h3>Gifts</h3>
            <p className="small muted">Loved gifts give +50% affinity. <Link className="link" to={`/affinity?t=${t.id}`}>Open the affinity calculator</Link>.</p>
            <div className="row">{t.loveGift.map((g) => <span key={g} className="tag good">♥ {g}</span>)}</div>
            {t.hateGift.length > 0 && <div className="row mt">{t.hateGift.map((g) => <span key={g} className="tag warn">✕ {g}</span>)}</div>}
            {t.date.length > 0 && (
              <>
                <h3 className="mt">Date events</h3>
                <ul className="small muted" style={{ paddingLeft: 18, margin: 0 }}>
                  {t.date.map((d) => <li key={d.id}><strong style={{ color: 'var(--text)' }}>{d.name}</strong> · {d.clue}</li>)}
                </ul>
              </>
            )}
          </div>
        </div>
      )}
      {tab === 'costs' && <Costs t={t} />}

      {(sigDiscs.length > 0 || builds.length > 0) && (
        <div className="grid two mt">
          {sigDiscs.length > 0 && (
            <section className="panel">
              <h2>Signature discs</h2>
              <div className="grid cards-sm">{sigDiscs.map((d) => <DiscCard key={d.id} d={d} />)}</div>
            </section>
          )}
          {builds.length > 0 && (
            <section className="panel">
              <h2>Community builds</h2>
              <div className="stack">
                {builds.map((b) => (
                  <Link key={b.id} to={`/builds/${b.id}`} className="row" style={{ justifyContent: 'space-between' }}>
                    <span>{b.title}</span>
                    <span className="tiny faint">
                      {b.members[0] === t.id ? 'Main' : b.members.slice(1, 3).includes(t.id) ? 'Support' : 'Alternate'} · {b.element}
                      {b.wip ? ' · WIP' : ''} →
                    </span>
                  </Link>
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </>
  );
}

function LevelSlider({ max, value, onChange, label = 'Level' }: { max: number; value: number; onChange: (n: number) => void; label?: string }) {
  if (max <= 1) return null;
  return (
    <label className="level-slider">
      {label} <input type="range" min={1} max={max} value={value} onChange={(e) => onChange(Number(e.target.value))} />
      <strong style={{ color: 'var(--text)', minWidth: 24 }}>{value}</strong>
    </label>
  );
}

function SkillBlock({ s, kind, keywords, icon }: { s: Skill; kind: string; keywords: Record<string, string>; icon?: string }) {
  const max = paramLevels(s.params);
  const [lv, setLv] = useState(Math.min(10, max));
  return (
    <div className="skill">
      <Img className="icon" src={icon ?? img.skill(s.icon)} alt="" />
      <div>
        <div className="title">
          {s.name} <span className="tag">{kind}</span>
          {s.cooldown && <span className="tag">CD {s.cooldown}</span>}
          {s.energy && <span className="tag">{s.energy} energy</span>}
          <span style={{ marginLeft: 'auto' }}>
            <LevelSlider max={max} value={lv} onChange={setLv} />
          </span>
        </div>
        <div className="desc">
          <RichText text={s.desc} params={s.params} level={lv} keywords={keywords} />
        </div>
      </div>
    </div>
  );
}

function Skills({ t, keywords }: { t: Trekker; keywords: Record<string, string> }) {
  return (
    <div className="stack">
      <SkillBlock s={t.normalAtk} kind="Auto Attack" keywords={keywords} />
      <SkillBlock s={t.skill} kind="Main Skill" keywords={keywords} />
      <SkillBlock s={t.supportSkill} kind="Support Skill" keywords={keywords} />
      <SkillBlock s={t.ultimate} kind="Ultimate" keywords={keywords} />
      {Object.keys(t.fixedStat || {}).length > 0 && (
        <div className="panel tight row" style={{ gap: 18 }}>
          {Object.entries(t.fixedStat).map(([k, v]) => (
            <span key={k} className="small">
              <span className="faint">{k}</span> <strong>{String(v)}</strong>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

const POT_GROUPS: [keyof Trekker['potential'], string][] = [
  ['mainCore', 'Main · Core'],
  ['mainNormal', 'Main · Normal'],
  ['supportCore', 'Support · Core'],
  ['supportNormal', 'Support · Normal'],
  ['common', 'Common'],
];

function Potentials({ t, keywords }: { t: Trekker; keywords: Record<string, string> }) {
  const [lv, setLv] = useState(1);
  return (
    <>
      <p className="muted small">
        Main potentials apply when {t.name} is your main trekker; support potentials apply in a support slot. <LevelSlider max={6} value={lv} onChange={setLv} label="Potential level" />
      </p>
      <div className="stack">
        {POT_GROUPS.map(([key, label]) => {
          const list = t.potential[key] || [];
          if (!list.length) return null;
          return (
            <section key={key}>
              <h3 className="eyebrow" style={{ marginTop: 10 }}>{label}</h3>
              <div className="grid two">
                {list.map((p: Potential) => (
                  <div key={p.id} className="skill" style={{ gridTemplateColumns: '56px 1fr' }}>
                    <Img className="icon" src={img.potential(p.id)} alt="" style={{ width: 56, height: 72, objectFit: 'cover', borderRadius: 8 }} />
                    <div>
                      <div className="title">
                        {p.name}
                        {p.rarity === 'core' && <span className="tag gold">Core</span>}
                      </div>
                      <div className="desc">
                        <RichText text={p.desc} params={p.params} level={lv} keywords={keywords} />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          );
        })}
      </div>
    </>
  );
}

function Stats({ t }: { t: Trekker }) {
  const keys = Object.keys(t.stat[0] || {}).filter((k) => k !== 'Level');
  return (
    <div className="table-wrap">
      <table className="data">
        <thead>
          <tr>
            <th>Level</th>
            {keys.map((k) => <th key={k} className="num">{k}</th>)}
          </tr>
        </thead>
        <tbody>
          {t.stat.map((r) => (
            <tr key={String(r.Level)}>
              <td>{String(r.Level)}</td>
              {keys.map((k) => <td key={k} className="num">{typeof r[k] === 'number' ? fmtNum(r[k] as number) : String(r[k])}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function CostTable({ rows, label }: { rows: Record<string, number>[]; label: string }) {
  const mats = [...new Set(rows.flatMap((r) => Object.keys(r)))];
  const total: Record<string, number> = {};
  rows.forEach((r) => Object.entries(r).forEach(([k, v]) => (total[k] = (total[k] || 0) + v)));
  return (
    <div className="table-wrap">
      <table className="data">
        <thead>
          <tr>
            <th>{label}</th>
            {mats.map((m) => <th key={m} className="num">{m}</th>)}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>
              <td>{i + 1}</td>
              {mats.map((m) => <td key={m} className="num">{r[m] ? fmtNum(r[m]) : ''}</td>)}
            </tr>
          ))}
          <tr>
            <td><strong>Total</strong></td>
            {mats.map((m) => <td key={m} className="num"><strong>{fmtNum(total[m])}</strong></td>)}
          </tr>
        </tbody>
      </table>
    </div>
  );
}

function Costs({ t }: { t: Trekker }) {
  return (
    <div className="stack">
      <p className="muted small">Full per-step costs. For totals between two levels, use the <Link className="link" to={`/resources?t=${t.id}`}>resource calculator</Link>.</p>
      <h3>Promotion</h3>
      <CostTable rows={t.upgrade} label="Stage" />
      <h3>Skill upgrades (per skill)</h3>
      <CostTable rows={t.skillUpgrade} label="Step" />
    </div>
  );
}
