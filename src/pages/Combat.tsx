import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useData } from '../lib/data';
import { enemyImg, img } from '../lib/assets';
import { fmtNum, RichText } from '../lib/format';
import { ElementBadge, Img, Loading, PageHead, Tabs } from '../components/ui';
import type { Mechanic } from '../lib/types';

const arr = (v: unknown): string[] => (Array.isArray(v) ? v : v ? [String(v)] : []).filter((x) => x && x !== 'None');

export function WeakResist({ weak, resist }: { weak?: unknown; resist?: unknown }) {
  const w = arr(weak);
  const r = arr(resist);
  return (
    <div className="row small" style={{ gap: 12 }}>
      {w.length > 0 && (
        <span className="row" style={{ gap: 4 }}>
          <span className="faint">Weak</span> {w.map((e) => <ElementBadge key={e} element={e} size={20} />)}
        </span>
      )}
      {r.length > 0 && (
        <span className="row" style={{ gap: 4 }}>
          <span className="faint">Resists</span> {r.map((e) => <ElementBadge key={e} element={e} size={20} />)}
        </span>
      )}
    </div>
  );
}

function Mechanics({ list, keywords, iconBase }: { list: Mechanic[]; keywords: Record<string, string>; iconBase?: (i: string) => string }) {
  const clean = list.filter((m) => m && m.name && !m.name.includes('NONEED'));
  if (!clean.length) return null;
  return (
    <div className="stack" style={{ gap: 8 }}>
      {clean.map((m, i) => (
        <div key={i} className="skill" style={{ gridTemplateColumns: m.icon && iconBase ? '40px 1fr' : '1fr', padding: 10 }}>
          {m.icon && iconBase && <Img className="icon" src={iconBase(m.icon)} alt="" style={{ width: 40, height: 40 }} />}
          <div>
            <div className="title" style={{ fontSize: '0.92rem' }}>{m.name}</div>
            <div className="desc small">
              <RichText text={m.desc} params={m.params} keywords={keywords} />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

const MECH_ICON = {
  raid: (i: string) => `https://raw.githubusercontent.com/AutumnVN/ssassets/refs/heads/main/export/assets/assetbundles/icon/monsterskill/jointdrill/${i}.webp`,
  blitz: (i: string) => `https://raw.githubusercontent.com/AutumnVN/ssassets/refs/heads/main/export/assets/assetbundles/icon/monsterskill/bossrush/${i}.webp`,
  world: (i: string) => `https://raw.githubusercontent.com/AutumnVN/ssassets/refs/heads/main/export/assets/assetbundles/icon/monsterskill/regionaffix/${i}.webp`,
};

// ------------------------------------------------------------------- Raids
export function Raids() {
  const { data, error } = useData('raids', 'keywords');
  const [sel, setSel] = useState<string>('');
  if (!data) return <Loading error={error} />;
  const raids = [...data.raids].sort((a, b) => b.season - a.season);
  const cur = raids.find((r) => String(r.id) === sel) || raids[0];
  return (
    <>
      <PageHead eyebrow="Combat" title="Raids · Finale Echoing" actions={<Link className="btn" to="/rankings/raid">Raid ranking →</Link>}>
        Raid bosses with their mechanics, modifiers and per-difficulty stats.
      </PageHead>
      <Tabs value={String(cur.id)} onChange={setSel} tabs={raids.map((r) => ({ id: String(r.id), label: `S${r.season} · ${r.name.replace(/^\[[^\]]+\]\s*/, '')}` }))} />
      <div className="grid two">
        <section className="panel">
          <div className="row" style={{ gap: 16, marginBottom: 12 }}>
            <Img src={enemyImg(cur.icon)} alt="" style={{ width: 96, height: 96, borderRadius: 14, objectFit: 'cover', background: 'var(--panel-2)' }} />
            <div>
              <h2>{cur.name}</h2>
              <WeakResist weak={cur.weakTo} resist={cur.resistTo} />
            </div>
          </div>
          <h3>Mechanics</h3>
          <Mechanics list={cur.mechanic || []} keywords={data.keywords} iconBase={MECH_ICON.raid} />
        </section>
        <section className="panel">
          <h3>Difficulties</h3>
          <div className="table-wrap">
            <table className="data">
              <thead><tr><th>Difficulty</th><th className="num">HP</th><th className="num">ATK</th><th className="num">Max score</th></tr></thead>
              <tbody>
                {(cur.diff || []).map((d: any, i: number) => {
                  const s = d.stat?.flat?.()[0] || {};
                  return (
                    <tr key={i}>
                      <td>{d.name}</td>
                      <td className="num">{fmtNum(s.HP)}</td>
                      <td className="num">{fmtNum(s.ATK)}</td>
                      <td className="num">{fmtNum(s['Max Score'])}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {cur.effects?.length > 0 && (
            <>
              <h3 className="mt">Stacking modifiers</h3>
              <div className="stack" style={{ gap: 6 }}>
                {cur.effects.map((e: any, i: number) => (
                  <div key={i} className="row small" style={{ justifyContent: 'space-between' }}>
                    <span>{e.effectType.replace(/^[A-Z_]+:/, '')}</span>
                    <span className="faint">{e.value.split('/')[0]}</span>
                  </div>
                ))}
              </div>
            </>
          )}
        </section>
      </div>
    </>
  );
}

// ------------------------------------------------------------- Boss Blitz
export function Blitz() {
  const { data, error } = useData('blitz', 'keywords');
  const seasons = useMemo(() => [...new Set((data?.blitz || []).map((b) => b.season))].sort((a, b) => b - a), [data]);
  const [season, setSeason] = useState<number | null>(null);
  if (!data) return <Loading error={error} />;
  const s = season ?? seasons[0];
  const bosses = data.blitz.filter((b) => b.season === s);
  return (
    <>
      <PageHead eyebrow="Combat" title="Boss Blitz" actions={<Link className="btn" to="/rankings/blitz">Blitz ranking →</Link>}>
        Each season's bosses, scoring mechanics, and HP by level.
      </PageHead>
      <div className="filters">
        {seasons.map((x) => (
          <button key={x} className={`chip ${x === s ? 'on' : ''}`} onClick={() => setSeason(x)}>Season {x}</button>
        ))}
      </div>
      <div className="grid two">
        {bosses.map((b) => (
          <section key={b.id} className="panel">
            <div className="row" style={{ gap: 16, marginBottom: 12 }}>
              <Img src={enemyImg(b.icon)} alt="" style={{ width: 120, height: 96, borderRadius: 14, objectFit: 'cover', objectPosition: 'top', background: 'var(--panel-2)' }} />
              <div>
                <h2>{b.name}</h2>
                <WeakResist weak={b.weakTo} resist={b.resistTo} />
                {b.damagePerScore && <div className="tiny faint">{fmtNum(b.damagePerScore)} damage per score point</div>}
              </div>
            </div>
            <Mechanics list={b.mechanic || []} keywords={data.keywords} iconBase={MECH_ICON.blitz} />
            {Array.isArray(b.stat) && (
              <details className="mt">
                <summary className="small" style={{ cursor: 'pointer' }}>HP by level</summary>
                <div className="table-wrap mt">
                  <table className="data">
                    <thead><tr><th>Lv</th><th className="num">HP</th><th className="num">ATK</th><th>Est. score damage</th></tr></thead>
                    <tbody>
                      {b.stat.map((r: any) => (
                        <tr key={r.Level}><td>{r.Level}</td><td className="num">{fmtNum(r.HP)}</td><td className="num">{fmtNum(r.ATK)}</td><td className="small">{r['Estimated Score Damage']}</td></tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </details>
            )}
          </section>
        ))}
      </div>
    </>
  );
}

// -------------------------------------------------------------- World Boss
export function WorldBoss() {
  const { data, error } = useData('worldboss', 'keywords');
  if (!data) return <Loading error={error} />;
  return (
    <>
      <PageHead eyebrow="Combat" title="World Boss">World bosses, their mechanics and stats per level.</PageHead>
      <div className="grid two">
        {data.worldboss.map((w) => (
          <section key={w.id} className="panel">
            <div className="row" style={{ gap: 16, marginBottom: 12 }}>
              <Img src={enemyImg(w.icon)} alt="" style={{ width: 120, height: 96, borderRadius: 14, objectFit: 'cover', objectPosition: 'top', background: 'var(--panel-2)' }} />
              <div>
                <h2>{w.name}</h2>
                <WeakResist weak={w.weakTo} resist={w.resistTo} />
              </div>
            </div>
            <Mechanics list={w.mechanic || []} keywords={data.keywords} iconBase={MECH_ICON.world} />
            <details className="mt">
              <summary className="small" style={{ cursor: 'pointer' }}>Stats by level</summary>
              <div className="table-wrap mt">
                <table className="data">
                  <thead><tr><th>Lv</th><th className="num">HP</th><th className="num">ATK</th><th className="num">Resilience</th></tr></thead>
                  <tbody>
                    {(w.diff || []).map((d: any) => (
                      <tr key={d.level}><td>{d.level}</td><td className="num">{fmtNum(d.stat?.HP)}</td><td className="num">{fmtNum(d.stat?.ATK)}</td><td className="num">{fmtNum(d.stat?.Resilience)}</td></tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </details>
          </section>
        ))}
      </div>
    </>
  );
}

export { img };
