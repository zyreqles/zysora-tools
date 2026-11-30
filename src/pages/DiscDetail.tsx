import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useData } from '../lib/data';
import { img } from '../lib/assets';
import { fmtNum, paramLevels, RichText } from '../lib/format';
import { collection, useCollection } from '../lib/collection';
import { ElementBadge, Img, Loading, Stars, TrekkerCard } from '../components/ui';
import { I } from '../components/icons';
import type { DiscSkill, Items } from '../lib/types';

export function NoteChip({ name, n, items }: { name: string; n: number; items?: Items }) {
  const id = items && Object.entries(items).find(([, v]) => v.name === name)?.[0];
  return (
    <span className="tag" style={{ display: 'inline-flex', alignItems: 'center', gap: 4, padding: '2px 8px 2px 3px' }} title={name}>
      {id ? <Img src={img.note(id)} alt="" style={{ width: 18, height: 18 }} /> : '♪'}
      {name.replace('Melody of ', '')} <strong style={{ color: 'var(--text)' }}>{n}</strong>
    </span>
  );
}

function DiscSkillBlock({ s, kind, keywords, items }: { s: DiscSkill; kind: string; keywords: Record<string, string>; items: Items }) {
  const max = paramLevels(s.params);
  const [lv, setLv] = useState(max);
  return (
    <div className="skill">
      <Img className="icon" src={img.discSkill(s.icon)} alt="" />
      <div>
        <div className="title">
          {s.name} <span className="tag">{kind}</span>
          {max > 1 && (
            <label className="level-slider" style={{ marginLeft: 'auto' }}>
              {kind === 'Melody' ? 'Level' : 'Tier'} <input type="range" min={1} max={max} value={lv} onChange={(e) => setLv(Number(e.target.value))} />
              <strong style={{ color: 'var(--text)' }}>{lv}</strong>
            </label>
          )}
        </div>
        <div className="desc">
          <RichText text={s.desc} params={s.params} level={lv} keywords={keywords} />
        </div>
        {s.requirements && (
          <div className="row mt" style={{ gap: 6 }}>
            <span className="tiny faint">Tier {lv} needs:</span>
            {Object.entries(s.requirements[lv - 1] || {}).map(([n, v]) => <NoteChip key={n} name={n} n={v} items={items} />)}
          </div>
        )}
      </div>
    </div>
  );
}

export default function DiscDetail() {
  const { id } = useParams();
  const { data, error } = useData('discs', 'trekkers', 'keywords', 'items', 'builds');
  const col = useCollection();
  const d = useMemo(() => data?.discs.find((x) => String(x.id) === id), [data, id]);
  if (!data) return <Loading error={error} />;
  if (!d) return <div className="empty">Disc not found.</div>;
  const owned = !!col.discs[d.id];
  const chars = data.trekkers.filter((t) => d.char.includes(t.name));
  const builds = data.builds.filter((b) => b.discs.includes(d.id));
  const notesMax = d.supportNote.at(-1) || {};
  const notesMin = d.supportNote[0] || {};

  return (
    <>
      <div className="row" style={{ gap: 24, alignItems: 'flex-start', marginBottom: 22 }}>
        <span className="portrait" style={{ width: 220, aspectRatio: '1', borderRadius: 18 }}>
          <Img src={img.disc(d.id)} alt={d.name} eager />
        </span>
        <div style={{ flex: 1, minWidth: 260 }}>
          <div className="eyebrow"><Link to="/discs">Discs</Link></div>
          <h1 className="row" style={{ gap: 10 }}>{d.name} <ElementBadge element={d.element} size={26} /></h1>
          <div className="row" style={{ marginBottom: 10 }}>
            <Stars n={d.star} />
            {d.tag.map((t) => <span key={t} className="tag">{t}</span>)}
            {d.source.includes('f2p') && <span className="tag good">F2P</span>}
            {d.source.includes('Limited') && <span className="tag warn">Limited</span>}
          </div>
          <button className={`btn ${owned ? 'primary' : ''}`} onClick={() => collection.toggle('discs', d.id)}>
            <I.check width={16} /> {owned ? 'Owned' : 'Mark as owned'}
          </button>
          <div className="grid two mt" style={{ gap: 10 }}>
            <div className="panel tight">
              <div className="eyebrow">Stats (max)</div>
              <div className="row">
                {Object.entries(d.statMax || {}).map(([k, v]) => <span key={k} className="small"><span className="faint">{k}</span> <strong>{typeof v === 'number' ? fmtNum(v) : v}</strong></span>)}
              </div>
            </div>
            <div className="panel tight">
              <div className="eyebrow">Support notes (as support disc)</div>
              <div className="row" style={{ gap: 4 }}>
                {Object.entries(notesMax).map(([n, v]) => <NoteChip key={n} name={n} n={v} items={data.items} />)}
              </div>
              <div className="tiny faint" style={{ marginTop: 4 }}>
                Base: {Object.entries(notesMin).map(([n, v]) => `${n.replace('Melody of ', '')} ${v}`).join(', ')}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="stack">
        <DiscSkillBlock s={d.mainSkill} kind="Melody" keywords={data.keywords} items={data.items} />
        {d.secondarySkill1 && <DiscSkillBlock s={d.secondarySkill1} kind="Harmony" keywords={data.keywords} items={data.items} />}
        {d.secondarySkill2 && <DiscSkillBlock s={d.secondarySkill2} kind="Harmony" keywords={data.keywords} items={data.items} />}
      </div>

      {(chars.length > 0 || builds.length > 0) && (
        <div className="grid two mt">
          {chars.length > 0 && (
            <section className="panel">
              <h2>Signature trekkers</h2>
              <div className="grid cards-sm">{chars.map((t) => <TrekkerCard key={t.id} t={t} />)}</div>
            </section>
          )}
          {builds.length > 0 && (
            <section className="panel">
              <h2>Used in community builds</h2>
              <div className="stack">
                {builds.map((b) => (
                  <Link key={b.id} to={`/builds/${b.id}`} className="row" style={{ justifyContent: 'space-between' }}>
                    <span>{b.title}</span>
                    <span className="tiny faint">{b.element} →</span>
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
